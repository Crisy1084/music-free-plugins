const axios = require("axios");

/**
 * SoundCloud 插件
 * 逻辑移植自 musicdl 的 SoundCloudMusicClient (https://github.com/CharlesPikachu/musicdl)
 * client_id 从 soundcloud.com 首页 JS 里提取；取流走 media.transcodings：
 * progressive → mp3 直链；普通 hls → m3u8（安卓端 ExoPlayer 支持）；加密 hls(DRM) 不可播
 */

const pageSize = 20;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const apiBase = "https://api-v2.soundcloud.com";
/** client_id 会定期轮换，以下为兜底值 */
const fallbackClientId = "ZQwbK1JR6Svs9xsJzQ0oDqiegz0A2U8d";

let cachedClientId = null;

async function getClientId() {
  if (cachedClientId) return cachedClientId;
  try {
    const home = (
      await axios.get("https://soundcloud.com/", {
        headers: { "user-agent": UA },
        timeout: 10000,
      })
    ).data;
    const scripts =
      home.match(
        /<script[^>]+src="(https:\/\/a-v2\.sndcdn\.com\/assets\/[^"]+\.js)"/g
      )?.map((s) => s.match(/src="([^"]+)"/)?.[1] || "").filter(Boolean) || [];
    for (const url of [...scripts].reverse()) {
      try {
        const js = (
          await axios.get(url, {
            headers: { "user-agent": UA },
            timeout: 10000,
          })
        ).data;
        const m = js.match(/client_id\s*[:=]\s*"([0-9a-zA-Z]{32})"/);
        if (m) {
          cachedClientId = m[1];
          return cachedClientId;
        }
      } catch (e) {
        // 单个 JS 拉取失败继续
      }
    }
  } catch (e) {
    // 首页拉取失败走兜底
  }
  cachedClientId = fallbackClientId;
  return cachedClientId;
}

async function apiGet(path, params) {
  const clientId = await getClientId();
  return (
    await axios.get(`${apiBase}${path}`, {
      headers: { "user-agent": UA },
      params: { client_id: clientId, ...params },
      timeout: 10000,
    })
  ).data;
}

function upgradeArtwork(url) {
  if (!url) return undefined;
  return url.replace(/-(large|t\d+x\d+)\.(jpg|png)/, "-t500x500.$2");
}

function formatMusicItem(track) {
  return {
    id: String(track.id),
    title: track.title || "",
    artist:
      track.publisher_metadata?.artist || track.user?.username || "未知歌手",
    album: track.publisher_metadata?.album_title || undefined,
    artwork: upgradeArtwork(track.artwork_url),
    duration: Math.round((track.duration || 0) / 1000),
    date: track.release_date || track.created_at?.slice(0, 10),
    playCount: track.playback_count,
    genre: track.genre,
  };
}

function formatArtistItem(user) {
  return {
    id: String(user.id),
    name: user.username,
    avatar: upgradeArtwork(user.avatar_url),
    description: user.description || undefined,
    worksNum: user.track_count,
    fans: user.followers_count,
  };
}

async function searchMusic(query, page) {
  const res = await apiGet("/search/tracks", {
    q: query,
    limit: pageSize,
    offset: (page - 1) * pageSize,
    linked_partitioning: 1,
  });
  const data = (res.collection || [])
    .filter((t) => t.streamable !== false && (!t.kind || t.kind === "track"))
    .map(formatMusicItem);
  return { isEnd: !(res.next_href && data.length >= pageSize - 2), data };
}

async function searchArtist(query, page) {
  const res = await apiGet("/search/users", {
    q: query,
    limit: pageSize,
    offset: (page - 1) * pageSize,
    linked_partitioning: 1,
  });
  const data = (res.collection || []).map(formatArtistItem);
  return { isEnd: data.length < pageSize, data };
}

/** 音质：SoundCloud 只提供 aac_96k / aac_160k 两档（abr_sq 为自适应兜底） */
const presetForQuality = {
  super: ["aac_160k", "aac_96k", "abr_sq"],
  high: ["aac_160k", "aac_96k", "abr_sq"],
  standard: ["aac_96k", "aac_160k", "abr_sq"],
  low: ["aac_96k", "aac_160k", "abr_sq"],
};

async function getMediaSource(musicItem, quality) {
  const presets = presetForQuality[quality] || ["aac_96k"];
  const full = await apiGet(`/tracks/${musicItem.id}`, {});
  const transcodings = (full.media?.transcodings || []);
  const trackAuth = full.track_auth || "";
  // progressive（mp3 直链）优先
  const progressive = transcodings.find(
    (tc) => tc.format?.protocol === "progressive" && !tc.snipped
  );
  if (progressive?.url) {
    const resolved = (
      await axios.get(progressive.url, {
        headers: { "user-agent": UA },
        params: { client_id: cachedClientId, track_authorization: trackAuth },
        timeout: 10000,
      })
    ).data;
    if (resolved?.url) {
      return { url: resolved.url, maxAge: 3600 };
    }
  }
  // 普通 hls（m3u8），跳过 ctr-/cbc- 加密流与试听片段
  for (const preset of presets) {
    const tc = transcodings.find(
      (t) =>
        t.format?.protocol === "hls" &&
        t.preset === preset &&
        !t.snipped &&
        t.url
    );
    if (!tc) continue;
    const resolved = (
      await axios.get(tc.url, {
        headers: { "user-agent": UA },
        params: { client_id: cachedClientId, track_authorization: trackAuth },
        timeout: 10000,
      })
    ).data;
    if (resolved?.url) {
      return { url: resolved.url, maxAge: 1800, quality };
    }
  }
  return null;
}

async function getArtistWorks(artistItem, page, type) {
  if (type !== "music") return { isEnd: true, data: [] };
  const res = await apiGet(`/users/${artistItem.id}/tracks`, {
    limit: pageSize,
    offset: (page - 1) * pageSize,
    linked_partitioning: 1,
  });
  const data = (res.collection || [])
    .filter((t) => t.streamable !== false)
    .map(formatMusicItem);
  return { isEnd: data.length < pageSize, data };
}

async function importPlaylist(urlLike) {
  const match = urlLike.match(/https?:\/\/soundcloud\.com\/[^\s]+/i);
  if (!match) throw new Error("无法识别的歌单链接");
  const res = await apiGet("/resolve", { url: match[0] });
  if (res.kind !== "playlist") throw new Error("链接不是歌单");
  return (res.tracks || [])
    .filter((t) => t.streamable !== false)
    .map(formatMusicItem);
}

module.exports = {
  platform: "SoundCloud",
  version: "0.0.2",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/soundcloud/index.js",
  supportedSearchType: ["music", "artist"],
  search(query, page, type) {
    if (type === "music") {
      return searchMusic(query, page);
    } else if (type === "artist") {
      return searchArtist(query, page);
    }
    return { isEnd: true, data: [] };
  },
  getMediaSource,
  getArtistWorks,
  importPlaylist,
};
