const axios = require("axios");
const CryptoJS = require("crypto-js");

/**
 * Spotify 插件（搜索 + 30 秒匿名试听播放）
 * 逻辑移植自 musicdl 的 SpotifyMusicClient (https://github.com/CharlesPikachu/musicdl)
 * 链路：open.spotify.com 首页取 clientVersion → TOTP(HMAC-SHA1, v61 secret) 换匿名
 * access_token → clienttoken.spotify.com 换 client_token → api-partner pathfinder
 * searchDesktop GraphQL 搜索 → embed 页 __NEXT_DATA__ 提取 audioPreview(30s mp3) 播放。
 * 官方全曲为 DRM 加密，匿名场景（源码中作者亦标注 TODO: Solve DRM Issues）仅试听可播。
 */

const BROWSER_VERSION = "145";
const USER_AGENT = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${BROWSER_VERSION}.0.0.0 Safari/537.36`;
const COMMON_HEADERS = {
  "User-Agent": USER_AGENT,
  "Content-Type": "application/json",
  "Sec-Ch-Ua": `"Chromium";v="${BROWSER_VERSION}", "Not(A:Brand";v="24", "Google Chrome";v="${BROWSER_VERSION}"`,
  "Accept-Language": "en-US,en;q=0.9",
};
const TIMEOUT = 8000;

/** musicdl spotifyutils.py 中的 TOTP secret（按 clientVersion 大版本轮换） */
const TOTP_SECRETS = {
  59: [123, 105, 79, 70, 110, 59, 52, 125, 60, 49, 80, 70, 89, 75, 80, 86, 63, 53, 123, 37, 117, 49, 52, 93, 77, 62, 47, 86, 48, 104, 68, 72],
  60: [79, 109, 69, 123, 90, 65, 46, 74, 94, 34, 58, 48, 70, 71, 92, 85, 122, 63, 91, 64, 87, 87],
  61: [44, 55, 47, 42, 70, 40, 34, 114, 76, 74, 50, 111, 120, 97, 75, 76, 94, 102, 43, 69, 49, 120, 118, 80, 64, 78],
};
const TOTP_VERSION = 61;

/** searchDesktop persisted query hash（来自 musicdl SpotifyMusicClientSearchUtils） */
const SEARCH_HASH = "fcad5a3e0d5af727fb76966f06971c19cfa2275e6ff7671196753e008611873c";

const PAGE_SIZE = 20;

/** 会话缓存（内存级；access_token/client_token 都有时效） */
const session = {
  clientVersion: undefined,
  deviceId: undefined,
  accessToken: undefined,
  accessTokenExpiresAt: 0,
  clientId: undefined,
  clientToken: undefined,
  clientTokenExpiresAt: 0,
};

/** 通用请求（config.headers 会并入 COMMON_HEADERS 而非覆盖） */
async function request(method, url, config) {
  const cfg = Object.assign({}, config);
  cfg.headers = Object.assign({}, COMMON_HEADERS, cfg.headers || {});
  const resp = await axios.request(Object.assign({ method, url, timeout: TIMEOUT }, cfg));
  return resp;
}

/** 对应 musicdl generatetotp：secret 变换后做 HMAC-SHA1 TOTP，6 位数字 */
function generateTotp(secret) {
  const transformed = secret.map((e, t) => e ^ ((t % 33) + 9));
  const digitsStr = transformed.join("");
  const key = CryptoJS.enc.Utf8.parse(digitsStr);
  const timeStep = Math.floor(Date.now() / 1000 / 30);
  const timeHex = ("000000000000000" + timeStep.toString(16)).slice(-16);
  const digest = CryptoJS.HmacSHA1(CryptoJS.enc.Hex.parse(timeHex), key);
  const hex = CryptoJS.enc.Hex.stringify(digest);
  const offset = parseInt(hex.slice(38, 40), 16) & 0xf;
  let code = 0;
  for (let i = 0; i < 4; i += 1) {
    code = code * 256 + parseInt(hex.substr(offset * 2 + i * 2, 2), 16);
  }
  code &= 0x7fffffff;
  return String(code % 1000000).padStart(6, "0");
}

function extractClientVersion(html) {
  const m = html.match(/<script id="appServerConfig" type="text\/plain">([^<]+)<\/script>/);
  if (m) {
    try {
      const cfg = JSON.parse(
        CryptoJS.enc.Base64.parse(m[1].replace(/-/g, "+").replace(/_/g, "/")).toString(CryptoJS.enc.Utf8)
      );
      if (cfg && cfg.clientVersion) return cfg.clientVersion;
    } catch (e) {
      // fallthrough
    }
  }
  const rm = html.match(/"clientVersion":"([^"]+)"/);
  return rm ? rm[1] : undefined;
}

function extractDeviceId(respHeaders) {
  const setCookies = respHeaders && (respHeaders["set-cookie"] || respHeaders["Set-Cookie"]);
  if (Array.isArray(setCookies)) {
    for (const line of setCookies) {
      const m = line.match(/sp_t=([^;]+)/);
      if (m) return m[1];
    }
  }
  // 无 cookie 时用随机设备号
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** 对应 musicdl getsessiondata：首页拿 clientVersion / deviceId */
async function getSessionData() {
  if (session.clientVersion && session.deviceId) {
    return { clientVersion: session.clientVersion, deviceId: session.deviceId };
  }
  const resp = await request("GET", "https://open.spotify.com/", { headers: { Accept: "text/html" } });
  session.clientVersion = extractClientVersion(String(resp.data));
  session.deviceId = extractDeviceId(resp.headers);
  if (!session.clientVersion) {
    session.clientVersion = "1.3.14.1962.gd7665d7a01c6";
  }
  return { clientVersion: session.clientVersion, deviceId: session.deviceId };
}

/** 对应 musicdl getaccesstoken */
async function getAccessToken() {
  const now = Date.now();
  if (session.accessToken && now < session.accessTokenExpiresAt - 60000) {
    return session.accessToken;
  }
  await getSessionData();
  const totpVer = TOTP_VERSION;
  const secret = TOTP_SECRETS[totpVer] || TOTP_SECRETS[61];
  const totp = generateTotp(secret);
  const resp = await request("GET", "https://open.spotify.com/api/token", {
    params: {
      reason: "init",
      productType: "web-player",
      totp,
      totpVer: String(totpVer),
      totpServer: totp,
    },
  });
  const data = resp.data || {};
  if (!data.accessToken) {
    throw new Error("Spotify 匿名 access_token 获取失败（TOTP 链路可能已失效）");
  }
  session.accessToken = data.accessToken;
  session.clientId = data.clientId;
  session.accessTokenExpiresAt = Number(data.accessTokenExpirationTimestampMs) || now + 3000000;
  return session.accessToken;
}

/** 对应 musicdl getclienttoken */
async function getClientToken() {
  const now = Date.now();
  if (session.clientToken && now < session.clientTokenExpiresAt) {
    return session.clientToken;
  }
  const { clientVersion, deviceId } = await getSessionData();
  const accessToken = await getAccessToken();
  const clientId = session.clientId || "d8a5ed958d274c2e8ee717e6a4b0971d";
  const resp = await request("POST", "https://clienttoken.spotify.com/v1/clienttoken", {
    headers: { Accept: "application/json" },
    data: {
      client_data: {
        client_version: clientVersion,
        client_id: clientId,
        js_sdk_data: {
          device_brand: "unknown",
          device_model: "unknown",
          os: "windows",
          os_version: "NT 10.0",
          device_id: deviceId,
          device_type: "computer",
        },
      },
    },
  });
  const token = resp.data && resp.data.granted_token && resp.data.granted_token.token;
  if (!token) {
    throw new Error("Spotify client_token 获取失败");
  }
  session.clientToken = token;
  session.clientTokenExpiresAt = now + 3600 * 1000;
  return token;
}

/** pathfinder GraphQL（对应 musicdl SpotifyMusicClientSearchUtils.query） */
async function pathfinderQuery(payload) {
  const accessToken = await getAccessToken();
  let clientToken = "";
  try {
    clientToken = await getClientToken();
  } catch (e) {
    clientToken = "";
  }
  const { clientVersion } = await getSessionData();
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    "Client-Token": clientToken,
    "Spotify-App-Version": clientVersion,
    "Content-Type": "application/json;charset=UTF-8",
  };
  const resp = await request("POST", "https://api-partner.spotify.com/pathfinder/v2/query", {
    headers,
    data: payload,
  });
  return resp.data;
}

function pickCover(albumOfTrack) {
  const sources =
    albumOfTrack && albumOfTrack.coverArt && albumOfTrack.coverArt.sources;
  if (!sources || !sources.length) return undefined;
  let best = sources[0];
  for (const s of sources) {
    if ((s.width || 0) >= (best.width || 0)) best = s;
  }
  return best.url;
}

function formatMusicItem(entry) {
  const data = entry && entry.item && entry.item.data;
  if (!data || !data.id) return undefined;
  const artists = ((data.artists && data.artists.items) || [])
    .map((a) => a.profile && a.profile.name)
    .filter(Boolean);
  return {
    id: String(data.id),
    title: data.name || "未知曲目",
    artist: artists.join(", ") || "未知歌手",
    album: data.albumOfTrack && data.albumOfTrack.name,
    artwork: pickCover(data.albumOfTrack),
    duration: Math.round((data.duration && data.duration.totalMilliseconds) / 1000) || undefined,
    // Spotify 匿名仅 30 秒试听可播
    _isTrial: true,
  };
}

async function searchMusic(query, page) {
  const offset = (page - 1) * PAGE_SIZE;
  const payload = {
    variables: {
      searchTerm: query,
      offset,
      limit: PAGE_SIZE,
      numberOfTopResults: 5,
      includeAudiobooks: true,
      includeArtistHasConcertsField: false,
      includePreReleases: true,
      includeAuthors: false,
    },
    operationName: "searchDesktop",
    extensions: { persistedQuery: { version: 1, sha256Hash: SEARCH_HASH } },
  };
  const result = await pathfinderQuery(payload);
  const tracks = (((result.data || {}).searchV2 || {}).tracksV2 || {}).items || [];
  const totalCount =
    (((result.data || {}).searchV2 || {}).tracksV2 || {}).totalCount || 0;
  const data = tracks.map(formatMusicItem).filter(Boolean);
  return { isEnd: data.length === 0 || offset + data.length >= totalCount, data };
}

/** embed 页提取试听地址（30s mp3） */
async function getPreviewUrl(musicItem) {
  if (musicItem._previewUrl) return musicItem._previewUrl;
  const resp = await request("GET", `https://open.spotify.com/embed/track/${musicItem.id}`, {
    headers: { Accept: "text/html", Referer: "https://open.spotify.com/" },
  });
  const m = String(resp.data).match(
    /<script id="__NEXT_DATA__" type="application\/json">([^<]+)<\/script>/
  );
  if (!m) throw new Error("Spotify embed 页面解析失败");
  let previewUrl;
  try {
    const nextData = JSON.parse(m[1]);
    const entity = nextData.props.pageProps.state.data.entity;
    if (entity && entity.audioPreview && entity.audioPreview.url) {
      previewUrl = entity.audioPreview.url;
    }
  } catch (e) {
    throw new Error("Spotify embed 数据解析失败");
  }
  if (!previewUrl) {
    throw new Error("该曲目没有可用的 30 秒试听");
  }
  return previewUrl;
}

