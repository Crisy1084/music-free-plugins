"use strict";
const axios = require("axios");
const cheerio = require("cheerio");

const BASE_URL = "https://www.gequbao.com";
const DEFAULT_UA =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0";
const DEFAULT_COOKIE =
    "visitor_id=eyJpdiI6InZzTDRMaTRFN2NkK2JDZW1keGdKMHc9PSIsInZhbHVlIjoiVVJZS1NzdUtPMGErZ1ZxR1lsNXNKZ2Vha1k1WWw1RGVEQ2VIdVVLN0g3VmRKWEdtWmtZV1VhVEJMNGZaRkxiYUJmKzU3QVlOTVFZUlU1b0Uza3RaY2JqV3dVQS9vYWJmNnY2RkJKZE5Fck09IiwibWFjIjoiZTBlNGI1OTBlYmE3ZDdhZWMwNTk0MDJlYWMyNTY5ZTYxOGM1Y2UwZDY0NGQ4OWY0OTUyMWM5ZTE4MDBjZDg5OSIsInRhZyI6IiJ9; cf_clearance=CgfPAbANEfpHap1yAbe3bg84-8yzYm_axfYGd3i_QeUWH4xu0RtY2ht_40ImYb4Lv1JVsEEb7fctB4Ckl2JViuya0OdaHi5IkqJdGgNfenB9W3kXXKyT47TvKxRoPlaw2ok4ukyl1TV98V8jBc1l1nwD3Fr8Ba-DFYkcD0LDHAiZJoQMRz1ebzm7lg2Dgu1upuieJjZmuu8UZBeOg2fdHOnkVy8ObNwcjpeDpa4MTfzv980qlt6YcTJgH9-z8De-TvAg8LLi_eNsCLple43pJU0UqyvhWIt2JH3rOIU36RD7iU8ZqbAcEC8e5EDRNkpjwl16lHVE7ZK98cpFDwQPLt7_uOFJLuywLNKJCDu1WXTkx7Vls1EhrYuf2pVCtTzna4QasGod0_wipsdEzV59pPTskIb_Br3VbBJabrvgTczO0Gs8X6hAbBpA3KQMZ9OqtZfsF68; gequbao_session=eyJpdiI6Im1Kb0pFdFVOUmdGYXR5MXR2bmwvb0E9PSIsInZhbHVlIjoiYlN3MFM0cXdQa3pSSUpJVzMyUlpaN2U5aHN0SmZoUG11eFErWVNHNzZRdVFLcmx1UG00UUZld0VlOWNxbEJvL01BRXFxUnJTbkt5b0t5cXF1TVowdlgvZ2w4L0VtOU1FRFhKTGhtaTdjMlZqWHlJL3dhckxSRlNJUVlBMWRZWlAiLCJtYWMiOiIzYjMxNTYyNzE5ZDhlMjRmOGEyNTk4NzhiMDlmZTAwOWNjZjVkYzNmMjEwZTkyZGZmYjVmNTVlNGQwZGEzMzYxIiwidGFnIjoiIn0%3D";

// 请求频率控制与缓存配置
const MIN_REQUEST_INTERVAL_MS = 1500;
const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const PAGE_CACHE_TTL_MS = 5 * 60 * 1000;
const MEDIA_CACHE_TTL_MS = 4 * 60 * 1000;
const MAX_CACHE_SIZE = 100;

let requestQueue = Promise.resolve();
let lastRequestTime = 0;

const searchCache = new Map();
const pageCache = new Map();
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

            const seen = new Set();
            const list = [];

            $('a[href^="/music/"]').each((_, el) => {
                const $el = $(el);
                const href = $el.attr("href") || "";
                const idMatch = href.match(/^\/music\/(\d+)/);
                if (!idMatch) {
                    return;
                }
                const id = idMatch[1];
                const rawText = $el.text().replace(/\s+/g, " ").trim();
                if (!rawText || rawText.includes("播放&下载") || seen.has(id)) {
                    return;
                }

                let title = rawText;
                let artist = "未知歌手";
                const sepIdx = rawText.lastIndexOf(" - ");
                if (sepIdx !== -1) {
                    title = rawText.slice(0, sepIdx).trim();
                    artist = rawText.slice(sepIdx + 3).trim() || "未知歌手";
                }

                if (!title) {
                    return;
                }
                seen.add(id);
                list.push({
                    id,
                    title,
                    artist,
                });
            });

            setCache(searchCache, normalizedQuery, list, SEARCH_CACHE_TTL_MS);
            return list;
        })
    );

    return {
        isEnd: true,
        data,
    };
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
    version: "0.0.3",
    author: "小趴菜",
    description: "歌曲宝（gequbao.com）音乐与歌词插件，内置串行限流与缓存。如遇 403 验证，请在插件设置中更新浏览器 Cookie（含 cf_clearance）及对应 User-Agent。",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/dist/gequbao/index.js",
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
    },
    search,
    getMusicInfo,
    getLyric,
    getMediaSource,
    importMusicItem,
};
