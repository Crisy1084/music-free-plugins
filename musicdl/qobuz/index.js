const axios = require("axios");
const CryptoJS = require("crypto-js");

/**
 * Qobuz 插件
 * 逻辑移植自 musicdl 的 QobuzMusicClient (https://github.com/CharlesPikachu/musicdl)
 * 搜索/浏览：www.qobuz.com/api.json/0.2 公开 API，需 app_id + md5 请求签名
 *   app_id / secret 硬编码自 musicdl（open.qobuz.com 前端 main.js 中同步抓取），
 *   签名规则：md5(method去斜杠 + 参数按 key 排序的 k+v 拼接（排除 app_id/request_ts/request_sig）+ request_ts + secret)
 * 播放：匿名调用 track/getFileUrl 只返回 30 秒试听 mp3（sample=true，UserUnauthenticated），
 *   全曲流需订阅账号的 X-User-Auth-Token，插件不做。
 */

const BASE_URL = "https://www.qobuz.com/api.json/0.2";
const SEARCH_APP_ID = "712109809";
const SEARCH_APP_SECRET = "589be88e4538daea11f509d29e4a23b1";
const PAGE_SIZE = 20;

const headers = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
  accept: "application/json",
  "x-app-id": SEARCH_APP_ID,
};

/** musicdl 的 getrequestsig：method 去掉斜杠，参数按 key 字典序拼接 k+v（排除签名用参数），最后拼时间戳与 secret 取 md5 */
function getRequestSig(method, args, requestTs, secret) {
  const normalized = String(method).replace(/^\//, "").replace(/\//g, "");
  const ignoreKeys = { app_id: 1, request_ts: 1, request_sig: 1 };
  const sortedArgs = Object.keys(args)
    .sort()
    .filter((k) => !ignoreKeys[k])
    .map((k) => `${k}${args[k]}`)
    .join("");
  return CryptoJS.MD5(`${normalized}${sortedArgs}${requestTs}${secret}`).toString();
}

/** 构造带签名的 API 请求（params 会被签名并附上 app_id/request_ts/request_sig） */
async function apiGet(method, params) {
  const requestTs = String(Math.floor(Date.now() / 1000));
  const requestSig = getRequestSig(method, params, requestTs, SEARCH_APP_SECRET);
  const res = await axios.get(`${BASE_URL}/${method}`, {
    headers,
    params: {
      ...params,
      app_id: SEARCH_APP_ID,
      request_ts: requestTs,
      request_sig: requestSig,
    },
    timeout: 9000,
  });
  return res.data || {};
}

/** 分页包装 */
function paginate(data, page, pageSize) {
  const items = data && data.items ? data.items : [];
  const total = Number(data && data.total) || 0;
  const offset = (page - 1) * pageSize;
  return {
    isEnd: items.length === 0 || offset + items.length >= total,
    data: items,
  };
}

/** track → MusicItem */
function formatMusicItem(track) {
  if (!track || track.id === undefined) return null;
  return {
    id: String(track.id),
    title: track.title || "",
    artist: (track.performer && track.performer.name) || "未知歌手",
    album: track.album && track.album.title,
    artwork: track.album && track.album.image && track.album.image.large,
    duration: Math.round(Number(track.duration) || 0),
  };
}

/** album → AlbumItem */
function formatAlbumItem(album) {
  if (!album || !album.id) return null;
  return {
    id: String(album.id),
    title: album.title || "",
    artist: (album.artist && album.artist.name) || "",
    artwork: album.image && album.image.large,
    date: album.release_date_original || album.release_date_stream || undefined,
    worksNum: album.tracks_count || undefined,
  };
}

/** artist → ArtistItem */
function formatArtistItem(artist) {
  if (!artist || artist.id === undefined) return null;
  return {
    id: String(artist.id),
    name: artist.name || "",
    avatar: artist.image && (artist.image.large || artist.image.medium),
    worksNum: artist.albums_count || undefined,
  };
}

/** playlist → PlaylistItem */
function formatPlaylistItem(playlist) {
  if (!playlist || playlist.id === undefined) return null;
  return {
    id: String(playlist.id),
    title: playlist.name || "",
    artist: playlist.owner && (playlist.owner.name || playlist.owner.login),
    artwork:
      (playlist.image && playlist.image.large) ||
      (playlist.images && playlist.images[0] && playlist.images[0].large),
    worksNum: playlist.tracks_count || undefined,
  };
}

/** 搜索（catalog/search，offset 分页） */
async function search(query, page, type) {
  if (!["music", "album", "artist", "playlist"].includes(type)) {
    return { isEnd: true, data: [] };
  }
  const offset = (page - 1) * PAGE_SIZE;
  const data = await apiGet("catalog/search", {
    query,
    limit: PAGE_SIZE,
    offset,
  });
  const section =
    type === "album"
      ? data.albums
      : type === "artist"
        ? data.artists
        : type === "playlist"
          ? data.playlists
          : data.tracks;
  const result = paginate(section, page, PAGE_SIZE);
  if (type === "album") {
    result.data = result.data.map(formatAlbumItem).filter(Boolean);
  } else if (type === "artist") {
    result.data = result.data.map(formatArtistItem).filter(Boolean);
  } else if (type === "playlist") {
    result.data = result.data.map(formatPlaylistItem).filter(Boolean);
  } else {
    result.data = result.data.map(formatMusicItem).filter(Boolean);
  }
  return result;
}

/** 取音源：匿名 track/getFileUrl 只返回 30 秒试听（所有音质同一地址），链接带 hmac 约 24 小时有效 */
async function getMediaSource(musicItem) {
  const data = await apiGet("track/getFileUrl", {
    track_id: String(musicItem.id),
    format_id: "5",
    intent: "stream",
  });
  if (!data || !data.url || !String(data.url).startsWith("http")) {
    return null;
  }
  return { url: data.url, maxAge: 3600 };
}

/** 专辑详情（tracks 随 limit/offset 分页） */
async function getAlbumInfo(albumItem, page) {
  const pageSize = 20;
  const data = await apiGet("album/get", {
    album_id: albumItem.id,
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  const albumInfo = {
    title: data.title,
    artist: data.artist && data.artist.name,
    artwork: data.image && data.image.large,
    description: data.label && data.label.name ? `${data.label.name} 发行` : undefined,
    date: data.release_date_original || data.release_date_stream,
    worksNum: data.tracks_count,
  };
  const result = paginate(data.tracks, page, pageSize);
  return {
    isEnd: result.isEnd,
    musicList: result.data.map(formatMusicItem).filter(Boolean),
    albumItem: albumInfo,
  };
}

/** 歌单曲目（playlist/get extra=tracks，offset 分页） */
async function getPlaylistInfo(playlistItem, page) {
  const pageSize = 50;
  const data = await apiGet("playlist/get", {
    playlist_id: playlistItem.id,
    extra: "tracks",
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  const playlistInfo = {
    title: data.name,
    artist: data.owner && (data.owner.name || data.owner.login),
    artwork: data.image && data.image.large,
    worksNum: data.tracks_count,
  };
  const result = paginate(data.tracks, page, pageSize);
  return {
    isEnd: result.isEnd,
    musicList: result.data.map(formatMusicItem).filter(Boolean),
    playlistItem: playlistInfo,
  };
}

/** 歌手作品：album → 专辑列表（artist/get extra=albums）；music 暂无公开接口 */
async function getArtistWorks(artistItem, page, type) {
  if (type !== "album") {
    return { isEnd: true, data: [] };
  }
  const pageSize = 20;
  const data = await apiGet("artist/get", {
    artist_id: artistItem.id,
    extra: "albums",
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  const result = paginate(data.albums, page, pageSize);
  result.data = result.data.map(formatAlbumItem).filter(Boolean);
  return result;
}

/** 从链接中提取 ID（支持 open.qobuz.com / play.qobuz.com / www.qobuz.com 链接或纯 ID） */
function extractId(urlLike, kind) {
  const text = String(urlLike || "").trim();
  const m = text.match(new RegExp(`qobuz\\.com\\/(?:[a-z-]+\\/)?${kind}\\/([A-Za-z0-9_-]+)`, "i"));
  if (m) return m[1];
  if (/^\d+$/.test(text)) return text;
  return null;
}

/** 导入单曲 */
async function importMusicItem(urlLike) {
  const id = extractId(urlLike, "track");
  if (!id) {
    throw new Error("无法识别的链接，支持 open.qobuz.com/track/{id} 或纯数字 ID");
  }
  const data = await apiGet("track/get", { track_id: id });
  const item = formatMusicItem(data);
  if (!item) {
    throw new Error("歌曲不存在");
  }
  return item;
}

/** 导入歌单 */
async function importPlaylist(urlLike) {
  const id = extractId(urlLike, "playlist");
  if (!id) {
    throw new Error("无法识别的链接，支持 open.qobuz.com/playlist/{id} 或纯数字 ID");
  }
  const result = await getPlaylistInfo({ id }, 1);
  return result.musicList;
}

module.exports = {
  platform: "Qobuz",
  version: "0.0.1",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/qobuz/index.js",
  supportedSearchType: ["music", "album", "artist", "playlist"],
  search,
  getMediaSource,
  getAlbumInfo,
  getPlaylistInfo,
  getArtistWorks,
  importMusicItem,
  importPlaylist,
  hints: {
    importMusicItem: ["https://open.qobuz.com/track/47463975", "支持 Qobuz 单曲链接或纯数字 ID"],
    importPlaylist: ["https://open.qobuz.com/playlist/7187819", "支持 Qobuz 歌单链接或纯数字 ID"],
  },
};
