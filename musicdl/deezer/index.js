const axios = require("axios");

/**
 * Deezer 插件
 * 逻辑移植自 musicdl 的 DeezerMusicClient (https://github.com/CharlesPikachu/musicdl)
 * 搜索/浏览：api.deezer.com 公开 REST API（无需登录）
 * 播放：匿名只能拿到 track.preview（30 秒 mp3 试听）
 *   官方全曲需 arl cookie 登录 + license_token 换 media.deezer.com 加密流 + Blowfish 解密，
 *   插件环境（crypto-js）无 Blowfish 实现，全曲技术上不可行。
 * 歌词：pipe.deezer.com API 需账号 JWT（匿名 login/renew 返回 400），不实现。
 */

const PAGE_SIZE = 30;

const headers = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36",
  accept: "*/*",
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

/** 封面 URL：Deezer 返回固定尺寸档位，挑最大的 xl，兜底 medium */
function pickCover(obj) {
  if (!obj) return undefined;
  return obj.picture_xl || obj.picture_big || obj.picture_medium || obj.picture || undefined;
}

function pickAlbumCover(obj) {
  if (!obj) return undefined;
  return obj.cover_xl || obj.cover_big || obj.cover_medium || obj.cover || undefined;
}

/** track → MusicItem（preview 带后续播放需要的试听地址） */
function formatMusicItem(track) {
  if (!track || track.id === undefined) return null;
  return {
    id: String(track.id),
    title: track.title || track.title_short || "",
    artist:
      (track.artist && track.artist.name) ||
      (track.contributors || []).map((c) => c.name).filter(Boolean).join(", ") ||
      "未知歌手",
    album: track.album && track.album.title,
    artwork: pickAlbumCover(track.album),
    duration: Number(track.duration) || 0,
    previewUrl: track.preview || undefined,
  };
}

/** 分页包装：根据 total 判断 isEnd */
function paginate(items, total, page, pageSize) {
  const offset = (page - 1) * pageSize;
  const isEnd = items.length === 0 || offset + items.length >= total;
  return { isEnd, data: items.filter(Boolean) };
}

/** 搜索歌曲 */
async function searchMusic(query, page) {
  const data = await get("https://api.deezer.com/search/track", {
    q: query,
    index: (page - 1) * PAGE_SIZE,
    limit: PAGE_SIZE,
  });
  return paginate((data.data || []).map(formatMusicItem), data.total || 0, page, PAGE_SIZE);
}

/** 搜索专辑 */
async function searchAlbum(query, page) {
  const data = await get("https://api.deezer.com/search/album", {
    q: query,
    index: (page - 1) * PAGE_SIZE,
    limit: PAGE_SIZE,
  });
  const items = (data.data || []).map((al) => ({
    id: String(al.id),
    title: al.title || "",
    artist: (al.artist && al.artist.name) || "",
    artwork: pickAlbumCover(al),
    date: al.release_date || undefined,
    worksNum: al.nb_track || undefined,
  }));
  return paginate(items, data.total || 0, page, PAGE_SIZE);
}

/** 搜索歌手 */
async function searchArtist(query, page) {
  const data = await get("https://api.deezer.com/search/artist", {
    q: query,
    index: (page - 1) * PAGE_SIZE,
    limit: PAGE_SIZE,
  });
  const items = (data.data || []).map((ar) => ({
    id: String(ar.id),
    name: ar.name || "",
    avatar: pickCover(ar),
    worksNum: ar.nb_album || undefined,
    fans: ar.nb_fan || undefined,
  }));
  return paginate(items, data.total || 0, page, PAGE_SIZE);
}

/** 搜索歌单 */
async function searchPlaylist(query, page) {
  const data = await get("https://api.deezer.com/search/playlist", {
    q: query,
    index: (page - 1) * PAGE_SIZE,
    limit: PAGE_SIZE,
  });
  const items = (data.data || []).map((pl) => ({
    id: String(pl.id),
    title: pl.title || "",
    artist: pl.user && pl.user.name,
    artwork: pickCover(pl),
    worksNum: pl.nb_tracks || undefined,
  }));
  return paginate(items, data.total || 0, page, PAGE_SIZE);
}

