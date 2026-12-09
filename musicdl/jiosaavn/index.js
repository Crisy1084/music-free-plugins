const axios = require("axios");
const he = require("he");
const CryptoJS = require("crypto-js");

/**
 * JioSaavn 插件（印度音乐平台）
 * 逻辑移植自 musicdl 的 JioSaavnMusicClient (https://github.com/CharlesPikachu/musicdl)
 * 播放地址：DES-ECB 解密 encrypted_media_url（key=38346591），再按音质替换文件名后缀
 */

const pageSize = 20;
const headers = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
  accept: "application/json",
};
const apiBase = "https://www.jiosaavn.com/api.php";

/** 工具函数 */

/** DES-ECB 解密播放地址 */
function decryptUrl(encUrl) {
  if (!encUrl) return undefined;
  const key = CryptoJS.enc.Utf8.parse("38346591");
  const decrypted = CryptoJS.DES.decrypt(
    { ciphertext: CryptoJS.enc.Base64.parse(String(encUrl).trim()) },
    key,
    { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.Pkcs7 }
  ).toString(CryptoJS.enc.Utf8);
  return decrypted ? decrypted.replace(/^http:/, "https:") : undefined;
}

/** 基础地址(默认_96.mp4)替换为目标音质 */
function normalizeMediaUrl(url, quality) {
  return url.replace(/_(12|48|96|160|320)\.(mp4|mp3|m4a)/, `_${quality}.mp4`);
}

function upgradeArtwork(img) {
  if (!img) return undefined;
  return img.replace(/(50x50|150x150)\.(jpg|png)/, "500x500.$2");
}

function decode(str) {
  return str ? he.decode(str) : undefined;
}

function formatMusicItem(r) {
  const info = r.more_info || {};
  return {
    id: String(r.id),
    title: decode(r.title) || "",
    artist:
      decode(info.primary_artists) ||
      decode(info.singers) ||
      decode(info.music) ||
      decode(r.subtitle) ||
      "未知歌手",
    album: decode(info.album),
    albumId: info.album_id,
    artwork: upgradeArtwork(r.image),
    duration: Number(info.duration) || 0,
    year: r.year,
    language: r.language,
    /** getMediaSource 直接用搜索结果里自带的加密地址，省一次请求 */
    encryptedMediaUrl: info.encrypted_media_url,
    has320: info["320kbps"] === "true",
  };
}

/** 搜索 */

async function searchMusic(query, page) {
  const res = (
    await axios.get(apiBase, {
      headers,
      params: {
        __call: "search.getResults",
        q: query,
        p: page,
        n: pageSize,
        _format: "json",
        _marker: "0",
        api_version: "4",
        ctx: "web6dot0",
      },
      timeout: 8000,
    })
  ).data;
  const results = (res.results || []).filter(
    (r) => r.type === "song" && r.more_info?.encrypted_media_url
  );
  return {
    isEnd: res.results?.length < pageSize,
    data: results.map(formatMusicItem),
  };
}

/** 取音源 */

const qualityMap = {
  low: "48",
  standard: "96",
  high: "160",
  super: "320",
};

async function getMediaSource(musicItem, quality) {
  const target = qualityMap[quality] || "160";
  if (quality === "super" && !musicItem.has320) {
    return null; // 无 320kbps，交给应用回退到其他音质
  }
  const base = musicItem.encryptedMediaUrl
    ? decryptUrl(musicItem.encryptedMediaUrl)
    : undefined;
  if (!base) {
    // 老缓存的歌曲没有加密地址，重新取详情
    const detail = (
      await axios.get(apiBase, {
        headers,
        params: {
          __call: "song.getDetails",
          cc: "in",
          _format: "json",
          _marker: "0",
          pids: musicItem.id,
        },
        timeout: 8000,
      })
    ).data;
    const enc = detail?.[musicItem.id]?.encrypted_media_url;
    const decrypted = decryptUrl(enc);
    if (!decrypted) return null;
    return { url: normalizeMediaUrl(decrypted, target) };
  }
  return { url: normalizeMediaUrl(base, target) };
}

/** 歌词（无时间戳文本） */

async function getLyric(musicItem) {
  const res = (
    await axios.get(apiBase, {
      headers,
      params: {
        __call: "lyrics.getLyrics",
        ctx: "web6dot0",
        api_version: "4",
        _format: "json",
        _marker: "0",
        lyrics_id: musicItem.id,
      },
      timeout: 8000,
    })
  ).data;
  const raw = res.lyrics;
  if (!raw) return null;
  const text = he
    .decode(String(raw).replace(/<br\s*\/?>/gi, "\n"))
    .replace(/<[^>]+>/g, "");
  return { rawLrc: text };
}

/** 专辑 */

async function getAlbumInfo(albumItem, page) {
  if (page > 1) return { isEnd: true, musicList: [] };
  const res = (
    await axios.get(apiBase, {
      headers,
      params: {
        __call: "content.getAlbumDetails",
        cc: "in",
        _format: "json",
        _marker: "0",
        api_version: "4",
        ctx: "web6dot0",
        albumid: albumItem.id,
      },
      timeout: 8000,
    })
  ).data;
  const albumItemPartial = {
    title: decode(res.title),
    artist: decode(res.subtitle),
    artwork: upgradeArtwork(res.image),
    date: res.year,
    description: res.header_desc || undefined,
    worksNum: Number(res.list_count) || undefined,
  };
  return {
    albumItem: albumItemPartial,
    isEnd: true,
    musicList: (res.list || [])
      .filter((r) => r.more_info?.encrypted_media_url)
      .map(formatMusicItem),
  };
}

/** 链接导入歌单：https://www.jiosaavn.com/playlist/xxx/{token} */

async function importPlaylist(urlLike) {
  const match =
    urlLike.match(/jiosaavn\.com\/(?:s\/)?playlist\/[^/]+\/([^/?#]+)/i) ||
    urlLike.match(/jiosaavn\.com\/playlist\/([^/?#]+)/i);
  if (!match) throw new Error("无法识别的歌单链接");
  const token = match[1];
  const res = (
    await axios.get(apiBase, {
      headers,
      params: {
        __call: "webapi.get",
        type: "playlist",
        p: 1,
        n: 200,
        includeMetaTags: "0",
        ctx: "web6dot0",
        api_version: "4",
        _format: "json",
        _marker: "0",
        token,
      },
      timeout: 10000,
    })
  ).data;
  return (res.list || [])
    .filter((r) => r.more_info?.encrypted_media_url)
    .map(formatMusicItem);
}

module.exports = {
  platform: "JioSaavn",
  version: "0.0.2",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/jiosaavn/index.js",
  supportedSearchType: ["music"],
  search(query, page, type) {
    if (type === "music") {
      return searchMusic(query, page);
    }
    return { isEnd: true, data: [] };
  },
  getMediaSource,
  getLyric,
  getAlbumInfo,
  importPlaylist,
};
