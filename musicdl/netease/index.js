const axios = require("axios");
const CryptoJS = require("crypto-js");

/**
 * 网易云音乐插件
 * 逻辑移植自 musicdl 的 NeteaseMusicClient (https://github.com/CharlesPikachu/musicdl)
 * - 搜索：官方 cloudsearch/pc 接口
 * - 取流：官方 eapi/song/enhance/player/url/v1（AES-128-ECB + MD5，无 RSA），
 *   失败时回退 musicdl 内置的第三方解析通道（haitang api）
 * - 歌词 / 排行榜 / 专辑：官方接口
 */

const pageSize = 30;
const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36";
const MUSIC_U =
    "1eb9ce22024bb666e99b6743b2222f29ef64a9e88fda0fd5754714b900a5d70d993166e004087dd3b95085f6a85b059f5e9aba41e3f2646e3cebdbec0317df58c119e5";
const headers = {
    "User-Agent": UA,
    Referer: "https://music.163.com/",
    Cookie: `os=pc; appver=; osver=; deviceId=pyncm!; MUSIC_U=${MUSIC_U}`,
};

/** MusicItem 音质 -> 网易云 eapi level */
const qualityLevelMap = {
    low: "standard",
    standard: "higher",
    high: "exhigh",
    super: "lossless",
};

/** 工具函数 */

function getArtists(song) {
    const ar = (song && song.ar) || [];
    const names = ar.map((a) => a && a.name).filter((n) => n);
    return names.length ? names.join("/") : "未知歌手";
}

function mapSong(song) {
    if (!song || !song.id) return null;
    const al = song.al || {};
    return {
        id: String(song.id),
        title: song.name || "未知标题",
        artist: getArtists(song),
        album: al.name || undefined,
        artwork: al.picUrl ? String(al.picUrl).replace(/^http:/, "https:") : undefined,
        duration: song.dt ? Math.round(song.dt / 1000) : undefined,
    };
}

function stripEm(text) {
    return String(text || "")
        .replace(/<[^>]+>/g, "")
        .trim();
}

/**
 * eapi 参数加密（与 musicdl EapiCryptoUtils.encryptparams 一致）
 * digest = md5("nobody{urlPath}use{payload}md5forencrypt")
 * params = "{urlPath}-36cd479b6b5-{payload}-36cd479b6b5-{digest}"
 * 再用 key "e82ckenh8dichen8" 做 AES-128-ECB(PKCS7)，输出小写 hex
 */
function eapiEncrypt(urlPath, payloadStr) {
    const digest = CryptoJS.MD5(`nobody${urlPath}use${payloadStr}md5forencrypt`).toString(
        CryptoJS.enc.Hex
    );
    const params = `${urlPath}-36cd479b6b5-${payloadStr}-36cd479b6b5-${digest}`;
    const encrypted = CryptoJS.AES.encrypt(params, CryptoJS.enc.Utf8.parse("e82ckenh8dichen8"), {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.Pkcs7,
    });
    return encrypted.ciphertext.toString(CryptoJS.enc.Hex);
}

/** 官方 eapi 取播放链接 */
async function getOfficialUrl(songId, level) {
    const apiPath = "/api/song/enhance/player/url/v1";
    const payload = JSON.stringify({
        ids: [songId],
        level: level,
        encodeType: "flac",
        header: JSON.stringify({
            os: "pc",
            appver: "",
            osver: "",
            deviceId: "pyncm!",
            requestId: String(20000000 + Math.floor(Math.random() * 9999999)),
        }),
    });
    const params = eapiEncrypt(apiPath, payload);
    const res = await axios.post(
        "https://interface3.music.163.com/eapi/song/enhance/player/url/v1",
        `params=${encodeURIComponent(params)}`,
        {
            headers,
            timeout: 8000,
        }
    );
    const item = res.data && res.data.data && res.data.data[0];
    if (!item || !item.url || !String(item.url).startsWith("http")) return null;
    return {
        url: String(item.url).replace(/^http:/, "https:"),
        actualLevel: item.level || level,
    };
}

/** 第三方解析回退（musicdl _parsewithhaitangwapi 通道） */
async function getFallbackUrl(songId, level) {
    const res = await axios.get("https://musicapi.haitangw.net/music/wy.php", {
        params: { id: songId, level: level, type: "json" },
        headers: { "User-Agent": UA },
        timeout: 10000,
    });
    const data = res.data && res.data.data;
    const url = data && data.url;
    if (!url || !String(url).startsWith("http")) return null;
    return { url: String(url).replace(/^http:\/\/music\.163\.com/, "https://music.163.com") };
}

async function getPlayUrl(songId, quality) {
    const level = qualityLevelMap[quality] || "exhigh";
    let result = null;
    try {
        result = await getOfficialUrl(songId, level);
    } catch (e) {
        result = null;
    }
    if (!result) {
        // 官方无权限（如 VIP 付费墙）时走第三方解析，最多到 320k
        try {
            result = await getFallbackUrl(songId, "exhigh");
        } catch (e) {
            result = null;
        }
    }
    return result;
}

