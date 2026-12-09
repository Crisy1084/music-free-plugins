const axios = require("axios");
const CryptoJS = require("crypto-js");

/**
 * 咪咕音乐插件
 * 逻辑移植自 musicdl 的 MiguMusicClient (https://github.com/CharlesPikachu/musicdl)
 * - 搜索：c.musicapp.migu.cn/v1.0/content/search_all.do
 * - 取流：c.musicapp.migu.cn/strategy/listen-url/h5/v2.4（响应体按 signature=1 魔数异或解密）
 * - 歌词：搜索结果自带 lyricUrl，缺失时走 MIGUM3.0/strategy/pc/listen/v1.0 补取
 */

const CHROME_UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36";
const API_HEADERS = {
    "User-Agent": CHROME_UA,
    Accept: "application/json, text/plain, */*",
    Origin: "https://h5.nf.migu.cn",
    Referer: "https://h5.nf.migu.cn/",
    ua: "Android_migu",
    version: "6.8.8",
    channel: "014021I",
    subchannel: "014021I",
};
/** listen-url 响应解密密钥（musicdl MiguMusicClient.MIGU_KEY） */
const MIGU_KEY = "Jk8qzuePiJ1qE3mDYhLQ3T73DtDoAhLP";
const KEY_BYTES = new Uint8Array(Array.from(MIGU_KEY).map((c) => c.charCodeAt(0)));
const PAGE_SIZE = 20;

/** 工具函数 */

/** 解密 listen-url 响应：头 3 字节为 ab cd 01（或响应头 signature=1）时，从第 4 字节取种子做 (byte + seed - key[i%32]) & 0xFF */
function decryptResp(ab, headers) {
    const u8 = new Uint8Array(ab);
    const sig = headers && (headers.signature || headers.Signature);
    const encrypted = sig === "1" || (u8[0] === 0xab && u8[1] === 0xcd && u8[2] === 0x01);
    let plain = u8;
    if (encrypted) {
        const seed = u8[3];
        plain = new Uint8Array(u8.length - 4);
        for (let i = 0; i < plain.length; i++) {
            plain[i] = (u8[4 + i] + seed - KEY_BYTES[i % KEY_BYTES.length]) & 0xff;
        }
    }
    return JSON.parse(CryptoJS.enc.Utf8.stringify(CryptoJS.lib.WordArray.create(plain)));
}

function bytesToText(ab) {
    return CryptoJS.enc.Utf8.stringify(CryptoJS.lib.WordArray.create(new Uint8Array(ab)));
}

function fixImgUrl(img) {
    if (!img) return undefined;
    return img.startsWith("http") ? img : `https://d.musicapp.migu.cn${img}`;
}

function pickArtwork(item) {
    const imgItems = item.imgItems || [];
    const fromItems = imgItems.length ? imgItems[imgItems.length - 1].img : undefined;
    return fixImgUrl(fromItems || item.img3 || item.img2 || item.img1);
}

/** 搜索 */

async function searchMusic(query, page) {
    const searchSwitch = JSON.stringify({
        song: 1,
        album: 0,
        singer: 0,
        tagSong: 1,
        mvSong: 0,
        bestShow: 1,
    });
    const url =
        "https://c.musicapp.migu.cn/v1.0/content/search_all.do?" +
        `text=${encodeURIComponent(query)}&pageNo=${page}&pageSize=${PAGE_SIZE}` +
        `&isCopyright=1&sort=1&searchSwitch=${encodeURIComponent(searchSwitch)}`;
    const res = await axios.get(url, { headers: API_HEADERS, timeout: 8000 });
    const songResultData = (res.data && res.data.songResultData) || {};
    const result = songResultData.result || [];
    const total = Number(songResultData.totalCount || 0);
    const data = result.map((item) => ({
        id: String(item.contentId),
        title: item.name || item.songName || "未知歌曲",
        artist:
            (item.singers || [])
                .map((s) => s.name)
                .filter(Boolean)
                .join(",") || "未知歌手",
        album: (item.albums || [])[0] ? item.albums[0].name : undefined,
        artwork: pickArtwork(item),
        /** 供 getMediaSource / getLyric 使用 */
        copyrightId: item.copyrightId,
        lyricUrl: item.lyricUrl || undefined,
    }));
    const isEnd = total > 0 ? page * PAGE_SIZE >= total : data.length < PAGE_SIZE;
    return { isEnd, data };
}

/** 取流 */

