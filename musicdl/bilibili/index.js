const axios = require("axios");

/**
 * B站音频插件（解析 bilibili 视频中的音频流）
 * 逻辑移植自 musicdl 的 BilibiliMusicClient (https://github.com/CharlesPikachu/musicdl)
 * - 搜索：官方 web-interface/search/type（video 类型，仅需 buvid3 游客 cookie）
 * - 取流：view 取 cid -> player/playurl (fnval=16) 取 dash 音频流（优先 flac/杜比，其次普通音轨）
 * - 播放音频必须携带 Referer: https://www.bilibili.com/
 */

const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36 Edg/121.0.0.0";
const headers = {
    "User-Agent": UA,
    Referer: "https://www.bilibili.com/",
    Cookie: "buvid3=2E109C72-251F-3827-FA8E-921FA0D7EC5291319infoc; b_nut=1676213591",
};
const playHeaders = {
    Referer: "https://www.bilibili.com/",
    "User-Agent": UA,
};

/** 工具函数 */

function stripEm(text) {
    return String(text || "")
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

/** "419:2" / "1:02:03" -> 秒 */
function parseDuration(text) {
    const parts = String(text || "").split(":");
    if (!parts.length || parts.some((p) => p === "" || isNaN(Number(p)))) {
        return undefined;
    }
    let secs = 0;
    for (const p of parts) {
        secs = secs * 60 + Number(p);
    }
    return Math.round(secs) || undefined;
}

function fixPic(pic) {
    if (!pic) return undefined;
    let url = String(pic);
    if (!url.startsWith("http")) {
        url = `https:${url}`;
    }
    return url.replace(/^http:/, "https:");
}

function mapVideoToMusicItem(v) {
    if (!v || !v.bvid) return null;
    return {
        id: String(v.bvid),
        title: stripEm(v.title) || "未知标题",
        artist: stripEm(v.author) || "未知UP主",
        artwork: fixPic(v.pic),
        duration: parseDuration(v.duration),
    };
}

function assertOk(res) {
    const body = res.data;
    if (!body || body.code !== 0) {
        throw new Error(`B站接口错误: ${(body && body.message) || res.status}`);
    }
    return body.data || {};
}

/** 取视频详情（含分 p 列表） */
async function fetchView(bvid) {
    const res = await axios.get("https://api.bilibili.com/x/web-interface/view", {
        params: { bvid: bvid },
        headers,
        timeout: 8000,
    });
    return assertOk(res);
}

/** 从用户输入提取 bvid（支持 BV 号 / av 号 / 链接 / 纯数字 aid） */
async function resolveBvid(urlLike) {
    const text = String(urlLike);
    const bvMatch = text.match(/BV[0-9A-Za-z]{8,12}/);
    if (bvMatch) {
        return bvMatch[0];
    }
    const avMatch = text.match(/av(\d+)/i) || text.match(/^(\d{6,16})$/);
    if (!avMatch) {
        throw new Error("无法识别视频链接");
    }
    const res = await axios.get("https://api.bilibili.com/x/web-interface/archive/stat", {
        params: { aid: avMatch[1] },
        headers,
        timeout: 8000,
    });
    const data = assertOk(res);
    if (!data.bvid) {
        throw new Error("无法获取视频 bvid");
    }
    return data.bvid;
}

/** 取某分 p 的 dash 音频流列表（含 flac / 杜比优先通道） */
async function fetchAudioTracks(bvid, cid) {
    const res = await axios.get("https://api.bilibili.com/x/player/playurl", {
        params: {
            fnval: 16,
            bvid: bvid,
            cid: cid,
        },
        headers,
        timeout: 8000,
    });
    const data = assertOk(res);
    const dash = data.dash;
    if (!dash) {
        throw new Error("该视频没有可用的音频流(dash)");
    }
    const pick = (list) =>
        (list || [])
            .filter((a) => a && (a.baseUrl || a.base_url))
            .sort(
                (x, y) =>
                    (y.bandwidth || 0) - (x.bandwidth || 0) || (y.filesize || 0) - (x.filesize || 0)
            )
            .map((a) => a.baseUrl || a.base_url);
    return {
        flac: pick(dash.flac && dash.flac.audio),
        dolby: pick(dash.dolby && dash.dolby.audio),
        regular: pick(dash.audio),
    };
}

/** 按 MusicItem 音质选流 */
function pickUrl(tracks, quality) {
    const regular = tracks.regular || [];
    const candidates =
        quality === "super"
            ? [...tracks.flac, ...tracks.dolby, ...regular]
            : quality === "high"
              ? [...regular]
              : quality === "standard"
                ? [...regular]
                : [...regular];
    if (!candidates.length) {
        return null;
    }
    let index = 0;
    if (quality === "standard") {
        index = Math.floor((regular.length - 1) / 2);
    } else if (quality === "low") {
        index = regular.length - 1;
    }
    return candidates[Math.max(0, Math.min(index, candidates.length - 1))];
}

module.exports = {
    platform: "B站音频",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/bilibili/index.js",
    supportedSearchType: ["music"],

    async search(query, page, type) {
        if (type !== "music") {
            return {
                isEnd: true,
                data: [],
            };
        }
        const res = await axios.get("https://api.bilibili.com/x/web-interface/search/type", {
            params: {
                search_type: "video",
                keyword: query,
                page: page,
                page_size: 20,
                platform: "pc",
                highlight: 1,
            },
            headers,
            timeout: 8000,
        });
        const data = assertOk(res);
        const results = data.result || [];
        const musicList = results.map(mapVideoToMusicItem).filter((x) => x);
        return {
            isEnd: !musicList.length || page >= (data.numPages || page),
            data: musicList,
        };
    },

    async getMediaSource(musicItem, quality) {
        const bvid = musicItem.bvid || musicItem.id;
        let cid = musicItem.cid;
        if (!cid) {
            const view = await fetchView(bvid);
            const pages = view.pages || [];
            if (!pages.length || !pages[0].cid) {
                throw new Error("未找到可播放的分 p");
            }
            cid = pages[0].cid;
        }
        const tracks = await fetchAudioTracks(bvid, cid);
        const url = pickUrl(tracks, quality);
        if (!url) {
            throw new Error("获取播放链接失败");
        }
        return {
            url: String(url),
            headers: playHeaders,
            maxAge: 600,
        };
    },

    async getMusicInfo(musicItem) {
        const bvid = musicItem.bvid || musicItem.id;
        const view = await fetchView(bvid);
        const pages = view.pages || [];
        const current = pages.find((p) => musicItem.cid && p.cid === musicItem.cid) || pages[0] || {};
        return {
            duration: current.duration || view.duration || undefined,
            artwork: fixPic(view.pic),
        };
    },

    async importMusicItem(urlLike) {
        const bvid = await resolveBvid(urlLike);
        const view = await fetchView(bvid);
        const pages = view.pages || [];
        if (!pages.length) {
            throw new Error("视频无分 p");
        }
        return {
            id: String(view.bvid),
            title: stripEm(view.title),
            artist: stripEm(view.owner && view.owner.name),
            artwork: fixPic(view.pic),
            duration: pages[0].duration,
            cid: pages[0].cid,
        };
    },

    async importPlaylist(urlLike) {
        const bvid = await resolveBvid(urlLike);
        const view = await fetchView(bvid);
        const pages = view.pages || [];
        if (!pages.length) {
            throw new Error("视频无分 p");
        }
        const rootTitle = stripEm(view.title);
        return pages
            .filter((p) => p && p.cid)
            .map((p) => {
                const partTitle = stripEm(p.part);
                return {
                    id: `${view.bvid}_${p.cid}`,
                    title: pages.length > 1 ? `${rootTitle} - ${partTitle || p.cid}` : rootTitle,
                    artist: stripEm(view.owner && view.owner.name),
                    artwork: fixPic(view.pic),
                    duration: p.duration || undefined,
                    bvid: String(view.bvid),
                    cid: p.cid,
                };
            });
    },
};
