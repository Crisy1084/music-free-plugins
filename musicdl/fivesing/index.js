const axios = require("axios");
const he = require("he");

/**
 * 5sing 音乐插件（原创/翻唱音乐社区，酷狗旗下）
 * 逻辑移植自 musicdl 的 FiveSingMusicClient (https://github.com/CharlesPikachu/musicdl)
 * - 搜索：search.5sing.kugou.com/home/json（仅支持 http）
 * - 取流：mobileapi.5sing.kugou.com/song/getSongUrl（sq/hq/lq 三档直链）
 * - 歌词/专辑/封面：mobileapi.5sing.kugou.com/song/newget
 */

const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36";
const headers = {
    "User-Agent": UA,
    Referer: "https://5sing.kugou.com/",
};

/** MusicItem 音质 -> 5sing url 字段（优先级从低到高） */
const qualityFieldMap = {
    low: "lqurl",
    standard: "hqurl",
    high: "squrl",
    super: "squrl",
};

/** 工具函数 */

function cleanTitle(text) {
    return he.decode(String(text || "").replace(/<[^>]+>/g, "")).trim();
}

/** 从 LRC 文本提取时长（最后一个时间戳），与 musicdl extractdurationsecondsfromlrc 等价 */
function durationFromLrc(lrc) {
    let last = 0;
    const re = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
    let m;
    while ((m = re.exec(String(lrc || ""))) !== null) {
        const t = Number(m[1]) * 60 + Number(m[2]) + (m[3] ? Number(m[3]) / (m[3].length > 2 ? 1000 : 100) : 0);
        if (t > last) {
            last = t;
        }
    }
    return Math.round(last) || undefined;
}

function mapSearchItem(item) {
    if (!item || !item.songId) return null;
    return {
        id: String(item.songId),
        title: cleanTitle(item.songName) || "未知标题",
        artist: he.decode(String(item.singer || "")) || "未知歌手",
        artwork: undefined,
        duration: undefined,
        // 扩展字段：歌曲类型（yc 原创 / fc 翻唱 / bz 伴奏）
        songtype: item.typeEname || undefined,
    };
}

/** 补全歌曲详情（专辑名、头像、歌词、时长），失败返回 null */
async function fetchSongInfo(songId, songtype) {
    try {
        const res = await axios.get("http://mobileapi.5sing.kugou.com/song/newget", {
            params: {
                songid: songId,
                songtype: songtype,
                songfields: "",
                userfields: "",
            },
            headers,
            timeout: 8000,
        });
        const data = res.data && res.data.data;
        if (!data) return null;
        return data;
    } catch (e) {
        return null;
    }
}

async function fetchPlayUrls(songId, songtype) {
    const res = await axios.get("http://mobileapi.5sing.kugou.com/song/getSongUrl", {
        params: {
            songid: songId,
            songtype: songtype,
        },
        headers,
        timeout: 8000,
    });
    return (res.data && res.data.data) || {};
}

module.exports = {
    platform: "5sing",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/fivesing/index.js",
    supportedSearchType: ["music"],

    async search(query, page, type) {
        if (type !== "music") {
            return {
                isEnd: true,
                data: [],
            };
        }
        const res = await axios.get("http://search.5sing.kugou.com/home/json", {
            params: {
                keyword: query,
                sort: 1,
                page: page,
                filter: 0,
                type: 0,
            },
            headers,
            timeout: 8000,
        });
        const list = res.data && res.data.list;
        const pageInfo = res.data && res.data.pageInfo;
        const data = (list || []).map(mapSearchItem).filter((x) => x);
        const totalPages = (pageInfo && pageInfo.totalPages) || 0;
        return {
            isEnd: !data.length || page >= totalPages,
            data,
        };
    },

    async getMediaSource(musicItem, quality) {
        const data = await fetchPlayUrls(musicItem.id, musicItem.songtype || "yc");
        const field = qualityFieldMap[quality] || "hqurl";
        const url = data[field] || data[`${field}_backup`];
        if (!url || !String(url).startsWith("http")) {
            // 音质不存在时按协议返回 null，应用会改试其他音质
            const anyUrl = data.squrl || data.hqurl || data.lqurl;
            if (!anyUrl) {
                throw new Error("获取播放链接失败");
            }
            return { url: String(anyUrl) };
        }
        return {
            url: String(url),
            maxAge: 600,
        };
    },

    async getMusicInfo(musicItem) {
        const data = await fetchSongInfo(musicItem.id, musicItem.songtype || "yc");
        if (!data) {
            return {};
        }
        return {
            album: data.albumName || undefined,
            artwork: data.user && data.user.I ? String(data.user.I) : undefined,
            duration: durationFromLrc(data.dynamicWords),
        };
    },

    async getLyric(musicItem) {
        const data = await fetchSongInfo(musicItem.id, musicItem.songtype || "yc");
        const lrc = data && data.dynamicWords;
        if (!lrc || !String(lrc).trim()) {
            return null;
        }
        return {
            rawLrc: String(lrc),
        };
    },

    async importMusicItem(urlLike) {
        const text = String(urlLike);
        const m =
            text.match(/5sing\.kugou\.com\/(yc|fc|bz)\/(\d+)/) ||
            text.match(/5sing\.kugou\.com\/.*?id=(\d+)/) ||
            text.match(/^(\d{4,10})$/);
        if (!m) {
            throw new Error("无法识别歌曲链接");
        }
        const songId = m[2] || m[1];
        const songtype = m[2] ? m[1] : "yc";
        const item = {
            id: String(songId),
            title: "未知标题",
            artist: "未知歌手",
            songtype: songtype,
        };
        const info = await fetchSongInfo(songId, songtype);
        if (info) {
            item.title = he.decode(String(info.SN || item.title)).trim();
            if (info.user && info.user.NN) {
                item.artist = String(info.user.NN);
            }
            item.album = info.albumName || undefined;
            item.artwork = info.user && info.user.I ? String(info.user.I) : undefined;
            item.duration = durationFromLrc(info.dynamicWords);
        }
        return item;
    },
};
