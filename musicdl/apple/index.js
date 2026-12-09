const axios = require("axios");

/**
 * Apple Music 插件
 * 逻辑移植自 musicdl 的 AppleMusicClient (https://github.com/CharlesPikachu/musicdl)
 * Token：匿名访问 music.apple.com 首页，从 /assets/index~xxx.js 中正则抓取开发者
 *   Bearer JWT（eyJ...eyJ...，约两个月轮换一次，插件每次会话自动重新抓取）。
 * 搜索/浏览：amp-api.music.apple.com/v1/catalog/{storefront}/...（匿名可用，必须带 Origin 头）。
 * 播放：匿名只有 attributes.previews[0].url（30 秒试听 m4a/aac）；
 *   全曲需订阅账号的 media-user-token（extendedAssetUrls），插件不做。
 * 歌词：amp-api 歌词接口需订阅账号的 media-user-token，匿名拿不到，不实现。
 */

const HOMEPAGE = "https://music.apple.com";
const AMP_API = "https://amp-api.music.apple.com";

const headers = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36",
  accept: "*/*",
  origin: HOMEPAGE,
  referer: `${HOMEPAGE}/`,
  "accept-language": "en-US",
};

/** 用户可配置店面，默认 us */
function getStorefront() {
  let vars = {};
  try {
    vars = env.getUserVariables() || {};
  } catch (e) {
    vars = {};
  }
  const sf = String(vars.storefront || "").trim().toLowerCase();
  return /^[a-z]{2}$/.test(sf) ? sf : "us";
}

/** 开发者 token 缓存（同一会话只抓一次） */
let cachedToken = null;

