const axios = require("axios");
const { load } = require("cheerio");

/**
 * StreetVoice 插件（台湾独立音乐平台）
 * 逻辑移植自 musicdl 的 StreetVoiceMusicClient (https://github.com/CharlesPikachu/musicdl)
 * 搜索为 HTML 解析；播放走 /api/v5/song/{id}/hls/file/ 返回 m3u8
 */

const pageSize = 20;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36 Edg/121.0.0.0";
const headers = {
  "user-agent": UA,
  referer: "https://www.streetvoice.cn/",
  "x-requested-with": "XMLHttpRequest",
};
const base = "https://www.streetvoice.cn";

/** 搜索（HTML 解析） */
async function searchMusic(query, page) {
  const res = (
    await axios.get(`${base}/search/`, {
      headers,
      params: {
        page,
        q: query,
        type: "song",
        _pjax: "#pjax-container",
      },
      timeout: 10000,
    })
  ).data;
  const $ = load(res);
  const data = [];
  $("ul.list-group-song li.work-item").each((_, li) => {
    const el = $(li);
    const songId = el.find("button.js-search[data-id]").attr("data-id");
    const titleEl = el.find(".work-item-info h4 a").first();
    const artistEl = el.find(".work-item-info h5 a").first();
    const img = el.find(".cover-block img").first().attr("src");
    if (!songId) return;
    data.push({
      id: String(songId),
      title: titleEl.text().trim(),
      artist: artistEl.text().trim() || "未知歌手",
      artwork: img
        ? img.replace(/resize,m_fill,h_\d+,w_\d+/, "resize,m_fill,h_500,w_500")
        : undefined,
      duration: 0, // 播放后由 getMusicInfo 补全
      songUrl: `${base}${titleEl.attr("href")}`,
    });
  });
  return { isEnd: data.length < pageSize, data };
}

async function getSongInfo(songId) {
  return (
    await axios.get(`${base}/api/v5/song/${songId}/`, {
      headers,
      params: { _: Date.now() },
      timeout: 10000,
    })
  ).data;
}

/** 播放：HLS m3u8 */
async function getMediaSource(musicItem, quality) {
  const res = (
    await axios.post(`${base}/api/v5/song/${musicItem.id}/hls/file/`, null, {
      headers,
      timeout: 10000,
    })
  ).data;
  if (!res?.file) return null;
  return { url: res.file, maxAge: 3600, quality };
}

/** 播放后补全歌曲信息（时长/封面/专辑/歌词） */
async function getMusicInfo(musicItem) {
  const song = await getSongInfo(String(musicItem.id));
  return {
    duration: Number(song.length) || 0,
    artwork: song.image
      ? song.image.replace(/resize,m_fill,h_\d+,w_\d+/, "resize,m_fill,h_500,w_500")
      : undefined,
    album: song.album?.name || undefined,
    lrc: song.lyrics || undefined,
  };
}

async function getLyric(musicItem) {
  const song = await getSongInfo(String(musicItem.id));
  const raw = song.lyrics;
  if (!raw) return null;
  return { rawLrc: String(raw) };
}

/** 链接导入单曲：https://www.streetvoice.cn/{user}/songs/{id}/ */
async function importMusicItem(urlLike) {
  const m =
    urlLike.match(/streetvoice\.(?:cn|com)\/[^/]+\/songs\/(\d+)/i) ||
    urlLike.match(/^\s*(\d{3,})\s*$/);
  if (!m) throw new Error("无法识别的歌曲链接");
  const song = await getSongInfo(m[1]);
  return {
    id: String(song.id),
    title: song.name,
    artist: song.user?.profile?.nickname || "未知歌手",
    album: song.album?.name || undefined,
    artwork: song.image,
    duration: Number(song.length) || 0,
  };
}

module.exports = {
  platform: "StreetVoice",
  version: "0.0.2",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/streetvoice/index.js",
  supportedSearchType: ["music"],
  search(query, page, type) {
    if (type === "music") {
      return searchMusic(query, page);
    }
    return { isEnd: true, data: [] };
  },
  getMediaSource,
  getMusicInfo,
  getLyric,
  importMusicItem,
};
