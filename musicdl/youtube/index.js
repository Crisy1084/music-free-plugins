const axios = require("axios");

/**
 * YouTube 插件（YouTube Music 匿名搜索 + googlevideo 音频直链播放）
 * 逻辑参考 musicdl 的 YouTubeMusicClient (https://github.com/CharlesPikachu/musicdl)：
 * - 搜索走 innertube API（music.youtube.com，WEB_REMIX 客户端，songs 过滤，continuation 翻页）
 * - 取流走 innertube /player（iOS 客户端，匿名可拿 itag 140/251 等音频直链，无需 PO token）
 * 注意：musicdl 原版取流优先 visionos/TVHTML5 客户端 + EJS 解签（需本地 Node 跑 YouTube
 * player JS），插件环境无法移植；实测 visionos/TVHTML5 已被 "Sign in to confirm you're not
 * a bot" 风控，iOS 客户端仍可用，故采用 iOS 客户端为主链路。全链路依赖匿名通道，存在风控风险。
 */

const INNERTUBE_KEY = "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8";
const TIMEOUT = 10000;

/** 搜索用 WEB_REMIX（YouTube Music 网页版客户端） */
const SEARCH_CONTEXT = {
  client: { clientName: "WEB_REMIX", clientVersion: "1.20250310.01.00", hl: "en", gl: "US" },
};
/** 取流用 iOS 客户端（匿名直链，实测可用） */
const IOS_CONTEXT = {
  client: {
    clientName: "IOS",
    clientVersion: "20.10.4",
    deviceMake: "Apple",
    deviceModel: "iPhone16,2",
    osName: "iPhone",
    osVersion: "18.3.2.22D82",
    hl: "en",
    timeZone: "UTC",
    utcOffsetMinutes: 0,
  },
};
const IOS_USER_AGENT = "com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)";

/** YouTube Music 搜索「歌曲」过滤参数（实测抓包，URL 编码形式原样提交） */
const SONGS_FILTER_PARAMS = "EgWKAQIIAWoKEAkQBRAKEAMQBA%3D%3D";

/** 翻页 continuation 缓存：{ [query]: { token, page } }，token 用于请求 page 页 */
const continuationCache = {};

async function post(path, payload, headers) {
  const resp = await axios.post(
    `https://${path.host}/youtubei/v1/${path.endpoint}?key=${INNERTUBE_KEY}&prettyPrint=false`,
    payload,
    {
      timeout: TIMEOUT,
      headers: Object.assign(
        { "Content-Type": "application/json", Origin: `https://${path.host}` },
        headers || {}
      ),
    }
  );
  return resp.data;
}

/** 在任意嵌套结构里收集指定 key 的值 */
function collectValues(node, key, out) {
  if (out === undefined) out = [];
  if (Array.isArray(node)) {
    for (const v of node) collectValues(v, key, out);
  } else if (node && typeof node === "object") {
    for (const k of Object.keys(node)) {
      if (k === key) out.push(node[k]);
      collectValues(node[k], key, out);
    }
  }
  return out;
}

function textOf(col) {
  const r = col && col.musicResponsiveListItemFlexColumnRenderer;
  const runs = r && r.text && r.text.runs;
  if (!runs || !runs.length) return "";
  return runs.map((x) => x.text || "").join("");
}

function parseDuration(text) {
  const m = String(text || "").trim().match(/^(\d+)(?::(\d{1,2}))?(?::(\d{1,2}))?$/);
  if (!m) return undefined;
  const parts = m.slice(1).filter((v) => v !== undefined).map(Number);
  return parts.reduce((acc, v) => acc * 60 + v, 0);
}

function pickArtwork(renderer) {
  const thumbRenderers = collectValues(renderer, "musicThumbnailRenderer");
  const thumbs =
    (thumbRenderers.length && thumbRenderers[0].thumbnail && thumbRenderers[0].thumbnail.thumbnails) ||
    collectValues(renderer, "thumbnails").find((t) => Array.isArray(t)) ||
    [];
  if (!thumbs.length) return undefined;
  let best = thumbs[0];
  for (const t of thumbs) {
    if ((t.width || 0) >= (best.width || 0)) best = t;
  }
  return best.url;
}

