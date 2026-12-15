"use strict";
const axios = require("axios");
const cheerio = require("cheerio");

const BASE_URL = "https://www.gequbao.com";
const DEFAULT_UA =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0";
const DEFAULT_COOKIE =
    "server_session_582b29ad=2ceba28561ed72275f5e4705a9e04283; first_referer=eyJpdiI6ImVpc2EzZHdPNHh4dVdnV0tPeGJWN3c9PSIsInZhbHVlIjoiSi81REVzVlgvTHVrdzc0cUxWTVRJYm5QclNVK1lIeU5XdHdpSXlpZGVWdGtqVE5uUzUzTWNndHJ5WXkxRk5NZTZyb2VzVlVaYk9QNVYySWFwNER1SEE9PSIsIm1hYyI6ImI0NTkzN2M4MmNmMTYzOGE5YzgxNWUyZThhN2M4YTIwMTA3NTYxZjYyZGMxOTc5OTBiY2M2MzE5NmVlNGVlNzIiLCJ0YWciOiIifQ%3D%3D; visitor_id=eyJpdiI6InZzTDRMaTRFN2NkK2JDZW1keGdKMHc9PSIsInZhbHVlIjoiVVJZS1NzdUtPMGErZ1ZxR1lsNXNKZ2Vha1k1WWw1RGVEQ2VIdVVLN0g3VmRKWEdtWmtZV1VhVEJMNGZaRkxiYUJmKzU3QVlOTVFZUlU1b0Uza3RaY2JqV3dVQS9vYWJmNnY2RkJKZE5Fck09IiwibWFjIjoiZTBlNGI1OTBlYmE3ZDdhZWMwNTk0MDJlYWMyNTY5ZTYxOGM1Y2UwZDY0NGQ4OWY0OTUyMWM5ZTE4MDBjZDg5OSIsInRhZyI6IiJ9; visit_visitor_id=eyJpdiI6IkdobWExVDVTLzZHemh0ZVgwVWI5dFE9PSIsInZhbHVlIjoibk5tdi9FZkwrN09TZDg0OXptZzJ5dUxzVms5WEpvZVFKT1JRZldnQmZPcUVrajBNTVluLzZwSWx0c1Q2TGNpUVp0VnpKanBZMUlOUGVrZUpjbVIyalRQQ0hneTNZTzJJZk5vdEM5K3ZLMmFQbmtySldUeGtDUWxGeS9WQ0pOL1BWeGNFOE5BY2EraS80TVA2VDNYMjBRPT0iLCJtYWMiOiJlNmI2NTM0YzVkZTI4ODAzZTRlN2UzNjU5ODgzNzliYTg3ZTg0YjA0ODIzYzRhOTc1M2E0YzdiNjgxNThmZjU5IiwidGFnIjoiIn0%3D; cf_clearance=Cs_VF7l21r_8N5EzRZCTbOSue_kETBTZIgzSOGnvQAS4zIxB9gFi4bPSPqs_UgMUIS-QanVRSF_u2deWuUosbBw2UcCW5YC6wZCqrgh31pF-DmudQBLLfPsN8TUwXzlm1JJIwfVfAgW_z34mVRAfmnEhXDXnd_xZW4CToBFxghs-Z_NODvjRfwunOfpI40hxpNYgLWp0dBLlX8I6lYCcCez8dwtjj_GOn1mcqXFxwn7frve_LM43l7BShEPcohKV3FW-91_1e0jMKgq8i8gDYa9KyRES3Q3bj_CuhPOrt-OiogVodB62XOS4ZaHKj9k8CbOdGWLrEnvx1n54YfHiwKHCN3Nnmb41K4n-pifMVZctic82A9HgGI1imC1o2BBo51TgZNJjfjA8u4shvRDd5PBQ0hq7ihNf6RrJPn0l1CRS6QbJQAM5ELSzvxAggtqC_sl2-pU1; gequbao_session=eyJpdiI6IlJaWGNSVGw1YVh6WVB2SXpBMkFPaEE9PSIsInZhbHVlIjoiaUcvVVVUdlArWUNoRWRCY054ZVpnYXhkdWFERWtCK2FOQXlzTG82YWhXZjZoREVCZHJaSFordVJTTUdPWWxCU08wd2xzSmRHWlo5dDE5aW9ES1VrMUtSZ0MyZ1hydUxMR0doZUw3cVYrdTUrcUF4STNqU0o0WVAzckV1eENWYnkiLCJtYWMiOiI4MWJiYjc5ZDA3Y2NlZmY1ZWU4ZjgyN2MwMTQyMTk1MGNkYmRjNzg1Zjk5NmUwYmE0ODUxODNiYTZiMTdiMTczIiwidGFnIjoiIn0%3D";

