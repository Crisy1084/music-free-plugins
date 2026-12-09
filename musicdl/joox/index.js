const axios = require("axios");
const CryptoJS = require("crypto-js");

/**
 * JOOX 插件
 * 逻辑移植自 musicdl 的 JooxMusicClient (https://github.com/CharlesPikachu/musicdl)
 * 搜索：cache.api.joox.com/openjoox/v2/search_type（无翻页参数，固定返回 30 条）
 * 播放：openjoox2/v1/track/{id}，secret = md5("Jo0x@t3Nc3nT" + 查询串)
 * 依赖 musicdl 硬编码的共享账号 uid/usk，失效风险自担
 */

const SALT = "Jo0x@t3Nc3nT";
const UID = "142420656";
const USK = "2a5d97d05dc8fe238150184eaf3519ad";

const headers = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36",
  accept: "application/json, text/plain, */*",
  origin: "https://www.joox.com",
  referer: "https://www.joox.com/",
  "x-forwarded-for": "36.73.34.109",
};

/** 工具函数 */

/** musicdl 的 makesecret：查询串按序拼接后加盐取 md5（encodeURIComponent 与 Python quote(safe="!*'()") 等价） */
function makeSecret(params) {
  const qs = Object.keys(params)
    .map((k) => `${k}=${encodeURIComponent(String(params[k]))}`)
    .join("&");
  return CryptoJS.MD5(SALT + qs).toString();
}

/** 请求歌曲详情（含播放链接与 base64 歌词） */
async function getTrackDetail(trackId) {
  const params = {
    country: "hk",
    lang: "zh_TW",
    lyric: 1,
    fs: 1,
    im: 0,
    uid: UID,
    usk: USK,
    id: trackId,
  };
  const secret = makeSecret(params);
  delete params.id;
  const pathId = String(trackId).replace(/\//g, "_");
  const res = await axios.get(
    `https://cache.api.joox.com/openjoox2/v1/track/${pathId}`,
    {
      headers,
      params: { ...params, secret },
      timeout: 8000,
    }
  );
  return res.data || {};
}

/** 请求体里返回的链接带 HTML 实体，需还原 */
function cleanStreamUrl(url) {
  return String(url).replace(/&amp;/g, "&");
}

/** play_url_list 的清晰度从高到低：M800(mp3 320k) / C600 / C400 / C200(m4a) */
const qualityIndex = { super: 0, high: 1, standard: 2, low: 3 };

function pickStreamUrl(detail, quality) {
  const list = (detail.play_url_list || [])
    .filter((u) => u && String(u).startsWith("http"))
    .map(cleanStreamUrl);
  const prefer = list[qualityIndex[quality] ?? 2];
  if (prefer) return prefer;
  // 音质档位缺失时向低位回退
  const idx = qualityIndex[quality] ?? 2;
  for (let i = idx - 1; i >= 0; i--) {
    if (list[i]) return list[i];
  }
  for (let i = idx + 1; i < list.length; i++) {
    if (list[i]) return list[i];
  }
  // 全曲链接取不到时尝试试听片段
  if (detail.refrain_url && String(detail.refrain_url).startsWith("http")) {
    return cleanStreamUrl(detail.refrain_url);
  }
  return undefined;
}

/** 搜索结果 → MusicItem（带上后续取源需要的 id） */
function formatMusicItem(track) {
  return {
    id: String(track.id),
    title: track.name || "",
    artist:
      (track.artist_list || [])
        .map((a) => a.name)
        .filter(Boolean)
        .join(", ") || "未知歌手",
    album: track.album_name || undefined,
    artwork:
      (track.images || []).find((img) => img.width >= 300)?.url ||
      (track.images || [])[0]?.url,
    duration: Number(track.play_duration) || 0,
  };
}

/** 搜索（接口无翻页参数，任何页都返回同一批结果，isEnd 恒 true） */
async function searchMusic(query) {
  const res = (
    await axios.get("https://cache.api.joox.com/openjoox/v2/search_type", {
      headers,
      params: { country: "hk", lang: "zh_TW", key: query, type: 0 },
      timeout: 8000,
    })
  ).data;
  const tracks = (res.tracks || [])
    .map((t) => (Array.isArray(t) ? t[0] : t))
    .filter((t) => t && t.id);
  return { isEnd: true, data: tracks.map(formatMusicItem) };
}

/** 取音源 */
async function getMediaSource(musicItem, quality) {
  const detail = await getTrackDetail(musicItem.id);
  const url = pickStreamUrl(detail, quality);
  if (!url) {
    return null;
  }
  // 链接带签名与有效期，不宜久缓存
  return { url, maxAge: 600 };
}

/** 歌词：track 详情里的 lrc_content 为 base64 编码的 LRC */
async function getLyric(musicItem) {
  const detail = await getTrackDetail(musicItem.id);
  const b64 = detail.lrc_content;
  if (!b64) {
    return null;
  }
  const rawLrc = CryptoJS.enc.Base64.parse(String(b64)).toString(
    CryptoJS.enc.Utf8
  );
  return rawLrc ? { rawLrc } : null;
}

module.exports = {
  platform: "JOOX",
  version: "0.0.1",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/joox/index.js",
  supportedSearchType: ["music"],
  search(query, page, type) {
    if (type === "music") {
      return searchMusic(query);
    }
    return { isEnd: true, data: [] };
  },
  getMediaSource,
  getLyric,
};
