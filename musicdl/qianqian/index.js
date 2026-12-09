const axios = require("axios");
const CryptoJS = require("crypto-js");

/**
 * 千千音乐插件（千千 / 太合音乐 taihe）
 * 逻辑移植自 musicdl 的 QianqianMusicClient (https://github.com/CharlesPikachu/musicdl)
 * - 搜索 / 取流：music.91q.com v1 接口，参数需 timestamp + sign（MD5 私钥签名）
 * - 歌词：搜索结果自带 lyric 直链（UTF-8 纯文本/LRC）
 */

const APP_ID = "16073360";
const SIGN_SECRET = "0b50b02fd0d73a9c4c8c3a781c30845f";
const PAGE_SIZE = 20;
const HEADERS = {
    "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
    Referer: "https://music.91q.com/player",
    from: "web",
    accept: "*/*",
};

/** 工具函数 */

/** musicdl _addsignandtstoparams：参数按 key 排序拼 k=v&...，再拼接密钥后取 MD5 */
function signParams(params) {
    const merged = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
    const keys = Object.keys(merged).sort();
    const str = keys.map((k) => `${k}=${merged[k]}`).join("&");
    merged.sign = CryptoJS.MD5(str + SIGN_SECRET).toString();
    return merged;
}

function buildUrl(path, params) {
    const signed = signParams(params);
    const query = Object.keys(signed)
        .map((k) => `${k}=${encodeURIComponent(signed[k])}`)
        .join("&");
    return `https://music.91q.com${path}?${query}`;
}

function formatMusicItem(r) {
    return {
        id: String(r.TSID),
        title: r.title || "未知歌曲",
        artist:
            (r.artist || [])
                .map((a) => a.name)
                .filter(Boolean)
                .join(",") || "未知歌手",
        album: r.albumTitle || undefined,
        artwork: r.pic || undefined,
        duration: Number(r.duration) || 0,
        /** 供 getLyric / getMediaSource 使用 */
        lyricUrl: r.lyric || undefined,
        isVip: r.isVip,
    };
}

/** 搜索 */

async function searchMusic(query, page) {
    const res = await axios.get(
        buildUrl("/v1/search", {
            word: query,
            type: "1",
            pageNo: String(page),
            pageSize: String(PAGE_SIZE),
            appid: APP_ID,
        }),
        { headers: HEADERS, timeout: 8000 }
    );
    const data = (res.data && res.data.data) || {};
    const tracks = data.typeTrack || [];
    const data_ = tracks.map(formatMusicItem);
    const haveMore = data.haveMore === true || data.haveMore === 1;
    const isEnd = tracks.length === 0 ? true : !haveMore;
    return { isEnd, data: data_ };
}

/** 取流 */

/** MusicFree 音质档位 -> 千千 rate；取不到时按 musicdl 顺序降档 */
const RATE_ORDER = ["3000", "320", "128", "64"];

function rateOf(quality) {
    if (quality === "low") {
        return "128";
    }
    if (quality === "super" || quality === "high") {
        return "3000";
    }
    return "320";
}

async function fetchTrackUrl(tsid, rate) {
    const res = await axios.get(
        buildUrl("/v1/song/tracklink", { TSID: tsid, appid: APP_ID, rate }),
        { headers: HEADERS, timeout: 8000 }
    );
    const data = (res.data && res.data.data) || {};
    const path = data.path || (data.trail_audio_info && data.trail_audio_info.path) || "";
    return path.startsWith("http") ? path : null;
}

async function getMediaSource(musicItem, quality) {
    const tsid = musicItem.id;
    if (!tsid) {
        throw new Error("缺少千千歌曲 TSID");
    }
    const startIdx = Math.max(RATE_ORDER.indexOf(rateOf(quality)), 0);
    for (let i = startIdx; i < RATE_ORDER.length; i++) {
        try {
            const url = await fetchTrackUrl(tsid, RATE_ORDER[i]);
            if (url) {
                return { url, headers: { "User-Agent": HEADERS["User-Agent"] } };
            }
        } catch (e) {
            /** 继续尝试更低音质 */
        }
    }
    /** 全部档位均无可用链接（多为 VIP 歌曲），返回 null 交给应用回退 */
    return null;
}

/** 歌词 */

async function getLyric(musicItem) {
    let lyricUrl = musicItem.lyricUrl;
    if (!lyricUrl) {
        return { rawLrc: "" };
    }
    const res = await axios.get(lyricUrl, {
        headers: { "User-Agent": HEADERS["User-Agent"] },
        responseType: "arraybuffer",
        timeout: 8000,
    });
    const text = CryptoJS.enc.Utf8.stringify(
        CryptoJS.lib.WordArray.create(new Uint8Array(res.data))
    ).replace(/\r\n/g, "\n").trim();
    return { rawLrc: text };
}

module.exports = {
    platform: "千千音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl:
        "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/qianqian/index.js",
    supportedSearchType: ["music"],
    search(query, page, type) {
        if (type === "music") {
            return searchMusic(query, page);
        }
        return { isEnd: true, data: [] };
    },
    getMediaSource,
    getLyric,
};