// 请求频率控制与缓存配置
const MIN_REQUEST_INTERVAL_MS = 1500;
const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const PAGE_CACHE_TTL_MS = 5 * 60 * 1000;
const LIST_CACHE_TTL_MS = 30 * 60 * 1000;
const MEDIA_CACHE_TTL_MS = 4 * 60 * 1000;
const MAX_CACHE_SIZE = 200;
const IMPORT_PLAYLIST_MAX_PAGES = 10;

// 排行榜/推荐页路径
const TOP_LIST_PATHS = {
    "week-download": "/top/week-download",
    "hot-music": "/hot-music",
};

let requestQueue = Promise.resolve();
let lastRequestTime = 0;

const searchCache = new Map();
const pageCache = new Map();
const listCache = new Map();
const mediaCache = new Map();
const inFlightRequests = new Map();

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function scheduleRequest(task) {
    const run = async () => {
        const now = Date.now();
        const waitMs = MIN_REQUEST_INTERVAL_MS - (now - lastRequestTime);
        if (waitMs > 0) {
            await sleep(waitMs);
        }
        lastRequestTime = Date.now();
        return task();
    };
    const result = requestQueue.then(run, run);
    requestQueue = result.catch(() => {});
    return result;
}

function getCache(cache, key) {
    const entry = cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expireAt) {
        cache.delete(key);
        return null;
    }
    return entry.value;
}

function setCache(cache, key, value, ttlMs) {
    if (cache.size >= MAX_CACHE_SIZE) {
        const firstKey = cache.keys().next().value;
        if (firstKey !== undefined) {
            cache.delete(firstKey);
        }
    }
    cache.set(key, {
        value,
        expireAt: Date.now() + ttlMs,
    });
}

function dedupe(key, fn) {
    if (inFlightRequests.has(key)) {
        return inFlightRequests.get(key);
    }
    const promise = Promise.resolve()
        .then(fn)
        .finally(() => {
            inFlightRequests.delete(key);
        });
    inFlightRequests.set(key, promise);
    return promise;
}

function getUserConfig() {
    if (typeof env !== "undefined" && typeof env.getUserVariables === "function") {
        return env.getUserVariables() || {};
    }
    return {};
}

function buildHeaders(extra) {
    const config = getUserConfig();
    const cookie = (config.cookie && config.cookie.trim()) || DEFAULT_COOKIE;
    const headers = {
        "User-Agent": (config.userAgent && config.userAgent.trim()) || DEFAULT_UA,
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
        Referer: `${BASE_URL}/`,
    };
    if (cookie) {
        headers.Cookie = cookie;
    }
    if (extra) {
        Object.assign(headers, extra);
    }
    return headers;
}