function formatMusicItem(renderer) {
  if (!renderer) return undefined;
  const ids = collectValues(renderer, "videoId");
  const videoId = ids.length ? String(ids[0]) : undefined;
  if (!videoId) return undefined;
  const cols = (renderer.flexColumns || []).map(textOf).filter(Boolean);
  const title = cols[0] || "未知曲目";
  let artist = "未知歌手";
  let album;
  let duration;
  if (cols.length > 1) {
    const parts = cols[1].split(" • ").map((s) => s.trim());
    if (parts.length && parts[0]) artist = parts[0];
    if (parts.length >= 3) album = parts[1];
    const parsed = parseDuration(parts[parts.length - 1]);
    if (parsed) duration = parsed;
  }
  const plays = cols.length > 2 ? cols[2] : undefined;
  return {
    id: videoId,
    title,
    artist,
    album,
    artwork: pickArtwork(renderer),
    duration,
    _plays: plays,
  };
}

function extractShelf(data, useContinuation) {
  if (useContinuation) {
    const cc = data && data.continuationContents;
    return (cc && cc.musicShelfContinuation) || undefined;
  }
  const shelves = collectValues(data, "musicShelfRenderer");
  return shelves.length ? shelves[0] : undefined;
}

/** 单次搜索请求：token 为空 = 第 1 页（带关键词），否则 = continuation 翻页 */
async function rawSearchPage(query, token) {
  const payload = token
    ? { context: SEARCH_CONTEXT, continuation: token }
    : { context: SEARCH_CONTEXT, query, params: SONGS_FILTER_PARAMS };
  const data = await post(
    { host: "music.youtube.com", endpoint: "search" },
    payload,
    {
      "X-YouTube-Client-Name": "67",
      "X-YouTube-Client-Version": SEARCH_CONTEXT.client.clientVersion,
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36",
    }
  );
  const shelf = extractShelf(data, !!token);
  if (!shelf) return { shelf: undefined, nextToken: undefined };
  const conts = collectValues(shelf, "continuation");
  const nextToken = conts.length ? String(conts[0]) : undefined;
  return { shelf, nextToken };
}

/** 拉取某页搜索结果（page 从 1 起），维护 continuation 缓存链 */
async function fetchSearchPage(query, page) {
  if (page === 1) {
    const r = await rawSearchPage(query, undefined);
    continuationCache[query] = { token: r.nextToken, page: 2 };
    return r;
  }
  const cached = continuationCache[query];
  if (cached && cached.page === page && cached.token) {
    const r = await rawSearchPage(query, cached.token);
    continuationCache[query] = { token: r.nextToken, page: page + 1 };
    return r;
  }
  // 缓存缺失（应用重启后直接跳页等）：从第 1 页顺序补链
  let r = await rawSearchPage(query, undefined);
  for (let p = 2; p <= page; p += 1) {
    if (!r.nextToken) return { shelf: undefined, nextToken: undefined };
    r = await rawSearchPage(query, r.nextToken);
  }
  continuationCache[query] = { token: r.nextToken, page: page + 1 };
  return r;
}

async function searchMusic(query, page) {
  const { shelf } = await fetchSearchPage(query, page);
  if (!shelf || !shelf.contents || !shelf.contents.length) {
    return { isEnd: true, data: [] };
  }
  const data = shelf.contents
    .map((c) => formatMusicItem(c.musicResponsiveListItemRenderer))
    .filter(Boolean);
  return { isEnd: data.length === 0 || !collectValues(shelf, "continuation").length, data };
}

/** innertube /player（iOS 客户端），返回含 streamingData 的响应 */
async function callPlayer(videoId) {
  const data = await post(
    { host: "www.youtube.com", endpoint: "player" },
    {
      context: IOS_CONTEXT,
      videoId,
      playbackContext: { contentPlaybackContext: { html5Preference: "HTML5_PREF_WANTS" } },
      contentCheckOk: true,
      racyCheckOk: true,
    },
    {
      "X-YouTube-Client-Name": "5",
      "X-YouTube-Client-Version": IOS_CONTEXT.client.clientVersion,
      "User-Agent": IOS_USER_AGENT,
    }
  );
  const status = data.playabilityStatus && data.playabilityStatus.status;
  if (status !== "OK") {
    const reason = data.playabilityStatus && data.playabilityStatus.reason;
    throw new Error(`YouTube 取流失败：${reason || status || "未知错误"}（匿名通道可能触发风控）`);
  }
  return data;
}

