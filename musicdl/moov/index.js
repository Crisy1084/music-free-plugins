const axios = require("axios");

/**
 * MOOV 插件
 * 逻辑移植自 musicdl 的 MOOVMusicClient (https://github.com/CharlesPikachu/musicdl)
 * 搜索：search-hk.moov-music.com/search/api/search/search（无需登录）
 * 歌词/详情：mtg.now.com/moov/api/content/getProductDetail（匿名可用，dataObject.lyric 为纯文本歌词）
 * 播放：mtg.now.com/moov/api/content/checkout 匿名请求被拒（resultCode 5/99，需登录会话），
 *   匿名拿不到 HLS playUrl，故不实现 getMediaSource。
 */

const PAGE_SIZE = 30;

const headers = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36",
  origin: "https://moov.hk",
  referer: "https://moov.hk/",
  accept: "application/json, text/javascript, */*; q=0.01",
};

/** 通用 GET */
async function get(url, params) {
  const res = await axios.get(url, {
    headers,
    params,
    timeout: 8000,
  });
  return res.data || {};
}

/** 歌曲详情（含时长、封面、纯文本歌词） */
async function getProductDetail(productId) {
  const data = await get("https://mtg.now.com/moov/api/content/getProductDetail", {
    productId,
  });
  return (data && data.dataObject) || {};
}

/** 详情对象 → MusicItem 字段（搜索结果缺时长，由详情补齐） */
function detailToMusicItem(detail) {
  const artistNames = (detail.artists || [])
    .map((a) => a && a.name)
    .filter(Boolean)
    .join(", ");
  return {
    id: String(detail.productId),
    title: detail.productTitle || "",
    artist: artistNames || detail.artist || "未知歌手",
    album: detail.albumTitle || undefined,
    artwork: detail.image || detail.albumCover || detail.thumbnail || undefined,
    duration: Math.round(Number(detail.productLength) || 0),
    qualities: detail.qualities || undefined,
  };
}

/** 搜索结果项 → MusicItem */
function searchItemToMusicItem(item) {
  return {
    id: String(item.productId),
    title: item.productTitle || "",
    artist:
      (item.artists || []).map((a) => a && a.name).filter(Boolean).join(", ") ||
      item.artist ||
      "未知歌手",
    album: item.albumTitle || undefined,
    artwork: item.image || item.albumCover || item.thumbnail || undefined,
    duration: Math.round(Number(item.productLength) || 0),
    qualities: item.qualities || undefined,
  };
}

/** 搜索（type=product 单曲，from 为起始偏移） */
async function searchMusic(query, page) {
  const data = await get("https://search-hk.moov-music.com/search/api/search/search", {
    value: query,
    type: "product",
    from: (page - 1) * PAGE_SIZE,
    count: PAGE_SIZE,
    _: Date.now(),
  });
  const obj = (data && data.dataObject) || {};
  const items = (obj.primarySearch || [])
    .concat(obj.secondarySearch || [])
    .filter((it) => it && it.productId);
  const total = Number(obj.total) || 0;
  const offset = (page - 1) * PAGE_SIZE;
  return {
    isEnd: items.length === 0 || offset + items.length >= total,
    data: items.map(searchItemToMusicItem),
  };
}

/** 歌曲信息补全（时长 / 封面 / 歌手等，来自 getProductDetail） */
async function getMusicInfo(musicItem) {
  const detail = await getProductDetail(musicItem.id);
  if (!detail || !detail.productId) {
    return {};
  }
  const item = detailToMusicItem(detail);
  const info = {};
  if (item.title) info.title = item.title;
  if (item.artist) info.artist = item.artist;
  if (item.album) info.album = item.album;
  if (item.artwork) info.artwork = item.artwork;
  if (item.duration) info.duration = item.duration;
  return info;
}

/** 歌词：详情接口返回纯文本歌词（无时间戳，应用按静态歌词展示） */
async function getLyric(musicItem) {
  const detail = await getProductDetail(musicItem.id);
  const lyric = (detail && detail.lyric) || "";
  const rawLrc = String(lyric).replace(/\r\n/g, "\n").trim();
  return rawLrc ? { rawLrc } : null;
}

module.exports = {
  platform: "MOOV",
  version: "0.0.1",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/moov/index.js",
  supportedSearchType: ["music"],
  search(query, page, type) {
    if (type === "music") {
      return searchMusic(query, page);
    }
    return { isEnd: true, data: [] };
  },
  getMusicInfo,
  getLyric,
};