module.exports = {
    platform: "网易云音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/netease/index.js",
    supportedSearchType: ["music"],

    async search(query, page, type) {
        if (type !== "music") {
            return {
                isEnd: true,
                data: [],
            };
        }
        const offset = (page - 1) * pageSize;
        const res = await axios.post(
            "https://music.163.com/api/cloudsearch/pc",
            `s=${encodeURIComponent(query)}&type=1&limit=${pageSize}&offset=${offset}`,
            {
                headers,
                timeout: 8000,
            }
        );
        const result = (res.data && res.data.result) || {};
        const songs = result.songs || [];
        const data = songs.map(mapSong).filter((x) => x);
        const songCount = result.songCount || 0;
        return {
            isEnd: data.length < pageSize || offset + data.length >= songCount,
            data,
        };
    },

    async getMediaSource(musicItem, quality) {
        const result = await getPlayUrl(musicItem.id, quality);
        if (!result || !result.url) {
            throw new Error("获取播放链接失败");
        }
        return {
            url: result.url,
            maxAge: 600,
        };
    },

    async getLyric(musicItem) {
        const res = await axios.post(
            "https://interface3.music.163.com/api/song/lyric",
            `id=${musicItem.id}&cp=false&tv=0&lv=0&rv=0&kv=0&yv=0&ytv=0&yrv=0`,
            {
                headers,
                timeout: 8000,
            }
        );
        const rawLrc = res.data && res.data.lrc && res.data.lrc.lyric;
        const translation = res.data && res.data.tlyric && res.data.tlyric.lyric;
        if (!rawLrc) {
            throw new Error("无歌词");
        }
        return {
            rawLrc: rawLrc,
            translation: translation || undefined,
        };
    },

    async getAlbumInfo(albumItem, page) {
        const res = await axios.get(`https://music.163.com/api/v1/album/${albumItem.id}`, {
            headers,
            timeout: 8000,
        });
        const album = (res.data && res.data.album) || {};
        const songs = res.data && res.data.songs;
        const musicList = (songs || []).map(mapSong).filter((x) => x);
        return {
            isEnd: true,
            musicList,
            albumItem: {
                artist: album.artist && album.artist.name,
                artwork: album.picUrl,
                description: album.description,
                date: album.publishTime
                    ? new Date(album.publishTime).toISOString().slice(0, 10)
                    : undefined,
            },
        };
    },

    async getTopLists() {
        const res = await axios.get("https://music.163.com/api/toplist", {
            headers,
            timeout: 8000,
        });
        const list = (res.data && res.data.list) || [];
        return [
            {
                title: "排行榜",
                data: list
                    .filter((t) => t && t.id && t.name)
                    .map((t) => ({
                        id: String(t.id),
                        title: t.name,
                        artwork: t.coverImgUrl,
                    })),
            },
        ];
    },

    async getTopListDetail(topListItem, page) {
        if (page > 1) {
            return {
                isEnd: true,
                musicList: [],
            };
        }
        const res = await axios.post(
            "https://music.163.com/api/v6/playlist/detail",
            `id=${topListItem.id}&n=1000`,
            {
                headers,
                timeout: 10000,
            }
        );
        const playlist = (res.data && res.data.playlist) || {};
        const tracks = playlist.tracks || [];
        return {
            isEnd: true,
            musicList: tracks.map(mapSong).filter((x) => x),
            topListItem: {
                title: playlist.name,
                artwork: playlist.coverImgUrl,
                description: playlist.description,
                worksNum: playlist.trackCount,
            },
        };
    },

    async importMusicItem(urlLike) {
        let m = String(urlLike).match(/song[?/].*?id=(\d+)/);
        if (!m) {
            m = String(urlLike).match(/(\d{5,15})/);
        }
        if (!m) {
            throw new Error("无法识别歌曲链接");
        }
        const songId = m[1];
        const res = await axios.post(
            "https://interface3.music.163.com/api/v3/song/detail",
            `c=${encodeURIComponent(JSON.stringify([{ id: Number(songId), v: 0 }]))}`,
            {
                headers,
                timeout: 8000,
            }
        );
        const song = res.data && res.data.songs && res.data.songs[0];
        const item = mapSong(song);
        if (!item) {
            throw new Error("未找到歌曲信息");
        }
        return item;
    },

    async importPlaylist(urlLike) {
        const m = String(urlLike).match(/playlist\?id=(\d+)/) || String(urlLike).match(/^(\d{5,15})$/);
        if (!m) {
            throw new Error("无法识别歌单链接");
        }
        const res = await axios.post(
            "https://music.163.com/api/v6/playlist/detail",
            `id=${m[1]}&n=1000`,
            {
                headers,
                timeout: 10000,
            }
        );
        const playlist = (res.data && res.data.playlist) || {};
        const tracks = playlist.tracks || [];
        const musicList = tracks.map(mapSong).filter((x) => x);
        if (!musicList.length) {
            throw new Error("歌单为空");
        }
        return musicList;
    },
};
