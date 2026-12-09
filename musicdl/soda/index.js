const axios = require("axios");

/**
 * 汽水音乐插件
 * 逻辑参考 musicdl 的 SodaMusicClient (https://github.com/CharlesPikachu/musicdl)
 *
 * 说明：
 * - 汽水的匿名搜索接口（api.qishui.com /luna/search/track、/luna/pc/search/track）
 *   实测返回空响应，需官方客户端签名（X-Helios/X-Medusa），插件无法实现搜索，
 *   仅支持通过分享链接导入单曲。
 * - 匿名播放只能取试听片段（约 60 秒）：走抖音 SEO 接口 seo_track 拿
 *   url_player_info，再取 PlayInfoList 里的试听流；全曲需要 cookie + 设备指纹签名。
 * - 歌词来自 seo_track 的逐字时间轴歌词，转换为 LRC；失败时回退分享页逐句歌词。
 */

const webHeaders = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
  accept: "application/json, text/plain, */*",
  referer: "https://music.douyin.com/",
};
const shareHeaders = {
  "user-agent":
    "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
  accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

const SEO_TRACK_URL = "https://beta-luna.douyin.com/luna/h5/seo_track";
const SHARE_TRACK_URL = "https://music.douyin.com/qishui/share/track";

/** 音质档位 → 试听流档位（PlayInfoList.Quality） */
const qualityMap = {
  low: "medium",
  standard: "higher",
  high: "highest",
  super: "highest",
};

/** 工具函数 */

/** 专辑封面：urls[0] + uri + 尺寸后缀（musicdl 同款拼接） */
function buildArtwork(urlCover) {
  if (!urlCover) return undefined;
  const base = (urlCover.urls && urlCover.urls[0]) || "";
  const uri = urlCover.uri || "";
  return base + uri + "~c5_500x500.jpg" || undefined;
}

function formatTrack(track) {
  if (!track || !track.id) return null;
  return {
    id: String(track.id),
    title: track.name || "",
    artist:
      (track.artists || [])
        .map((a) => a.name)
        .filter(Boolean)
        .join(", ") || "未知歌手",
    album: track.album && track.album.name,
    artwork: buildArtwork(track.album && track.album.url_cover),
    duration: Math.round((Number(track.duration) || 0) / 1000),
  };
}

/** 在对象树中按 key 深度查找（返回所有命中值） */
function findByKey(obj, key, out = []) {
  if (obj && typeof obj === "object") {
    if (Array.isArray(obj)) {
      obj.forEach((item) => findByKey(item, key, out));
    } else {
      Object.keys(obj).forEach((k) => {
        if (k === key) out.push(obj[k]);
        else findByKey(obj[k], key, out);
      });
    }
  }
  return out;
}

function msToLrcTime(ms) {
  const total = Math.max(0, Math.floor(ms));
  const mm = Math.floor(total / 60000);
  const ss = Math.floor((total % 60000) / 1000);
  const cc = Math.floor((total % 1000) / 10);
  const pad = (n, w) => String(n).padStart(w, "0");
  return `${pad(mm, 2)}:${pad(ss, 2)}.${pad(cc, 2)}`;
}

/** seo_track 的逐字时间轴歌词 → LRC（移植 musicdl SodaTimedLyricsParser.tolrclinelevel）
 *  行格式：[行起始ms,行时长ms]<字偏移ms,字时长ms,flag>字 */
function timedLyricsToLrc(text) {
  if (!text) return "";
  const normalized = String(text)
    .replace(/\\u003C/gi, "<")
    .replace(/\\u003E/gi, ">")
    .replace(/\r/g, "");
  const lines = [];
  for (const rawLine of normalized.split("\n")) {
    const trimmed = rawLine.trim();
    const head = trimmed.match(/^\[(\d+),(\d+)\]/);
    if (!head) continue;
    const lineStart = Number(head[1]);
    const rest = trimmed.slice(head[0].length);
    const tokenRe = /<(\d+),(\d+),(\d+)>/g;
    const matches = [];
    let m;
    while ((m = tokenRe.exec(rest)) !== null) {
      matches.push(m);
    }
    let textOut = "";
    for (let i = 0; i < matches.length; i++) {
      const segStart = matches[i].index + matches[i][0].length;
      const segEnd = i + 1 < matches.length ? matches[i + 1].index : rest.length;
      const tokenText = rest.slice(segStart, segEnd);
      if (tokenText) textOut += tokenText;
    }
    lines.push(`[${msToLrcTime(lineStart)}]${textOut}`);
  }
  return lines.join("\n");
}

/** 分享页逐句歌词 → LRC（回退方案） */
function sentencesToLrc(sentences) {
  if (!Array.isArray(sentences)) return "";
  const lines = [];
  for (const sentence of sentences) {
    if (!sentence || typeof sentence !== "object") continue;
    const words = sentence.words || [];
    const text =
      words.map((w) => (w && w.text) || "").join("") || sentence.text || "";
    lines.push(`[${msToLrcTime(Number(sentence.startMs) || 0)}]${text}`);
  }
  return lines.join("\n");
}

/** 数据获取 */

/** SEO 接口：无需签名，返回歌曲信息、逐字歌词与试听播放器地址 */
async function getSeoTrack(trackId) {
  const res = (
    await axios.get(SEO_TRACK_URL, {
      headers: webHeaders,
      params: { track_id: trackId, device_platform: "web" },
      timeout: 8000,
    })
  ).data;
  // 成功时响应里可能没有 status_code 字段，失败时为非零
  const statusCode =
    res && res.status_code !== undefined ? Number(res.status_code) : 0;
  if (statusCode !== 0) {
    const msg =
      (res && res.status_info && res.status_info.status_msg) ||
      "接口返回异常";
    throw new Error(`汽水音乐: ${msg}`);
  }
  const seo = (res && res.seo_track) || {};
  const track = seo.track || {};
  if (!track.id) throw new Error("汽水音乐: 未取到歌曲信息");
  return {
    track,
    lyricContent:
      (seo.lyric && seo.lyric.content) || (res.lyric && res.lyric.content) || "",
    playerUrl: res.track_player && res.track_player.url_player_info,
  };
}

/** 试听播放器信息：PlayInfoList 内是带签名的试听流地址（约 60 秒） */
async function getPlayInfoList(playerUrl) {
  if (!playerUrl) return [];
  const res = (
    await axios.get(playerUrl, {
      headers: webHeaders,
      timeout: 8000,
    })
  ).data;
  return (res && res.Result && res.Result.Data && res.Result.Data.PlayInfoList) || [];
}

/** 分享页 SSR 数据（回退）：audition 试听地址 + 逐句歌词 */
async function getShareTrackInfo(trackId) {
  const html = (
    await axios.get(SHARE_TRACK_URL, {
      headers: shareHeaders,
      params: { track_id: trackId },
      timeout: 10000,
    })
  ).data;
  const match = String(html).match(/_ROUTER_DATA\s*=\s*(\{[\s\S]*?\});/);
  if (!match) throw new Error("汽水音乐: 分享页数据解析失败");
  let routerData;
  try {
    routerData = JSON.parse(match[1]);
  } catch (e) {
    throw new Error("汽水音乐: 分享页数据解析失败");
  }
  const pageData =
    routerData.loaderData && routerData.loaderData.track_page
      ? routerData.loaderData.track_page
      : {};
  const audioOption = pageData.audioWithLyricsOption || {};
  const auditionUrl = String(audioOption.url || "").replace(/\\u002F/g, "/");
  const trackInfoList = findByKey(routerData, "trackInfo");
  return {
    auditionUrl,
    trackInfo: trackInfoList.length ? trackInfoList[0] : null,
    sentences:
      audioOption.lyrics && audioOption.lyrics.sentences
        ? audioOption.lyrics.sentences
        : null,
  };
}

/** 插件方法 */

/**
 * 通过分享链接导入单曲，支持：
 * - https://music.douyin.com/qishui/share/track?track_id=xxxx
 * - https://qishui.douyin.com/s/xxxx（短链，自动跟随跳转）
 * - https://www.qishui.com/track/xxxx
 * - 纯数字 track_id
 */
async function importMusicItem(urlLike) {
  const text = String(urlLike || "").trim();
  let trackId = null;
  const explicit =
    text.match(/track_id=(\d+)/i) || text.match(/qishui\.com[^\s]*\/track\/(\d+)/i);
  if (explicit) {
    trackId = explicit[1];
  } else if (/qishui\.douyin\.com\/s\//i.test(text)) {
    const shortLink = text.match(/https?:\/\/qishui\.douyin\.com\/s\/[A-Za-z0-9]+/i);
    if (shortLink) {
      // axios 自动跟随 302，取最终地址里的 track_id
      const resp = await axios.get(shortLink[0], {
        headers: webHeaders,
        timeout: 10000,
        maxRedirects: 5,
      });
      const finalMatch = String(resp.config.url || "").match(/track_id=(\d+)/i);
      if (finalMatch) trackId = finalMatch[1];
    }
  } else if (/^\d{10,}$/.test(text)) {
    trackId = text;
  }
  if (!trackId) throw new Error("无法识别的汽水音乐链接");
  let item = null;
  try {
    const { track } = await getSeoTrack(trackId);
    item = formatTrack(track);
  } catch (e) {
    // SEO 接口失败（限控/未收录）时回退分享页 SSR 数据
  }
  if (!item) {
    const share = await getShareTrackInfo(trackId);
    const info = share.trackInfo || {};
    item = {
      id: String(trackId),
      title: info.title || info.song || "",
      artist: info.artist || info.nickname || "未知歌手",
      duration: Math.round((Number(info.duration) || 0) / 1000),
    };
    if (info.cover) item.artwork = info.cover;
    if (info.cover_url) item.artwork = info.cover_url;
    if (!item.title) item = null;
  }
  if (!item) throw new Error("汽水音乐: 未取到歌曲信息");
  return item;
}

/** 取音源：SEO 接口试听流（60 秒），失败时回退分享页 audition 地址 */
async function getMediaSource(musicItem, quality) {
  const wantQuality = qualityMap[quality] || "higher";
  try {
    const { playerUrl } = await getSeoTrack(musicItem.id);
    const list = await getPlayInfoList(playerUrl);
    const hit = list.find((p) => p.Quality === wantQuality && p.MainPlayUrl);
    const fallback = list.find((p) => p.MainPlayUrl);
    const picked = hit || fallback;
    if (picked && picked.MainPlayUrl) {
      // 试听流地址带签名时效，短缓存
      return { url: picked.MainPlayUrl, maxAge: 300 };
    }
  } catch (e) {
    // 走分享页回退
  }
  const shareInfo = await getShareTrackInfo(musicItem.id);
  if (shareInfo.auditionUrl) {
    return { url: shareInfo.auditionUrl, maxAge: 300 };
  }
  throw new Error("汽水音乐: 未取到试听地址");
}

/** 歌词：SEO 逐字时间轴转 LRC，失败时回退分享页逐句歌词 */
async function getLyric(musicItem) {
  try {
    const { lyricContent } = await getSeoTrack(musicItem.id);
    const lrc = timedLyricsToLrc(lyricContent);
    if (lrc) return { rawLrc: lrc };
  } catch (e) {
    // 走分享页回退
  }
  const shareInfo = await getShareTrackInfo(musicItem.id);
  const lrc = sentencesToLrc(shareInfo.sentences);
  return lrc ? { rawLrc: lrc } : null;
}

module.exports = {
  platform: "汽水音乐",
  version: "0.0.1",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/soda/index.js",
  // 搜索接口需官方签名，插件无法实现搜索
  supportedSearchType: [],
  importMusicItem,
  getMediaSource,
  getLyric,
};
