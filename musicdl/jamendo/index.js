const axios = require("axios");
const CryptoJS = require("crypto-js");

/**
 * Jamendo 插件（CC 授权独立音乐平台）
 * 逻辑移植自 musicdl 的 JamendoMusicClient (https://github.com/CharlesPikachu/musicdl)
 * www 站接口需 x-jam-call 头：$sha1(path+rand)*rand~
 * 播放地址可直构：https://prod-1.storage.jamendo.com/?trackid={id}&format={mp31|mp32|mp33|flac}
 */

const pageSize = 20;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const apiBase = "https://www.jamendo.com/api";

function jamCall(path) {
  const rand = `${Math.random()}`.slice(2);
  const sha1 = CryptoJS.SHA1(path + rand).toString(CryptoJS.enc.Hex);
  return `$${sha1}*${rand}~`;
}

function jamHeaders(path) {
  return {
    "user-agent": UA,
    referer: "https://www.jamendo.com/search?q=music",
    "x-jam-version": "4rkl5f",
    "x-jam-call": jamCall(path),
    "x-requested-with": "XMLHttpRequest",
  };
}

function formatMusicItem(track, artistName) {
  return {
    id: String(track.id),
    title: track.name || "",
    artist: artistName || "未知歌手",
    album: track.album?.name,
    artwork: `https://usercontent.jamendo.com?type=album&id=${track.albumId}&width=300&trackid=${track.id}`,
    duration: Number(track.duration) || 0,
    date: track.dateReleased,
    license: track.licenseCCUrl,
    genre: (track.tags || [])
      .filter((t) => t.category === "genre")
      .map((t) => t.name)
      .filter((n) => typeof n === "string")
      .join(", "),
  };
}

async function searchMusic(query, page) {
  const res = (
    await axios.get(`${apiBase}/search`, {
      headers: jamHeaders("/api/search"),
      params: {
        query,
        type: "track",
        limit: pageSize,
        offset: (page - 1) * pageSize,
        identities: "www",
      },
      timeout: 8000,
    })
  ).data;
  const tracks = res || [];
  // 搜索结果不带歌手名，批量补齐
  const artistIds = [...new Set(tracks.map((t) => t.artistId).filter(Boolean))];
  let artistMap = {};
  if (artistIds.length) {
    try {
      const artists = (
        await axios.get(`${apiBase}/artists`, {
          headers: jamHeaders("/api/artists"),
          params: artistIds.reduce((acc, id, i) => {
            acc[`id[${i}]`] = id;
            return acc;
          }, {}),
          timeout: 8000,
        })
      ).data;
      artistMap = (artists || []).reduce(
        (m, a) => ({ ...m, [String(a.id)]: a.name }),
        {}
      );
    } catch (e) {
      artistMap = {};
    }
  }
  return {
    isEnd: tracks.length < pageSize,
    data: tracks.map((t) => formatMusicItem(t, artistMap[String(t.artistId)])),
  };
}

/** 播放：format 参数不受 from 签名绑定，直接替换；mp33 部分歌曲不存在，探测回退 */
const formatMap = {
  super: ["flac", "mp32"],
  high: ["mp33", "mp32"],
  standard: ["mp32", "mp31"],
  low: ["mp31"],
};

async function getMediaSource(musicItem, quality) {
  const formats = formatMap[quality] || ["mp32"];
  for (const format of formats) {
    const url = `https://prod-1.storage.jamendo.com/?trackid=${musicItem.id}&format=${format}`;
    try {
      const resp = await fetch(url, { method: "HEAD", timeout: 3000 });
      if (resp.status < 400) {
        return { url, quality };
      }
    } catch (e) {
      // 探测失败继续尝试下一档
    }
  }
  return null;
}

async function getLyric(musicItem) {
  const res = (
    await axios.get(`${apiBase}/tracks`, {
      headers: jamHeaders("/api/tracks"),
      params: { "id[0]": musicItem.id },
      timeout: 8000,
    })
  ).data;
  const lyrics = res?.[0]?.lyrics;
  if (!lyrics) return null;
  return { rawLrc: String(lyrics).replace(/<br\s*\/?>/gi, "\n") };
}

/** 专辑 */
async function getAlbumInfo(albumItem, page) {
  if (page > 1) return { isEnd: true, musicList: [] };
  const res = (
    await axios.get(`${apiBase}/albums`, {
      headers: jamHeaders("/api/albums"),
      params: { "id[0]": albumItem.id },
      timeout: 8000,
    })
  ).data;
  const album = res?.[0];
  if (!album) return { isEnd: true, musicList: [] };
  return {
    albumItem: {
      title: album.name,
      artist: album.artist?.name,
      artwork: album.cover?.medium || album.cover?.small,
      date: album.dateReleased,
      description: album.description || undefined,
    },
    isEnd: true,
    musicList: (album.tracks || []).map((t) =>
      formatMusicItem(t, album.artist?.name)
    ),
  };
}

module.exports = {
  platform: "Jamendo",
  version: "0.0.2",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/jamendo/index.js",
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
};