function parseDuration(durationText) {
    if (!durationText || typeof durationText !== "string") {
        return undefined;
    }
    const parts = durationText.trim().split(":").map(Number);
    if (parts.some((n) => Number.isNaN(n))) {
        return undefined;
    }
    if (parts.length === 2) {
        return parts[0] * 60 + parts[1];
    }
    if (parts.length === 3) {
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    return undefined;
}

function parseAppData(html) {
    const match = html.match(/window\.appData\s*=\s*JSON\.parse\('([\s\S]*?)'\)/);
    if (!match) {
        return null;
    }
    try {
        const unescaped = match[1]
            .replace(/\\u0022/g, '"')
            .replace(/\\\\/g, "\\");
        const data = JSON.parse(unescaped);
        if (data && typeof data.mp3_cover === "string") {
            data.mp3_cover = data.mp3_cover.replace(/\\\//g, "/");
        }
        return data;
    } catch (_) {
        return null;
    }
}

function mergeCookies(baseCookie, extraCookie) {
    if (!baseCookie) return extraCookie || "";
    if (!extraCookie) return baseCookie;
    const map = {};
    for (const part of `${baseCookie}; ${extraCookie}`.split(";")) {
        const idx = part.indexOf("=");
        if (idx > 0) {
            const k = part.slice(0, idx).trim();
            const v = part.slice(idx + 1).trim();
            if (k) map[k] = v;
        }
    }
    return Object.entries(map)
        .map(([k, v]) => `${k}=${v}`)
        .join("; ");
}

/**
 * 从列表页/搜索页/专题页中提取歌曲行。
 * 兼容三种行格式：
 *  - 搜索页：标题 \n - \n 歌手
 *  - 榜单页：标题 \n - 歌手
 *  - 专题页：序号 \n 标题 \n 歌手
 */
function parseMusicList($, scopeSelector) {
    const root = scopeSelector ? $(scopeSelector) : $.root();
    const seen = new Set();
    const list = [];

    root.find('a[href^="/music/"]').each((_, el) => {
        const $el = $(el);
        const href = $el.attr("href") || "";
        const idMatch = href.match(/\/music\/(\d+)/);
        if (!idMatch) {
            return;
        }
        const id = idMatch[1];
        const rawText = $el.text() || "";
        const lines = rawText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean);
        const joined = lines.join(" ");
        if (!joined || joined.includes("播放&下载")) {
            return;
        }

        let title = "";
        let artist = "";

        if (lines.length >= 3 && lines[1] === "-") {
            // 标题 - 歌手
            title = lines[0];
            artist = lines.slice(2).join(" ");
        } else if (lines.length >= 3 && /^\d{1,3}$/.test(lines[0])) {
            // 序号 标题 歌手（专题页）
            title = lines[1];
            artist = lines.slice(2).join(" ");
        } else if (lines.length >= 2) {
            title = lines[0];
            artist = lines.slice(1).join(" ");
        } else {
            return;
        }

        artist = artist.replace(/^-\s*/, "");
        const sepIdx = joined.lastIndexOf(" - ");
        if (!artist && sepIdx !== -1) {
            title = joined.slice(0, sepIdx).trim();
            artist = joined.slice(sepIdx + 3).trim();
        }

        title = (title || "").trim();
        artist = (artist || "").trim() || "未知歌手";
        if (!title || seen.has(id)) {
            return;
        }

        seen.add(id);
        list.push({
            id,
            title,
            artist,
        });
    });

    return list;
}

/** 列表页是否存在比 page 更大的分页 */
function hasNextPage($) {
    let maxPage = 1;
    $('a[href*="page="]').each((_, el) => {
        const href = $(el).attr("href") || "";
        const m = href.match(/[?&]page=(\d+)/);
        if (m) {
            const n = Number(m[1]);
            if (n > maxPage) {
                maxPage = n;
            }
        }
    });
    return maxPage > 1;
}

async function fetchMusicPage(id) {
    const cacheKey = String(id);
    const cached = getCache(pageCache, cacheKey);
    if (cached) {
        return cached;
    }

    return dedupe(`page:${cacheKey}`, () =>
        scheduleRequest(async () => {
            const cachedAgain = getCache(pageCache, cacheKey);
            if (cachedAgain) {
                return cachedAgain;
            }

            const url = `${BASE_URL}/music/${cacheKey}`;
            const res = await axios.get(url, {
                headers: buildHeaders({
                    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                }),
                timeout: 15000,
            });
            const html = typeof res.data === "string" ? res.data : "";
            const $ = cheerio.load(html);
            const appData = parseAppData(html);
            const rawLrc = $("#content-lrc").text().trim();
            const setCookies = Array.isArray(res.headers["set-cookie"])
                ? res.headers["set-cookie"].map((c) => c.split(";")[0]).join("; ")
                : "";
            const result = { appData, rawLrc, setCookies, url };
            setCache(pageCache, cacheKey, result, PAGE_CACHE_TTL_MS);
            return result;
        })
    );
}

/**
 * 抓取榜单/推荐/专题等列表页（30 分钟缓存）
 * @returns { musicList, hasNext, heading }
 */
async function fetchListPage(path, page) {
    const cacheKey = `${path}|${page}`;
    const cached = getCache(listCache, cacheKey);
    if (cached) {
        return cached;
    }

    return dedupe(`list:${cacheKey}`, () =>
        scheduleRequest(async () => {
            const cachedAgain = getCache(listCache, cacheKey);
            if (cachedAgain) {
                return cachedAgain;
            }

            const url =
                page > 1 ? `${BASE_URL}${path}?page=${page}` : `${BASE_URL}${path}`;
            const res = await axios.get(url, {
                headers: buildHeaders({
                    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                }),
                timeout: 15000,
            });
            const html = typeof res.data === "string" ? res.data : "";
            const $ = cheerio.load(html);
            // 专题页主列表在 #topic-song-list 中，限定作用域避免混入推荐区块
            const isTopic = /^\/topic\//.test(path);
            const scope = isTopic && $("#topic-song-list").length ? "#topic-song-list" : undefined;
            const result = {
                musicList: parseMusicList($, scope),
                hasNext: hasNextPage($),
                heading: $("h1").first().text().trim() || $("h5").first().text().trim() || "",
            };
            setCache(listCache, cacheKey, result, LIST_CACHE_TTL_MS);
            return result;
        })
    );
}

async function search(query, page, type) {
    if (type !== "music" && type !== "lyric") {
        return { isEnd: true, data: [] };
    }
    if (page > 1) {
        return { isEnd: true, data: [] };
    }

    const normalizedQuery = String(query || "").trim();
    if (!normalizedQuery) {
        return { isEnd: true, data: [] };
    }

    const cached = getCache(searchCache, normalizedQuery);
    if (cached) {
        return { isEnd: true, data: cached };
    }

    const data = await dedupe(`search:${normalizedQuery}`, () =>
        scheduleRequest(async () => {
            const cachedAgain = getCache(searchCache, normalizedQuery);
            if (cachedAgain) {
                return cachedAgain;
            }

            const res = await axios.get(`${BASE_URL}/s/${encodeURIComponent(normalizedQuery)}`, {
                headers: buildHeaders({
                    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                }),
                timeout: 15000,
            });
            const html = typeof res.data === "string" ? res.data : "";
            const $ = cheerio.load(html);
            // 排除「猜你想找」等推荐区块，只保留主结果列表
            $("#guess-musics-list").remove();
            const list = parseMusicList($);
            setCache(searchCache, normalizedQuery, list, SEARCH_CACHE_TTL_MS);
            return list;
        })
    );

    return {
        isEnd: true,
        data,
    };
}

async function getTopLists() {
    return [
        {
            title: "排行榜",
            data: [
                {
                    id: "week-download",
                    title: "周下载榜",
                    path: TOP_LIST_PATHS["week-download"],
                },
            ],
        },
        {
            title: "推荐",
            data: [
                {
                    id: "hot-music",
                    title: "热门推荐歌曲",
                    path: TOP_LIST_PATHS["hot-music"],
                },
            ],
        },
    ];
}

async function getTopListDetail(topListItem, page) {
    const path = (topListItem && (topListItem.path || TOP_LIST_PATHS[topListItem.id])) || "";
    if (!path) {
        return { isEnd: true, musicList: [] };
    }
    const result = await fetchListPage(path, page);
    const res = {
        isEnd: !result.hasNext,
        musicList: result.musicList,
    };
    if (page === 1 && result.heading) {
        res.topListItem = {
            ...topListItem,
            title: result.heading,
        };
    }
    return res;
}

async function getPlaylistInfo(playlistItem, page) {
    const path = playlistItem && playlistItem.path;
    if (!path || !/^\/topic\//.test(path)) {
        return { isEnd: true, musicList: [] };
    }
    const result = await fetchListPage(path, page);
    const res = {
        isEnd: !result.hasNext,
        musicList: result.musicList,
    };
    if (page === 1) {
        res.playlistItem = {
            ...playlistItem,
            title: result.heading || playlistItem.title,
        };
    }
    return res;
}

async function importPlaylist(urlLike) {
    const match = String(urlLike || "").match(/gequbao\.com(\/topic\/[a-z0-9-]+)/i);
    if (!match) {
        throw new Error("无法识别歌曲宝专题链接，请提供形如 https://www.gequbao.com/topic/zhoujielun-3q7t5h 的链接");
    }
    const path = match[1];
    const all = [];
    const seen = new Set();
    let page = 1;
    for (; page <= IMPORT_PLAYLIST_MAX_PAGES; page += 1) {
        const result = await fetchListPage(path, page);
        for (const item of result.musicList) {
            if (!seen.has(item.id)) {
                seen.add(item.id);
                all.push(item);
            }
        }
        if (!result.hasNext) {
            break;
        }
    }
    if (!all.length) {
        throw new Error("该专题下未找到歌曲");
    }
    return all;
}

async function getMusicInfo(musicItem) {
    const { appData } = await fetchMusicPage(musicItem.id);
    if (!appData) {
        return {};
    }
    const info = {};
    if (appData.mp3_title) info.title = appData.mp3_title;
    if (appData.mp3_author) info.artist = appData.mp3_author;
    if (appData.mp3_cover) info.artwork = appData.mp3_cover;
    const duration = parseDuration(appData.mp3_duration);
    if (duration) info.duration = duration;
    return info;
}

async function getLyric(musicItem) {
    const { appData, rawLrc } = await fetchMusicPage(musicItem.id);
    if (appData && appData.lrc_is_empty) {
        return { rawLrc: "" };
    }
    return {
        rawLrc: rawLrc || "",
    };
}

async function getMediaSource(musicItem, quality) {
    const cacheKey = String(musicItem.id);
    const cached = getCache(mediaCache, cacheKey);
    if (cached) {
        return cached;
    }

    return dedupe(`media:${cacheKey}`, async () => {
        const { appData, setCookies, url: referer } = await fetchMusicPage(musicItem.id);
        if (!appData || !appData.play_id) {
            return null;
        }

        const config = getUserConfig();
        const baseCookie = (config.cookie && config.cookie.trim()) || DEFAULT_COOKIE;
        const cookie = mergeCookies(baseCookie, setCookies);

        const postHeaders = buildHeaders({
            Accept: "application/json, text/javascript, */*; q=0.01",
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "X-Requested-With": "XMLHttpRequest",
            Origin: BASE_URL,
            Referer: referer,
        });
        if (cookie) {
            postHeaders.Cookie = cookie;
        }

        const res = await scheduleRequest(() =>
            axios.post(
                `${BASE_URL}/member/common-play-url`,
                `id=${encodeURIComponent(appData.play_id)}&purpose=play`,
                {
                    headers: postHeaders,
                    timeout: 15000,
                }
            )
        );

        const body = res.data;
        if (!body || body.code !== 1 || !body.data || !body.data.url) {
            if (body && body.msg) {
                throw new Error(body.msg);
            }
            return null;
        }

        let audioUrl = body.data.url;
        if (audioUrl.includes("antiserver.kuwo.cn")) {
            const parsed = new URL(audioUrl);
            parsed.searchParams.set("type", "convert_url3");
            const convertRes = await axios.get(parsed.href, {
                headers: { "User-Agent": postHeaders["User-Agent"] },
                timeout: 10000,
            });
            if (!convertRes.data || convertRes.data.code !== 200 || !convertRes.data.url) {
                return null;
            }
            audioUrl = convertRes.data.url;
        }

        const result = {
            url: audioUrl,
            maxAge: 240,
        };
        setCache(mediaCache, cacheKey, result, MEDIA_CACHE_TTL_MS);
        return result;
    });
}

async function importMusicItem(urlLike) {
    const match = String(urlLike || "").match(/gequbao\.com\/music\/(\d+)/);
    if (!match) {
        throw new Error("无法识别歌曲宝链接，请提供形如 https://www.gequbao.com/music/4188 的链接");
    }
    const id = match[1];
    const { appData } = await fetchMusicPage(id);
    if (!appData) {
        throw new Error("获取歌曲信息失败");
    }
    return {
        id,
        title: appData.mp3_title || "未知歌曲",
        artist: appData.mp3_author || "未知歌手",
        artwork: appData.mp3_cover || undefined,
        duration: parseDuration(appData.mp3_duration),
    };
}

module.exports = {
    platform: "歌曲宝",
    version: "0.0.5",
    author: "小趴菜",
    description:
        "歌曲宝（gequbao.com）插件：搜索音乐/歌词、周下载榜、热门推荐、专题歌单导入。内置串行限流与缓存以防封禁；如遇 403 请在插件设置中更新浏览器 Cookie（含 cf_clearance）与 User-Agent。",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/thirdPlugin/gequbao/index.js",
    supportedSearchType: ["music", "lyric"],
    userVariables: [
        {
            key: "cookie",
            name: "Cookie",
            hint: "浏览器打开 https://www.gequbao.com/ 通过验证后复制的 Cookie（需包含 cf_clearance）",
        },
        {
            key: "userAgent",
            name: "User-Agent",
            hint: "可选，与获取 Cookie 时一致的浏览器 User-Agent",
        },
    ],
    hints: {
        importMusicItem: ["请输入歌曲宝单曲链接，如 https://www.gequbao.com/music/4188"],
        importPlaylist: ["请输入歌曲宝专题链接，如 https://www.gequbao.com/topic/zhoujielun-3q7t5h"],
    },
    search,
    getTopLists,
    getTopListDetail,
    getPlaylistInfo,
    importPlaylist,
    getMusicInfo,
    getLyric,
    getMediaSource,
    importMusicItem,
};
