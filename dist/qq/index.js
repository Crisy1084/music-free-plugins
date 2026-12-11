"use strict";
const axios = require("axios");

// QQ音乐:整源复制自音乐广场插件(聚合 qijieya meting/tang/oiapi/apicx 四个音源 API),多源回退
// 网易云 → api.qijieya.cn meting;QQ → tang.api.s01s.cn;酷我 → oiapi.net;JOOX → apicx.asia
const UA =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0";

const METING_API = "https://api.qijieya.cn/meting/";
const QQ_API = "https://tang.api.s01s.cn/music_open_api.php";
const KUWO_API = "https://oiapi.net/api/Kuwo";
const JOOX_API = "https://apicx.asia/api/joox_music";
const JOOX_TOKEN = "f84ao9lMF_q7husBWRfgUw";
const JOOX_BR = 4;

const PAGE_SIZE = 10;
const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_SIZE = 100;

const searchCache = new Map();

function getCache(key) {
    const entry = searchCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expireAt) {
        searchCache.delete(key);
        return null;
    }
    return entry;
}

function setCache(key, value) {
    if (searchCache.size >= MAX_CACHE_SIZE) {
        const firstKey = searchCache.keys().next().value;
        if (firstKey !== undefined) {
            searchCache.delete(firstKey);
        }
    }
    const entry = {
        value,
        expireAt: Date.now() + SEARCH_CACHE_TTL_MS,
    };
    searchCache.set(key, entry);
    return entry;
}

async function httpGet(url, params, responseType) {
    const res = await axios.get(url, {
        params,
        responseType: responseType || "json",
        timeout: 10000,
        headers: {
            "User-Agent": UA,
            Referer: "https://charlespikachu.github.io/musicsquare/",
        },
    });
    return res.data;
}

function jooxToken() {
    const uv = env.getUserVariables() || {};
    return uv.jooxToken || JOOX_TOKEN;
}

// ===================== 各源搜索 =====================

async function searchNetease(kw, page) {
    const limit = page * PAGE_SIZE;
    const data = await httpGet(METING_API, {
        type: "search",
        id: kw,
        limit,
        server: "netease",
    });
    if (!Array.isArray(data)) {
        return { list: [], isEnd: true };
    }

    // meting 的 limit 是总量,翻页时取增量并按 id 去重
    let cacheEntry = getCache(`netease|${kw}`);
    if (!cacheEntry) {
        cacheEntry = setCache(`netease|${kw}`, { seenIds: {}, items: [] });
    }
    const cache = cacheEntry.value;

    data.forEach((it) => {
        let songId = "";
        try {
            songId = new URL(it.url).searchParams.get("id") || "";
        } catch (e) {
            songId = "";
        }
        if (!songId || cache.seenIds[songId]) return;
        cache.seenIds[songId] = true;
        cache.items.push({
            id: `ne-${songId}`,
            title: it.name || "",
            artist: it.artist || "",
            album: "",
            artwork: it.pic || undefined,
            _ms: { src: "netease", kw, songId },
        });
    });

    const start = (page - 1) * PAGE_SIZE;
    return {
        list: cache.items.slice(start, start + PAGE_SIZE),
        isEnd: data.length < limit,
    };
}

async function getQQList(kw) {
    let cacheEntry = getCache(`qq|${kw}`);
    if (!cacheEntry) {
        const data = await httpGet(QQ_API, { msg: kw, type: "json" });
        const list = Array.isArray(data)
            ? data
            : Array.isArray(data && data.data)
              ? data.data
              : null;
        if (list === null) {
            throw new Error("音乐广场: QQ 搜索返回异常");
        }
        cacheEntry = setCache(`qq|${kw}`, {
            list: list
                .filter((it) => it && it.song_mid)
                .map((it, idx) => ({
                    id: `qq-${it.song_mid}`,
                    title: it.song_title || "",
                    artist: it.singer_name || "",
                    album: "",
                    _ms: { src: "qq", kw, mid: it.song_mid, n: idx + 1 },
                })),
        });
    }
    return cacheEntry.value.list;
}

async function searchQQ(kw, page) {
    const list = await getQQList(kw);
    const start = (page - 1) * PAGE_SIZE;
    return {
        list: list.slice(start, start + PAGE_SIZE),
        isEnd: page * PAGE_SIZE >= list.length,
    };
}