module.exports = {
  platform: "Spotify",
  version: "0.0.1",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/spotify/index.js",
  supportedSearchType: ["music"],

  async search(query, page, type) {
    if (type !== "music" || !query) {
      return { isEnd: true, data: [] };
    }
    return searchMusic(query, page || 1);
  },

  async getMediaSource(musicItem, quality) {
    // 官方全曲为 DRM，匿名仅 30 秒试听；所有音质档返回同一试听地址
    const url = await getPreviewUrl(musicItem);
    return { url, maxAge: 3600 };
  },

  async getMusicInfo(musicItem) {
    // embed 页带出的补充信息（发行日期等）
    const resp = await request("GET", `https://open.spotify.com/embed/track/${musicItem.id}`, {
      headers: { Accept: "text/html", Referer: "https://open.spotify.com/" },
    });
    const m = String(resp.data).match(
      /<script id="__NEXT_DATA__" type="application\/json">([^<]+)<\/script>/
    );
    if (!m) return musicItem;
    try {
      const entity = JSON.parse(m[1]).props.pageProps.state.data.entity;
      const artists = ((entity.artists || [])).map((a) => a.name).filter(Boolean);
      const info = { id: musicItem.id };
      if (artists.length) info.artist = artists.join(", ");
      if (entity.name) info.title = entity.name;
      if (entity.duration) info.duration = Math.round(entity.duration / 1000);
      if (entity.releaseDate && entity.releaseDate.isoString) {
        info.releaseDate = String(entity.releaseDate.isoString).slice(0, 10);
      }
      if (entity.isExplicit !== undefined) info._isExplicit = entity.isExplicit;
      return info;
    } catch (e) {
      return musicItem;
    }
  },
};
