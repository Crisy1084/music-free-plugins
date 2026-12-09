"use strict";
const axios = require("axios");

// QQ 音乐源:基于 tang 音乐开放接口(搜索按关键词返回列表,详情按 msg+song_mid 定位)
// 移植自 dist/musicsquare 的 QQ 分支,原 y.qq.com 官方接口方案已失效
const UA =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0";

const QQ_API = "https://tang.api.s01s.cn/music_open_api.php";
const PAGE_SIZE = 20;
const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const DETAIL_CACHE_TTL_MS = 4 * 60 * 1000;
const MAX_CACHE_SIZE = 100;

const searchCache = new Map();
const detailCache = new Map();

function getCache(cache, key) {
    const entry = cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expireAt) {
        cache.delete(key);
        return null;
    }
    return entry;
}

function setCache(cache, key, value, ttlMs) {
    if (cache.size >= MAX_CACHE_SIZE) {
        const firstKey = cache.keys().next().value;
        if (firstKey !== undefined) {
            cache.delete(firstKey);
        }
    }
    const entry = {
        value,
        expireAt: Date.now() + ttlMs,
    };
    cache.set(key, entry);
    return entry;
}

async function httpGet(params) {
    const res = await axios.get(QQ_API, {
        params,
        timeout: 10000,
        headers: {
            "User-Agent": UA,
            Referer: "https://charlespikachu.github.io/musicsquare/",
        },
    });
    return res.data;
}

async function getSearchList(kw) {
    const cached = getCache(searchCache, kw);
    if (cached) {
        return cached.value;
    }
    const data = await httpGet({ msg: kw, type: "json" });
    const list = Array.isArray(data)
        ? data
        : Array.isArray(data && data.data)
          ? data.data
          : null;
    if (list === null) {
        // 接口偶发返回异常结构,抛错让应用提示搜索失败,而不是显示空的"无结果"
        throw new Error("QQ音乐: 搜索返回异常");
    }
    const items = list
        .filter((it) => it && it.song_mid)
        .map((it) => ({
            id: String(it.song_mid),
            title: it.song_title || "",
            artist: it.singer_name || "",
            album: "",
            kw,
        }));
    setCache(searchCache, kw, items, SEARCH_CACHE_TTL_MS);
    return items;
}

async function getDetail(kw, mid) {
    const cacheKey = `${kw}|${mid}`;
    const cached = getCache(detailCache, cacheKey);
    if (cached) {
        return cached.value;
    }
    const d = await httpGet({ msg: kw, type: "json", mid });
    if (!d || !d.song_mid) {
        throw new Error("QQ音乐: 详情返回异常");
    }
    setCache(detailCache, cacheKey, d, DETAIL_CACHE_TTL_MS);
    return d;
}

function pickPlayUrl(d, quality) {
    const candidates =
        quality === "super"
            ? ["song_play_url_sq", "song_play_url_pq", "song_play_url_hq"]
            : quality === "high"
              ? ["song_play_url_hq", "song_play_url_pq"]
              : ["song_play_url_standard", "song_play_url_fq", "song_play_url_hq"];
    for (const key of candidates) {
        if (d[key]) {
            return d[key];
        }
    }
    return null;
}

module.exports = {
    platform: "QQ音乐",
    author: "小趴菜",
    version: "20261209",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/dist/qq/index.js",
    supportedSearchType: ["music"],

    async search(query, page, type) {
        if (type !== "music") {
            return { isEnd: true, data: [] };
        }
        const list = await getSearchList(query);
        const start = (page - 1) * PAGE_SIZE;
        return {
            isEnd: page * PAGE_SIZE >= list.length,
            data: list.slice(start, start + PAGE_SIZE),
        };
    },

    async getMediaSource(musicItem, quality) {
        const d = await getDetail(musicItem.kw, musicItem.id);
        const url = pickPlayUrl(d, quality);
        if (!url) {
            return null;
        }
        return { url };
    },

    async getMusicInfo(musicItem) {
        const d = await getDetail(musicItem.kw, musicItem.id);
        const info = {};
        if (d.album_pic) {
            info.artwork = d.album_pic;
        }
        if (d.album_name || d.album_title) {
            info.album = d.album_name || d.album_title;
        }
        if (d.song_play_time) {
            info.duration = parseInt(d.song_play_time, 10) || undefined;
        }
        return info;
    },

    async getLyric(musicItem) {
        const d = await getDetail(musicItem.kw, musicItem.id);
        if (d.song_lyric) {
            return { rawLrc: d.song_lyric };
        }
        throw new Error("QQ音乐: 无歌词");
    },
};