/** 取音源：所有音质统一返回 30 秒试听 mp3（预览地址带签名，约 24 小时有效） */
async function getMediaSource(musicItem) {
  let previewUrl = musicItem.previewUrl;
  if (!previewUrl) {
    const track = await get(`https://api.deezer.com/track/${musicItem.id}`);
    previewUrl = track.preview;
  }
  if (!previewUrl) {
    return null;
  }
  return { url: previewUrl, maxAge: 3600 };
}

/** 歌曲详情补充（发行日期等；匿名拿不到歌词） */
async function getMusicInfo(musicItem) {
  const track = await get(`https://api.deezer.com/track/${musicItem.id}`);
  if (!track || track.error) {
    return {};
  }
  const info = {};
  if (!musicItem.artwork && track.album) info.artwork = pickAlbumCover(track.album);
  if (track.release_date) info.date = track.release_date;
  if (track.album && track.album.title) info.album = track.album.title;
  if (track.bpm) info.bpm = track.bpm;
  return info;
}

/** 专辑曲目（分页） */
async function getAlbumInfo(albumItem, page) {
  const pageSize = 50;
  const offset = (page - 1) * pageSize;
  if (page === 1) {
    const album = await get(`https://api.deezer.com/album/${albumItem.id}`);
    if (album.error) {
      throw new Error("专辑不存在或接口出错");
    }
    const albumInfo = {
      title: album.title,
      artist: album.artist && album.artist.name,
      artwork: pickAlbumCover(album),
      description: album.label ? `${album.label} 发行` : undefined,
      date: album.release_date,
      worksNum: album.nb_tracks,
    };
    const tracks = album.tracks && album.tracks.data ? album.tracks.data : [];
    const total = (album.tracks && album.tracks.total) || album.nb_tracks || tracks.length;
    const musicList = tracks.map(formatMusicItem);
    // 第一页不足时补拉后续页
    if (musicList.length < total && musicList.length > 0) {
      const rest = await get(`https://api.deezer.com/album/${albumItem.id}/tracks`, {
        index: musicList.length,
        limit: total - musicList.length,
      });
      (rest.data || []).forEach((t) => musicList.push(formatMusicItem(t)));
    }
    return { isEnd: true, musicList, albumItem: albumInfo };
  }
  const data = await get(`https://api.deezer.com/album/${albumItem.id}/tracks`, {
    index: offset,
    limit: pageSize,
  });
  return paginate((data.data || []).map(formatMusicItem), data.total || 0, page, pageSize);
}

/** 歌单曲目（分页） */
async function getPlaylistInfo(playlistItem, page) {
  const pageSize = 100;
  const offset = (page - 1) * pageSize;
  if (page === 1) {
    const playlist = await get(`https://api.deezer.com/playlist/${playlistItem.id}`);
    if (playlist.error) {
      throw new Error("歌单不存在或接口出错");
    }
    const info = {
      title: playlist.title,
      artist: playlist.creator && playlist.creator.name,
      artwork: pickCover(playlist),
      worksNum: playlist.nb_tracks,
      createAt: playlist.creation_date ? Date.parse(playlist.creation_date) : undefined,
    };
    const tracks = playlist.tracks && playlist.tracks.data ? playlist.tracks.data : [];
    const total = (playlist.tracks && playlist.tracks.total) || playlist.nb_tracks || tracks.length;
    const musicList = tracks.map(formatMusicItem);
    if (musicList.length < total && musicList.length > 0) {
      const rest = await get(`https://api.deezer.com/playlist/${playlistItem.id}/tracks`, {
        index: musicList.length,
        limit: total - musicList.length,
      });
      (rest.data || []).forEach((t) => musicList.push(formatMusicItem(t)));
    }
    return { isEnd: true, musicList, playlistItem: info };
  }
  const data = await get(`https://api.deezer.com/playlist/${playlistItem.id}/tracks`, {
    index: offset,
    limit: pageSize,
  });
  return paginate((data.data || []).map(formatMusicItem), data.total || 0, page, pageSize);
}