async function searchKuwo(kw, page) {
    // OIAPI 详情接口按搜索序号取歌,与 musicsquare 一致用增长 limit 拉全量后切片,记录全局序号
    const limit = page * PAGE_SIZE;
    const data = await httpGet(KUWO_API, {
        msg: kw,
        page: 1,
        limit,
    });
    const items =
        data && data.data && Array.isArray(data.data.items)
            ? data.data.items
            : [];

    let cacheEntry = getCache(`kuwo|${kw}`);
    if (!cacheEntry) {
        cacheEntry = setCache(`kuwo|${kw}`, { seenRids: {}, items: [] });
    }
    const cache = cacheEntry.value;

    items.forEach((it, idx) => {
        if (!it || !it.rid) return;
        const rid = String(it.rid).replace(/^MUSIC_/, "");
        if (cache.seenRids[rid]) return;
        cache.seenRids[rid] = true;
        cache.items.push({
            id: `kw-${rid}`,
            title: it.song || "",
            artist: it.singer || "",
            album: it.album || "",
            artwork: it.picture || undefined,
            duration: parseInt(it.time, 10) || undefined,
            _ms: { src: "kuwo", kw, rid, n: idx + 1 },
        });
    });

    const start = (page - 1) * PAGE_SIZE;
    return {
        list: cache.items.slice(start, start + PAGE_SIZE),
        isEnd: items.length < limit,
    };
}

async function searchJoox(kw, page) {
    let cacheEntry = getCache(`joox|${kw}`);
    if (!cacheEntry) {
        const data = await httpGet(JOOX_API, {
            msg: kw,
            token: jooxToken(),
            br: JOOX_BR,
        });
        const songs =
            data &&
            data.code === 200 &&
            data.data &&
            Array.isArray(data.data.songs)
                ? data.data.songs
                : [];
        cacheEntry = setCache(`joox|${kw}`, {
            list: songs
                .filter((it) => it && (it.songmid || it["歌曲ID"]))
                .map((it, idx) => {
                    const songId = String(it.songmid || it["歌曲ID"]);
                    const durationParts = String(it["时长"] || "")
                        .split(":")
                        .map((p) => parseInt(p, 10) || 0);
                    const duration = durationParts.reduce(
                        (acc, p) => acc * 60 + p,
                        0
                    );
                    return {
                        id: `jx-${songId}`,
                        title: it["歌曲名称"] || "",
                        artist: it["歌手"] || "",
                        album: it["专辑"] || "",
                        duration: duration || undefined,
                        _ms: { src: "joox", kw, songId, n: idx + 1 },
                    };
                }),
        });
    }
    const list = cacheEntry.value.list;
    const start = (page - 1) * PAGE_SIZE;
    return {
        list: list.slice(start, start + PAGE_SIZE),
        isEnd: page * PAGE_SIZE >= list.length,
    };
}

// ===================== 各源取播放链接 =====================

async function getQQDetail(kw, mid) {
    const d = await httpGet(QQ_API, { msg: kw, type: "json", mid });
    if (!d || !d.song_mid) {
        throw new Error("音乐广场: QQ 详情返回异常");
    }
    return d;
}

async function getKuwoDetail(kw, n) {
    const j = await httpGet(KUWO_API, { msg: kw, n, br: 1 });
    const d = j && j.data && !Array.isArray(j.data) ? j.data : null;
    if (!d || !d.url) {
        throw new Error("音乐广场: 酷我详情返回异常");
    }
    return d;
}

async function getJooxDetail(kw, n) {
    const j = await httpGet(JOOX_API, {
        msg: kw,
        n,
        token: jooxToken(),
        br: JOOX_BR,
    });
    if (!j || j.code !== 200 || !j.data) {
        throw new Error("音乐广场: JOOX 详情返回异常");
    }
    return j.data;
}

async function mediaSourceNetease(musicItem) {
    return {
        url: `${METING_API}?server=netease&type=url&id=${encodeURIComponent(
            musicItem._ms.songId
        )}`,
    };
}

async function mediaSourceQQ(musicItem, quality) {
    const d = await getQQDetail(musicItem._ms.kw, musicItem._ms.mid);
    const candidates =
        quality === "super"
            ? ["song_play_url_sq", "song_play_url_pq", "song_play_url_hq"]
            : quality === "high"
              ? ["song_play_url_hq", "song_play_url_pq"]
              : ["song_play_url_standard", "song_play_url_fq", "song_play_url_hq"];
    for (const key of candidates) {
        if (d[key]) {
            return { url: d[key] };
        }
    }
    return null;
}

async function mediaSourceKuwo(musicItem) {
    // OIAPI 按搜索结果序号取歌;br=1 返回无损
    const cached = getCache(`kuwourl|${musicItem.id}`);
    if (cached) {
        return { url: cached.value.url };
    }
    const d = await getKuwoDetail(musicItem._ms.kw, musicItem._ms.n);
    const result = { url: d.url };
    setCache(`kuwourl|${musicItem.id}`, result);
    return result;
}