/** 音质档位 -> 咪咕 toneFlag（匿名实际下发 PQ，VIP 歌曲为 60s 试听） */
function toneFlagOf(quality) {
    if (quality === "super") return "SQ";
    if (quality === "high") return "HQ";
    return "PQ";
}

async function getMediaSource(musicItem, quality) {
    const toneFlag = toneFlagOf(quality);
    const contentId = musicItem.id;
    const copyrightId = musicItem.copyrightId;
    if (!contentId || !copyrightId) {
        throw new Error("缺少咪咕歌曲参数");
    }
    try {
        const params =
            `contentId=${contentId}&copyrightId=${copyrightId}&resourceType=2&netType=01` +
            `&toneFlag=${toneFlag}&scene=&lowerQualityContentId=${contentId}`;
        const res = await axios.get(`https://c.musicapp.migu.cn/strategy/listen-url/h5/v2.4?${params}`, {
            headers: {
                ...API_HEADERS,
                "Content-Type": "application/json;charset=UTF-8",
                birth: "h5page",
                signature: "1",
            },
            responseType: "arraybuffer",
            timeout: 8000,
        });
        const downloadResult = decryptResp(res.data, res.headers);
        const url = (downloadResult.data && downloadResult.data.url) || "";
        if (url.startsWith("http")) {
            /** musicdl 同款升码：128k 路径替换为 320k（实测 CDN 支持） */
            return {
                url: url.split("MP3_128_16_Stero").join("MP3_320_16_Stero"),
                headers: { "User-Agent": CHROME_UA },
            };
        }
    } catch (e) {
        /** 走下方兜底直链 */
    }
    /** musicdl 兜底直链：listen-url 无可用地址时拼接 listenSong.do */
    const fallbackUrl =
        "https://app.pd.nf.migu.cn/MIGUM3.0/v1.0/content/sub/listenSong.do" +
        `?channel=mx&copyrightId=${copyrightId}&contentId=${contentId}` +
        `&toneFlag=${toneFlag}&resourceType=2&userId=15548614588710179085069&netType=00`;
    return { url: fallbackUrl, headers: { "User-Agent": CHROME_UA } };
}

/** 歌词 */

async function getLyric(musicItem) {
    let lyricUrl = musicItem.lyricUrl;
    if (!lyricUrl) {
        const copyrightId = musicItem.copyrightId;
        if (!copyrightId) return { rawLrc: "" };
        const res = await axios.get(
            "https://app.c.nf.migu.cn/MIGUM3.0/strategy/pc/listen/v1.0" +
                `?scene=&netType=01&resourceType=2&copyrightId=${copyrightId}&contentId=${musicItem.id}&toneFlag=PQ`,
            { headers: API_HEADERS, timeout: 8000 }
        );
        lyricUrl = (res.data && res.data.data && res.data.data.lrcUrl) || "";
    }
    if (!lyricUrl || !lyricUrl.startsWith("http")) return { rawLrc: "" };
    const res = await axios.get(lyricUrl, {
        headers: { "User-Agent": CHROME_UA, Referer: "https://y.migu.cn/" },
        responseType: "arraybuffer",
        timeout: 8000,
    });
    const text = bytesToText(res.data).replace(/\r\n/g, "\n").trim();
    return { rawLrc: text };
}

/** 播放信息补全（时长来自 listen-url 响应的 data.song.duration） */

async function getMusicInfo(musicItem) {
    const params =
        `contentId=${musicItem.id}&copyrightId=${musicItem.copyrightId}&resourceType=2&netType=01` +
        `&toneFlag=PQ&scene=&lowerQualityContentId=${musicItem.id}`;
    const res = await axios.get(`https://c.musicapp.migu.cn/strategy/listen-url/h5/v2.4?${params}`, {
        headers: {
            ...API_HEADERS,
            "Content-Type": "application/json;charset=UTF-8",
            birth: "h5page",
            signature: "1",
        },
        responseType: "arraybuffer",
        timeout: 8000,
    });
    const downloadResult = decryptResp(res.data, res.headers);
    const song = (downloadResult.data && downloadResult.data.song) || {};
    return { duration: Number(song.duration) || undefined };
}

module.exports = {
    platform: "咪咕音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl:
        "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/migu/index.js",
    supportedSearchType: ["music"],
    search(query, page, type) {
        if (type === "music") {
            return searchMusic(query, page);
        }
        return { isEnd: true, data: [] };
    },
    getMediaSource,
    getLyric,
    getMusicInfo,
};
