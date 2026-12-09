const axios = require("axios");

/**
 * Audius 插件
 * 逻辑移植自 musicdl 的 AudiusMusicClient (https://github.com/CharlesPikachu/musicdl)
 * 官方公开 API，无需登录：https://docs.audius.org/api/
 */

const pageSize = 20;
const APP_NAME = "MusicFree";

const headers = {
  accept: "application/json",
  referer: "https://audius.co/",
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36",
};

const base = "https://api.audius.co/v1";

/** 工具函数 */

function pickArtwork(art) {
  if (!art) return undefined;
  return art["480x480"] || art["1000x1000"] || art["150x150"] || art["cover_art_medium"] || art["cover_art_large"] || art["cover_art"] || undefined;
}

function pickAvatar(avatar) {
  if (!avatar) return undefined;
  return avatar["480x480"] || avatar["1000x1000"] || avatar["150x150"] || avatar["medium"] || avatar["large"] || undefined;
}

function filterPlayable(track) {
  return !track.is_delete && !track.is_stream_gated;
}

function formatMusicItem(track) {
  return {
    id: String(track.id),
    title: track.title,
    artist: track.user?.name || track.user?.handle || "未知歌手",
    album: track.album_name || track.playlist_name || undefined,
    artwork: pickArtwork(track.artwork),
    duration: Number(track.duration) || 0,
    genre: track.genre,
    releaseDate: track.release_date,
    playCount: track.play_count,
    url: track.permalink ? `https://audius.co${track.permalink}` : undefined,
  };
}

function formatArtistItem(user) {
  return {
    id: String(user.id),
    name: user.name || user.handle,
    avatar: pickAvatar(user.profile_picture),
    description: user.bio || undefined,
    worksNum: user.track_count,
    fans: user.follower_count,
  };
}

function formatPlaylistItem(playlist) {
  return {
    id: String(playlist.id),
    title: playlist.playlist_name,
    artist: playlist.user?.name || playlist.user?.handle || "未知用户",
    artwork: pickArtwork(playlist.artwork),
    description: playlist.description || undefined,
    worksNum: playlist.track_count,
    playCount: playlist.total_play_count,
    isAlbum: playlist.is_album,
  };
}

function formatAlbumItem(playlist) {
  return {
    id: String(playlist.id),
    title: playlist.playlist_name,
    artist: playlist.user?.name || playlist.user?.handle || "未知歌手",
    artwork: pickArtwork(playlist.artwork),
    date: (playlist.release_date || "").slice(0, 10) || undefined,
    worksNum: playlist.track_count,
  };
}

function formatPagination(list, page) {
  return {
    isEnd: list.length < pageSize,
    data: list,
    page,
  };
}

/** 搜索 */

async function searchMusic(query, page) {
  const res = (
    await axios.get(`${base}/tracks/search`, {
      headers,
      params: {
        query,
        limit: pageSize,
        offset: (page - 1) * pageSize,
        app_name: APP_NAME,
      },
      timeout: 8000,
    })
  ).data;
  const tracks = (res.data || []).filter(filterPlayable).map(formatMusicItem);
  return formatPagination(tracks, page);
}

async function searchArtist(query, page) {
  const res = (
    await axios.get(`${base}/users/search`, {
      headers,
      params: {
        query,
        limit: pageSize,
        offset: (page - 1) * pageSize,
        app_name: APP_NAME,
      },
      timeout: 8000,
    })
  ).data;
  const artists = (res.data || []).map(formatArtistItem);
  return formatPagination(artists, page);
}

async function searchPlaylist(query, page) {
  const res = (
    await axios.get(`${base}/playlists/search`, {
      headers,
      params: {
        query,
        limit: pageSize,
        offset: (page - 1) * pageSize,
        app_name: APP_NAME,
      },
      timeout: 8000,
    })
  ).data;
  const playlists = (res.data || [])
    .filter((p) => !p.is_delete && !p.is_private)
    .map(formatPlaylistItem);
  return formatPagination(playlists, page);
}

/** 取音源：/tracks/{id}/stream 会 302 到具体节点，播放器自动跟随 */
async function getMediaSource(musicItem, quality) {
  const url = `${base}/tracks/${musicItem.id}/stream?app_name=${APP_NAME}`;
  return {
    url,
    headers: {
      "user-agent": headers["user-agent"],
      referer: headers.referer,
    },
  };
}

/** 歌手作品 */

async function getArtistWorks(artistItem, page, type) {
  if (type === "music") {
    const res = (
      await axios.get(`${base}/users/${artistItem.id}/tracks`, {
        headers,
        params: {
          limit: pageSize,
          offset: (page - 1) * pageSize,
          sort: "plays",
          app_name: APP_NAME,
        },
        timeout: 8000,
      })
    ).data;
    return formatPagination((res.data || []).filter(filterPlayable).map(formatMusicItem), page);
  } else {
    const res = (
      await axios.get(`${base}/users/${artistItem.id}/albums`, {
        headers,
        params: {
          limit: pageSize,
          offset: (page - 1) * pageSize,
          app_name: APP_NAME,
        },
        timeout: 8000,
      })
    ).data;
    const albums = (res.data || [])
      .filter((p) => !p.is_delete && !p.is_private)
      .map(formatAlbumItem);
    return formatPagination(albums, page);
  }
}