/** 从 music.apple.com 首页 HTML 找 index~xxx.js，再从 JS 里正则抓 eyJ 开发的 JWT */
async function getDeveloperToken() {
  if (cachedToken) {
    return cachedToken;
  }
  const homeRes = await axios.get(`${HOMEPAGE}/us/browse`, {
    headers: { "user-agent": headers["user-agent"], accept: "text/html" },
    timeout: 10000,
    maxRedirects: 5,
  });
  const match = String(homeRes.data || "").match(/\/(assets\/index[~-][^/"]+\.js)/);
  if (!match) {
    throw new Error("首页中未找到 index.js 地址");
  }
  const jsRes = await axios.get(`${HOMEPAGE}/${match[1]}`, {
    headers: { "user-agent": headers["user-agent"] },
    timeout: 10000,
  });
  const tokenMatch = String(jsRes.data || "").match(
    /"(eyJ[A-Za-z0-9\-_]+\.eyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)"/
  );
  if (!tokenMatch) {
    throw new Error("index.js 中未找到开发者 token");
  }
  cachedToken = tokenMatch[1];
  return cachedToken;
}

/** amp-api GET（自动带 Bearer 与 Origin） */
async function apiGet(path, params) {
  const token = await getDeveloperToken();
  const res = await axios.get(`${AMP_API}${path}`, {
    headers: { ...headers, authorization: `Bearer ${token}` },
    params,
    timeout: 9000,
  });
  return res.data || {};
}

/** artwork 模板 {w}x{h}bb.jpg → 600x600（与 musicdl 一致，bb 为按边界缩放） */
function formatArtwork(artwork) {
  const url = artwork && artwork.url;
  if (!url || url.indexOf("{w}") === -1) {
    return url || undefined;
  }
  return url.replace("{w}", "600").replace("{h}", "600");
}

/** 30 秒试听地址 */
function pickPreview(attributes) {
  const previews = attributes && attributes.previews;
  const url = previews && previews[0] && previews[0].url;
  return url && String(url).startsWith("http") ? url : undefined;
}

/** song 资源 → MusicItem */
function formatMusicItem(song) {
  if (!song || song.id === undefined) return null;
  const attr = song.attributes || {};
  return {
    id: String(song.id),
    title: attr.name || "",
    artist: attr.artistName || "未知歌手",
    album: attr.albumName || undefined,
    artwork: formatArtwork(attr.artwork),
    duration: Math.round((Number(attr.durationInMillis) || 0) / 1000),
    previewUrl: pickPreview(attr),
  };
}

/** album 资源 → AlbumItem */
function formatAlbumItem(album) {
  if (!album || album.id === undefined) return null;
  const attr = album.attributes || {};
  return {
    id: String(album.id),
    title: attr.name || "",
    artist: attr.artistName || "",
    artwork: formatArtwork(attr.artwork),
    date: attr.releaseDate || undefined,
    worksNum: attr.trackCount || undefined,
  };
}

/** artist 资源 → ArtistItem */
function formatArtistItem(artist) {
  if (!artist || artist.id === undefined) return null;
  const attr = artist.attributes || {};
  return {
    id: String(artist.id),
    name: attr.name || "",
    avatar: formatArtwork(attr.artwork),
    description: attr.artistBio && attr.artistBio.standard
      ? attr.artistBio.standard.replace(/<[^>]+>/g, "").trim()
      : undefined,
  };
}

/** playlist 资源 → PlaylistItem */
function formatPlaylistItem(playlist) {
  if (!playlist || playlist.id === undefined) return null;
  const attr = playlist.attributes || {};
  return {
    id: String(playlist.id),
    title: attr.name || "",
    artist: attr.curatorName || "",
    artwork: formatArtwork(attr.artwork),
    description:
      attr.description && (attr.description.standard || attr.description.short)
        ? String(attr.description.standard || attr.description.short).replace(/<[^>]+>/g, "").trim()
        : undefined,
  };
}

/** catalog/search（types 对应媒体类型，offset 分页） */
async function search(query, page, type) {
  const types = { music: "songs", album: "albums", artist: "artists", playlist: "playlists" };
  if (!types[type]) {
    return { isEnd: true, data: [] };
  }
  const storefront = getStorefront();
  const limit = 20;
  const offset = (page - 1) * limit;
  const data = await apiGet(`/v1/catalog/${storefront}/search`, {
    term: query,
    types: types[type],
    limit,
    offset,
  });
  const results = data.results || {};
  const key = types[type];
  const section = results[key] || {};
  const items = section.data || [];
  const formatters = {
    songs: formatMusicItem,
    albums: formatAlbumItem,
    artists: formatArtistItem,
    playlists: formatPlaylistItem,
  };
  // 搜索接口不返回总数，取到空即结束
  return {
    isEnd: items.length === 0,
    data: items.map(formatters[key]).filter(Boolean),
  };
}

/** 取音源：匿名仅 30 秒试听，所有音质同一地址 */
async function getMediaSource(musicItem) {
  let previewUrl = musicItem.previewUrl;
  if (!previewUrl) {
    const storefront = getStorefront();
    const data = await apiGet(`/v1/catalog/${storefront}/songs/${musicItem.id}`, null);
    const attr = data.data && data.data[0] && data.data[0].attributes;
    previewUrl = attr && pickPreview(attr);
  }
  if (!previewUrl) {
    return null;
  }
  return { url: previewUrl, maxAge: 86400 };
}

/** 歌曲信息补全 */
async function getMusicInfo(musicItem) {
  const storefront = getStorefront();
  const data = await apiGet(`/v1/catalog/${storefront}/songs/${musicItem.id}`, null);
  const song = data.data && data.data[0];
  if (!song) {
    return {};
  }
  const attr = song.attributes || {};
  const info = {};
  if (attr.name) info.title = attr.name;
  if (attr.artistName) info.artist = attr.artistName;
  if (attr.albumName) info.album = attr.albumName;
  if (attr.artwork) info.artwork = formatArtwork(attr.artwork);
  if (attr.durationInMillis) info.duration = Math.round(attr.durationInMillis / 1000);
  if (attr.releaseDate) info.date = attr.releaseDate;
  if (attr.genreNames && attr.genreNames.length) info.genre = attr.genreNames.join(" / ");
  if (attr.isrc) info.isrc = attr.isrc;
  return info;
}

/** 关系型分页取曲目/专辑列表（next 为 amp-api 相对路径，带 offset） */
async function getRelationshipList(basePath, relPath, page, pageSize) {
  const storefront = getStorefront();
  if (page === 1) {
    const params = { include: relPath };
    params[`limit[${relPath}]`] = pageSize;
    const data = await apiGet(basePath, params);
    const rel = data.data && data.data[0] && data.data[0].relationships;
    const section = (rel && rel[relPath]) || {};
    return { items: section.data || [], next: section.next || null };
  }
  const offset = (page - 1) * pageSize;
  const data = await apiGet(`${basePath}/${relPath}`, { limit: pageSize, offset });
  return { items: data.data || [], next: data.next || null };
}

/** 专辑曲目 */
async function getAlbumInfo(albumItem, page) {
  const pageSize = 100;
  const storefront = getStorefront();
  if (page === 1) {
    const token = await getDeveloperToken();
    const res = await axios.get(`${AMP_API}/v1/catalog/${storefront}/albums/${albumItem.id}`, {
      headers: { ...headers, authorization: `Bearer ${token}` },
      params: { include: "tracks", "limit[tracks]": pageSize },
      timeout: 9000,
    });
    const album = res.data.data && res.data.data[0];
    if (!album) {
      throw new Error("专辑不存在");
    }
    const attr = album.attributes || {};
    const rel = (album.relationships || {}).tracks || {};
    const items = rel.data || [];
    return {
      isEnd: !rel.next,
      musicList: items.map(formatMusicItem).filter(Boolean),
      albumItem: {
        title: attr.name,
        artist: attr.artistName,
        artwork: formatArtwork(attr.artwork),
        date: attr.releaseDate,
        worksNum: attr.trackCount,
        description:
          attr.editorialNotes && attr.editorialNotes.standard
            ? attr.editorialNotes.standard
            : undefined,
      },
    };
  }
  const { items, next } = await getRelationshipList(
    `/v1/catalog/${storefront}/albums/${albumItem.id}`,
    "tracks",
    page,
    pageSize
  );
  return {
    isEnd: !next,
    musicList: items.map(formatMusicItem).filter(Boolean),
  };
}

/** 歌单曲目 */
async function getPlaylistInfo(playlistItem, page) {
  const pageSize = 100;
  const storefront = getStorefront();
  if (page === 1) {
    const token = await getDeveloperToken();
    const res = await axios.get(
      `${AMP_API}/v1/catalog/${storefront}/playlists/${playlistItem.id}`,
      {
        headers: { ...headers, authorization: `Bearer ${token}` },
        params: { include: "tracks", "limit[tracks]": pageSize },
        timeout: 9000,
      }
    );
    const playlist = res.data.data && res.data.data[0];
    if (!playlist) {
      throw new Error("歌单不存在");
    }
    const attr = playlist.attributes || {};
    const rel = (playlist.relationships || {}).tracks || {};
    const items = rel.data || [];
    return {
      isEnd: !rel.next,
      musicList: items.map(formatMusicItem).filter(Boolean),
      playlistItem: {
        title: attr.name,
        artist: attr.curatorName,
        artwork: formatArtwork(attr.artwork),
        description:
          attr.description && (attr.description.standard || attr.description.short)
            ? String(attr.description.standard || attr.description.short).replace(/<[^>]+>/g, "").trim()
            : undefined,
      },
    };
  }
  const { items, next } = await getRelationshipList(
    `/v1/catalog/${storefront}/playlists/${playlistItem.id}`,
    "tracks",
    page,
    pageSize
  );
  return {
    isEnd: !next,
    musicList: items.map(formatMusicItem).filter(Boolean),
  };
}

/** 歌手作品：album → 专辑列表；music 无公开接口 */
async function getArtistWorks(artistItem, page, type) {
  if (type !== "album") {
    return { isEnd: true, data: [] };
  }
  const pageSize = 100;
  const storefront = getStorefront();
  const { items, next } = await getRelationshipList(
    `/v1/catalog/${storefront}/artists/${artistItem.id}`,
    "albums",
    page,
    pageSize
  );
  return {
    isEnd: !next,
    data: items.map(formatAlbumItem).filter(Boolean),
  };
}

/** 从链接提取资源类型与 ID */
function parseAppleUrl(urlLike) {
  const text = String(urlLike || "").trim();
  const m = text.match(/music\.apple\.com\/([a-z]{2})\/(song|album|playlist)\/[^/]*\/([A-Za-z0-9.]+)/i);
  if (!m) {
    return null;
  }
  const queryI = text.match(/[?&]i=(\d+)/);
  return {
    storefront: m[1].toLowerCase(),
    kind: m[2].toLowerCase(),
    id: m[3],
    songId: queryI && queryI[1] ? queryI[1] : null,
  };
}

/** 导入单曲：支持歌曲链接、专辑链接（带 ?i= 曲目）或纯数字 ID */
async function importMusicItem(urlLike) {
  const text = String(urlLike || "").trim();
  const parsed = parseAppleUrl(text);
  const storefront = getStorefront();
  if (parsed && (parsed.kind === "song" || parsed.songId)) {
    return formatMusicItem(
      (
        await apiGet(
          `/v1/catalog/${parsed.storefront || storefront}/songs/${parsed.songId || parsed.id}`,
          null,
          storefront
        )
      ).data[0]
    );
  }
  const songId = /^\d+$/.test(text) ? text : null;
  if (songId) {
    return formatMusicItem(
      (await apiGet(`/v1/catalog/${storefront}/songs/${songId}`, null)).data[0]
    );
  }
  throw new Error("无法识别的链接，支持 music.apple.com 歌曲链接（或专辑链接 ?i=曲目ID）或纯数字 ID");
}

/** 导入歌单 */
async function importPlaylist(urlLike) {
  const parsed = parseAppleUrl(String(urlLike || "").trim());
  if (!parsed || parsed.kind !== "playlist") {
    throw new Error("无法识别的链接，支持 music.apple.com 歌单链接");
  }
  const result = await getPlaylistInfo({ id: parsed.id }, 1);
  return result.musicList;
}

module.exports = {
  platform: "AppleMusic",
  version: "0.0.1",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/apple/index.js",
  supportedSearchType: ["music", "album", "artist", "playlist"],
  userVariables: [
    {
      key: "storefront",
      name: "店面",
      hint: "Apple Music 区域代码（us / cn / hk / tw 等），默认 us",
    },
  ],
  search,
  getMediaSource,
  getMusicInfo,
  getAlbumInfo,
  getPlaylistInfo,
  getArtistWorks,
  importMusicItem,
  importPlaylist,
  hints: {
    importMusicItem: [
      "https://music.apple.com/us/song/someone-like-you/1544491998",
      "支持 Apple Music 歌曲/专辑链接或纯数字 ID",
    ],
    importPlaylist: [
      "https://music.apple.com/us/playlist/adele-essentials/pl.efaeab71d9cd4e079d9d1097c3b6b525",
      "支持 Apple Music 歌单链接",
    ],
  },
};