/** 从 player 响应里提取可直接访问的音频格式（无签名 cipher、无 DRM） */
function audioFormats(playerData) {
  const af = ((playerData.streamingData || {}).adaptiveFormats || []);
  return af
    .filter((f) => {
      if (f.drmFamilies || f.drmTrackType) return false;
      if (!(f.mimeType || "").startsWith("audio/")) return false;
      // iOS 客户端正常给直链；带 cipher 的需要 JS 解签，插件环境无法处理
      return typeof f.url === "string" && !f.signatureCipher && !f.cipher;
    })
    .map((f) => {
      const mm = f.mimeType.match(/^audio\/([a-z0-9]+); codecs="([^"]+)"/);
      return {
        url: f.url,
        itag: String(f.itag),
        container: mm ? mm[1] : "",
        bitrate: Number(f.averageBitrate) || 0,
      };
    });
}

/**
 * 按音质选流：
 * low = 最低码率（HE-AAC itag139 / opus 249）
 * standard = m4a AAC 128kbps（itag140，兼容性最好）
 * high / super = 最高码率（通常 opus 251 ~132kbps）
 */
function chooseFormat(formats, quality) {
  if (!formats.length) return undefined;
  const byBitrate = formats.slice().sort((a, b) => a.bitrate - b.bitrate);
  const m4aOnly = byBitrate.filter((f) => f.container === "mp4");
  if (quality === "low") {
    return byBitrate.find((f) => f.itag === "139") || byBitrate[0];
  }
  if (quality === "standard") {
    return (
      m4aOnly.find((f) => f.itag === "140") ||
      m4aOnly[0] ||
      byBitrate[Math.floor(byBitrate.length / 2)]
    );
  }
  return byBitrate[byBitrate.length - 1];
}

/** 解析 11 位视频 ID */
function extractVideoId(input) {
  const text = String(input || "").trim();
  if (/^[0-9A-Za-z_-]{11}$/.test(text)) return text;
  const patterns = [
    /youtube\.com\/watch\?[^#]*v=([0-9A-Za-z_-]{11})/,
    /youtu\.be\/([0-9A-Za-z_-]{11})/,
    /youtube\.com\/(?:embed|shorts|live)\/([0-9A-Za-z_-]{11})/,
    /music\.youtube\.com\/watch\?[^#]*v=([0-9A-Za-z_-]{11})/,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) return m[1];
  }
  return undefined;
}

module.exports = {
  platform: "YouTube",
  version: "0.0.1",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/youtube/index.js",
  supportedSearchType: ["music"],

  async search(query, page, type) {
    if (type !== "music" || !query) {
      return { isEnd: true, data: [] };
    }
    return searchMusic(query, page || 1);
  },

  async getMediaSource(musicItem, quality) {
    const playerData = await callPlayer(String(musicItem.id));
    const formats = audioFormats(playerData);
    const chosen = chooseFormat(formats, quality || "standard");
    if (!chosen) {
      throw new Error("未找到可匿名访问的音频格式");
    }
    // googlevideo 直链约 6 小时过期，保守缓存 4 小时
    return { url: chosen.url, maxAge: 14400 };
  },

  async getMusicInfo(musicItem) {
    const playerData = await callPlayer(String(musicItem.id));
    const d = playerData.videoDetails || {};
    return {
      id: String(musicItem.id),
      title: d.title,
      artist: d.author,
      duration: Number(d.lengthSeconds) || undefined,
      artwork: `https://i.ytimg.com/vi/${musicItem.id}/hqdefault.jpg`,
      _isLiveContent: d.isLiveContent,
    };
  },

  async importMusicItem(urlLike) {
    const videoId = extractVideoId(urlLike);
    if (!videoId) throw new Error("无法从输入中解析 YouTube 视频 ID");
    const playerData = await callPlayer(videoId);
    const d = playerData.videoDetails || {};
    if (!d.title) throw new Error("该视频不可匿名访问");
    return {
      id: videoId,
      title: d.title || videoId,
      artist: d.author || "未知歌手",
      duration: Number(d.lengthSeconds) || undefined,
      artwork: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  },
};