/** 专辑 / 歌单（Audius 的专辑本质上也是 playlist，is_album=true） */

async function getAlbumInfo(albumItem, page) {
  const res = (
    await axios.get(`${base}/playlists/${albumItem.id}/tracks`, {
      headers,
      params: { limit: pageSize, offset: (page - 1) * pageSize, app_name: APP_NAME },
      timeout: 8000,
    })
  ).data;
  const baseRes = {};
  if (page === 1) {
    const playlist = (
      await axios.get(`${base}/playlists/${albumItem.id}`, {
        headers,
        params: { app_name: APP_NAME },
        timeout: 8000,
      })
    ).data?.data?.[0];
    if (playlist) {
      baseRes.albumItem = formatAlbumItem(playlist);
    }
  }
  return {
    ...baseRes,
    isEnd: (res.data || []).length < pageSize,
    musicList: (res.data || []).filter(filterPlayable).map(formatMusicItem),
  };
}

async function getPlaylistInfo(playlistItem, page) {
  const res = (
    await axios.get(`${base}/playlists/${playlistItem.id}/tracks`, {
      headers,
      params: { limit: pageSize, offset: (page - 1) * pageSize, app_name: APP_NAME },
      timeout: 8000,
    })
  ).data;
  const baseRes = {};
  if (page === 1) {
    const playlist = (
      await axios.get(`${base}/playlists/${playlistItem.id}`, {
        headers,
        params: { app_name: APP_NAME },
        timeout: 8000,
      })
    ).data?.data?.[0];
    if (playlist) {
      baseRes.playlistItem = formatPlaylistItem(playlist);
    }
  }
  return {
    ...baseRes,
    isEnd: (res.data || []).length < pageSize,
    musicList: (res.data || []).filter(filterPlayable).map(formatMusicItem),
  };
}

/** 排行榜：trending 支持周榜/月榜/总榜 */

const trendingTimes = [
  ["week", "周榜"],
  ["month", "月榜"],
  ["all_time", "总榜"],
];

async function getTopLists() {
  return [
    {
      title: "Audius 热门",
      data: trendingTimes.map(([id, title]) => ({
        id,
        title: `趋势榜-${title}`,
        artwork: "https://audius.co/img/audiuslogo.svg",
        describe: "Audius 全网趋势歌曲",
      })),
    },
  ];
}

async function getTopListDetail(topListItem, page) {
  const res = (
    await axios.get(`${base}/tracks/trending`, {
      headers,
      params: {
        time: topListItem.id,
        limit: pageSize,
        offset: (page - 1) * pageSize,
        app_name: APP_NAME,
      },
      timeout: 8000,
    })
  ).data;
  return formatPagination((res.data || []).filter(filterPlayable).map(formatMusicItem), page);
}

/** 链接导入 */

/** resolve 会 302 到具体资源端点，axios 自动跟随；单资源返回 { data: {...} } */
async function resolveUrl(urlLike) {
  const res = (
    await axios.get(`${base}/resolve`, {
      headers,
      params: { url: urlLike.trim(), app_name: APP_NAME },
      timeout: 10000,
    })
  ).data;
  return res?.data;
}

async function importMusicItem(urlLike) {
  const item = await resolveUrl(urlLike);
  if (!item || item.track_id === undefined) throw new Error("无法识别的歌曲链接");
  return formatMusicItem(item);
}

async function importPlaylist(urlLike) {
  const item = await resolveUrl(urlLike);
  if (!item || item.playlist_id === undefined) throw new Error("无法识别的歌单链接");
  const tracks = (
    await axios.get(`${base}/playlists/${item.id}/tracks`, {
      headers,
      params: { app_name: APP_NAME },
      timeout: 10000,
    })
  ).data;
  return (tracks.data || []).filter(filterPlayable).map(formatMusicItem);
}

module.exports = {
  platform: "Audius",
  version: "0.0.2",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/audius/index.js",
  supportedSearchType: ["music", "artist", "playlist"],
  search(query, page, type) {
    if (type === "music") {
      return searchMusic(query, page);
    } else if (type === "artist") {
      return searchArtist(query, page);
    } else if (type === "playlist") {
      return searchPlaylist(query, page);
    }
    return { isEnd: true, data: [] };
  },
  getMediaSource,
  getArtistWorks,
  getAlbumInfo,
  getPlaylistInfo,
  getTopLists,
  getTopListDetail,
  importMusicItem,
  importPlaylist,
};