/** 歌手作品：music → 热门单曲，album → 专辑列表 */
async function getArtistWorks(artistItem, page, type) {
  const pageSize = 30;
  const offset = (page - 1) * pageSize;
  if (type === "album") {
    const data = await get(`https://api.deezer.com/artist/${artistItem.id}/albums`, {
      index: offset,
      limit: pageSize,
    });
    const items = (data.data || []).map((al) => ({
      id: String(al.id),
      title: al.title || "",
      artist: al.artist && al.artist.name,
      artwork: pickAlbumCover(al),
      date: al.release_date || undefined,
      worksNum: al.nb_track || undefined,
    }));
    return paginate(items, data.total || 0, page, pageSize);
  }
  if (type === "music") {
    const data = await get(`https://api.deezer.com/artist/${artistItem.id}/top`, {
      index: offset,
      limit: pageSize,
    });
    return paginate((data.data || []).map(formatMusicItem), data.total || 0, page, pageSize);
  }
  return { isEnd: true, data: [] };
}

/** 排行榜入口（Deezer 官方 chart，genre=0 为全球总榜） */
function getTopLists() {
  return [
    {
      title: "Deezer 排行榜",
      data: [
        {
          id: "chart-0-tracks",
          title: "全球热门单曲 Top100",
          artwork:
            "https://cdn-images.dzcdn.net/images/playlist/0b92c2f9e94a1a3650f0de769c4fc07c/500x500-000000-80-0-0.jpg",
        },
        {
          id: "chart-116-tracks",
          title: "流行单曲榜",
        },
        {
          id: "chart-152-tracks",
          title: "摇滚单曲榜",
        },
      ],
    },
  ];
}

/** 榜单详情：chart/{genre}/tracks */
async function getTopListDetail(topListItem, page) {
  const genre = topListItem.id.replace("chart-", "").replace("-tracks", "");
  const pageSize = 50;
  const data = await get(`https://api.deezer.com/chart/${genre}/tracks`, {
    index: (page - 1) * pageSize,
    limit: pageSize,
  });
  const result = paginate(
    (data.data || []).map(formatMusicItem),
    data.total || 100,
    page,
    pageSize
  );
  return { isEnd: result.isEnd, musicList: result.data };
}

/** 从链接或纯文本中提取 ID */
function extractIdFromUrl(urlLike, kind) {
  const text = String(urlLike || "").trim();
  const m = text.match(new RegExp(`(?:deezer\\.com\\/[a-z]{2}\\/)?(?:${kind})\\/(\\d+)`, "i"));
  if (m) return m[1];
  if (/^\d+$/.test(text)) return text;
  return null;
}

/** 导入单曲：支持 deezer.com 单曲链接或纯 ID */
async function importMusicItem(urlLike) {
  const id = extractIdFromUrl(urlLike, "track");
  if (!id) {
    throw new Error("无法识别的链接，支持 https://www.deezer.com/track/{id} 或纯数字 ID");
  }
  const track = await get(`https://api.deezer.com/track/${id}`);
  if (track.error) {
    throw new Error("歌曲不存在");
  }
  return formatMusicItem(track);
}

/** 导入歌单：支持 deezer.com 歌单链接或纯 ID */
async function importPlaylist(urlLike) {
  const id = extractIdFromUrl(urlLike, "playlist");
  if (!id) {
    throw new Error("无法识别的链接，支持 https://www.deezer.com/playlist/{id} 或纯数字 ID");
  }
  const result = await getPlaylistInfo({ id }, 1);
  return result.musicList;
}

module.exports = {
  platform: "Deezer",
  version: "0.0.1",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/deezer/index.js",
  supportedSearchType: ["music", "album", "artist", "playlist"],
  search(query, page, type) {
    if (type === "music") return searchMusic(query, page);
    if (type === "album") return searchAlbum(query, page);
    if (type === "artist") return searchArtist(query, page);
    if (type === "playlist") return searchPlaylist(query, page);
    return { isEnd: true, data: [] };
  },
  getMediaSource,
  getMusicInfo,
  getAlbumInfo,
  getPlaylistInfo,
  getArtistWorks,
  getTopLists,
  getTopListDetail,
  importMusicItem,
  importPlaylist,
  hints: {
    importMusicItem: [
      "https://www.deezer.com/track/1174602992",
      "支持 deezer.com 单曲链接或纯数字 ID",
    ],
    importPlaylist: [
      "https://www.deezer.com/playlist/3155776842",
      "支持 deezer.com 歌单链接或纯数字 ID",
    ],
  },
};