async function mediaSourceJoox(musicItem, quality) {
    if (!musicItem._ms.n) {
        // 搜索结果里没记序号时,按 songId 在缓存列表中找回
        const cacheEntry = getCache(`joox|${musicItem._ms.kw}`);
        if (cacheEntry) {
            const idx = cacheEntry.value.list.findIndex(
                (it) => it.id === musicItem.id
            );
            if (idx >= 0) {
                musicItem._ms.n = idx + 1;
            }
        }
    }
    const links =
        (await getJooxDetail(musicItem._ms.kw, musicItem._ms.n || 1))[
            "播放链接"
        ] || {};
    const candidates =
        quality === "super"
            ? ["母带无损", "Hi-Res无损", "无损FLAC", "Atmos全景声", "OGG 320", "MP3 320"]
            : quality === "high"
              ? ["MP3 320", "OGG 320", "AAC 192", "MP3 128"]
              : ["MP3 128", "OGG 192", "AAC 96", "AAC 48", "MP3 320"];
    for (const name of candidates) {
        if (links[name]) {
            return { url: links[name] };
        }
    }
    return null;
}

// ===================== 旧版条目兼容 =====================
// 兼容本插件 20261210 之前两版条目格式,存量播放列表不经重加即可续播:
// 1) 20261209 格式:顶层 kw + id=song_mid → 直接换算
// 2) 更早格式(数字 id + songmid):tang 详情接口按 mid 精确定位,msg 不参与匹配(已实测,
//    乱写或不带 msg 均按 mid 命中),直接带 songmid 取详情即可

async function resolveLegacyMs(musicItem) {
    // 20261209 格式:id 本身就是 song_mid
    if (typeof musicItem.kw === "string" && musicItem.kw) {
        return { src: "qq", kw: musicItem.kw, mid: String(musicItem.id) };
    }
    // 更早格式:id 是数字歌曲 id,songmid 才是 tang 认的 song_mid
    if (musicItem.songmid) {
        return { src: "qq", kw: musicItem.title || "", mid: musicItem.songmid };
    }
    return null;
}

// 条目 → 音源标识:新条目直接读 _ms,旧条目解析并回填(回填仅本次生效,便于同一次播放内复用)
async function resolveMs(musicItem) {
    if (musicItem._ms && musicItem._ms.src) {
        return musicItem._ms.src;
    }
    const ms = await resolveLegacyMs(musicItem);
    if (!ms) {
        throw new Error("音乐广场: 未知音源");
    }
    musicItem._ms = ms;
    return ms.src;
}

// ===================== 插件入口 =====================

module.exports = {
    platform: "QQ音乐",
    version: "20261211",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/dist/qq/index.js",
    supportedSearchType: ["music"],
    userVariables: [
        {
            key: "jooxToken",
            name: "JOOX Token",
            hint: "apicx.asia 的 joox_music 接口 token,不填则用插件内置值(失效时才需要填)",
        },
    ],

    async search(query, page, type) {
        if (type !== "music") {
            return { isEnd: true, data: [] };
        }
        const results = await Promise.allSettled([
            searchNetease(query, page),
            searchQQ(query, page),
            searchKuwo(query, page),
            searchJoox(query, page),
        ]);

        // 各源按序交错合并,失败的源跳过
        const lists = results.map((r) => {
            if (r.status !== "fulfilled") {
                console.log(
                    "[musicsquare] source failed:",
                    r.reason && r.reason.message
                );
                return { list: [], isEnd: true };
            }
            return r.value;
        });
        const data = [];
        const maxLen = Math.max(...lists.map((l) => l.list.length));
        for (let i = 0; i < maxLen; i++) {
            for (const l of lists) {
                if (l.list[i]) {
                    data.push(l.list[i]);
                }
            }
        }
        const isEnd = lists.every((l) => l.isEnd);
        return { isEnd, data };
    },

    async getMediaSource(musicItem, quality) {
        const src = await resolveMs(musicItem);
        if (src === "netease") return mediaSourceNetease(musicItem);
        if (src === "qq") return mediaSourceQQ(musicItem, quality);
        if (src === "kuwo") return mediaSourceKuwo(musicItem);
        if (src === "joox") return mediaSourceJoox(musicItem, quality);
        throw new Error("音乐广场: 未知音源");
    },

    async getLyric(musicItem) {
        const src = await resolveMs(musicItem);
        if (src === "netease") {
            const lrc = await httpGet(
                `${METING_API}?server=netease&type=lrc&id=${encodeURIComponent(
                    musicItem._ms.songId
                )}`,
                null,
                "text"
            );
            if (lrc && typeof lrc === "string" && lrc.trim()) {
                return { rawLrc: lrc };
            }
            throw new Error("音乐广场: 无歌词");
        }
        if (src === "qq") {
            const d = await getQQDetail(musicItem._ms.kw, musicItem._ms.mid);
            if (d.song_lyric) {
                return { rawLrc: d.song_lyric };
            }
            throw new Error("音乐广场: 无歌词");
        }
        if (src === "joox") {
            const d = await getJooxDetail(musicItem._ms.kw, musicItem._ms.n || 1);
            const lrc = d["歌词内容"];
            if (lrc) {
                return { rawLrc: lrc };
            }
            throw new Error("音乐广场: 无歌词");
        }
        throw new Error("音乐广场: 该源不支持歌词");
    },
};
