/**
 * MusicFree 插件：酷狗音乐（musicdl 移植）
 * 出处：https://github.com/CharlesPikachu/musicdl （musicdl/modules/sources/kugou.py）
 *
 * 取流链路（按实测可用性排序）：
 *  1. 官方 trackercdn 通道（免费歌曲可用，128k/320k/flac）
 *  2. 海棠解析 API（musicapi.haitangw.net / music.haitangw.cc，实测当前返回 error，仅作最后回退）
 * 其余 musicdl 中引用的第三方解析通道实测均已失效（详见 README「已知限制」），不再纳入请求链。
 */
const axios = require('axios');
const CryptoJS = require('crypto-js');

const HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
    'Referer': 'https://www.kugou.com/',
};

const PAGE_SIZE = 30;

/** 音乐包签名常量（来自 musicdl kugouutils.py） */
const PLAYLIST_SIGN_SECRET = 'OIlwieks28dk2k092lksi2UIkp';
const PLAYLIST_MID = '239526275778893399526700786998289824956';

function md5(text) {
    return CryptoJS.MD5(text).toString();
}

/** 封面占位符 {size} 替换，并尽量升级为 https */
function fixCover(url, size) {
    if (!url || typeof url !== 'string') return undefined;
    let u = url.replace('{size}', String(size || 300));
    if (u.indexOf('imge.kugou.com') !== -1) u = u.replace('http://', 'https://');
    return u;
}

/** 从歌手字段兼容取歌手名 */
function pickArtists(item) {
    if (Array.isArray(item.Singers) && item.Singers.length) {
        return item.Singers.map((s) => s && s.name).filter(Boolean).join('、');
    }
    if (item.SingerName) return item.SingerName;
    const fn = item.FileName || '';
    const idx = fn.indexOf(' - ');
    return idx > 0 ? fn.slice(0, idx) : fn || '未知歌手';
}

function musicItemFromSearch(it) {
    return {
        id: String(it.FileHash || it.HQFileHash || it.SQFileHash),
        title: it.SongName || it.OriSongName || it.FileName || '未知歌曲',
        artist: pickArtists(it),
        album: it.AlbumName || undefined,
        artwork: fixCover(it.Image || (it.trans_param && it.trans_param.union_cover) || it.AlbumImage, 300),
        duration: Number(it.Duration) || 0,
        hash: String(it.FileHash || ''),
        hash320: String(it.HQFileHash || ''),
        hashSq: String(it.SQFileHash || ''),
    };
}

/** 官方 trackercdn 取流（等价 musicdl _parsewithofficialapiv1 的回退分支） */
async function getUrlFromTrackercdn(hash, timeout) {
    const key = md5(hash + 'kgcloudv2');
    const api = `https://trackercdn.kugou.com/i/v2/?cdnBackup=1&behavior=download&pid=1&cmd=21&appid=1001&hash=${hash}&key=${key}`;
    const res = await axios.get(api, { headers: HEADERS, timeout: timeout || 8000 });
    const data = res.data || {};
    if (Number(data.status) !== 1) return null;
    let url = '';
    const urls = data.mp3Url || data.url || [];
    if (Array.isArray(urls)) url = urls[0] || '';
    else url = String(urls || '');
    if (!url || url.indexOf('http') !== 0) return null;
    return url.replace('http://', 'https://');
}

/** 海棠解析 API（musicdl _parsewithhaitangwapi） */
async function getUrlFromHaitang(hash, level, timeout) {
    const headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
    };
    const hosts = ['https://musicapi.haitangw.net/kgqq/kg.php', 'https://music.haitangw.cc/kgqq/kg.php'];
    for (const host of hosts) {
        try {
            const res = await axios.get(host, {
                params: { type: 'json', id: hash, level: level },
                headers: headers,
                timeout: timeout || 8000,
            });
            const url = res.data && res.data.data && res.data.data.url;
            if (url && typeof url === 'string' && url.indexOf('http') === 0) return url;
        } catch (e) { /* 尝试下一个域名 */ }
    }
    return null;
}

function qualityToHash(musicItem, quality) {
    if (quality === 'low') return musicItem.hash || musicItem.id;
    if (quality === 'standard') return musicItem.hash320 || musicItem.hash || musicItem.id;
    if (quality === 'high' || quality === 'super') return musicItem.hashSq || musicItem.hash320 || musicItem.hash || musicItem.id;
    return musicItem.hash || musicItem.id;
}

/** 歌单签名（musicdl parseplaylist） */
function playlistSignature(apiUrl) {
    const query = apiUrl.split('?')[1] || '';
    const sorted = query.split('&').sort().join('');
    return md5(PLAYLIST_SIGN_SECRET + sorted + PLAYLIST_SIGN_SECRET);
}

async function getPlaylistTracks(specialId) {
    const headers = {
        'User-Agent': 'Android9-AndroidPhone-11239-18-0-playlist-wifi',
        'x-router': 'pubsongscdn.kugou.com',
        'mid': PLAYLIST_MID,
        'dfid': '-',
        'clienttime': String(Math.floor(Date.now() / 1000)),
    };
    const api = `http://gatewayretry.kugou.com/v2/get_other_list_file?specialid=${specialId}&need_sort=1&module=CloudMusic&clientver=11239&pagesize=300&specalidpgc=${specialId}&userid=0&page=1&type=0&area_code=1&appid=1005`;
    const res = await axios.get(api + '&signature=' + playlistSignature(api), { headers: headers, timeout: 8000 });
    const info = res.data && res.data.data && res.data.data.info;
    return Array.isArray(info) ? info : [];
}

function musicItemFromPlaylistTrack(t) {
    let title = t.name || t.filename || t.songname || '未知歌曲';
    let artist = '';
    if (Array.isArray(t.singerinfo) && t.singerinfo.length) {
        artist = t.singerinfo.map((s) => s && s.author_name).filter(Boolean).join('、');
    }
    if (!artist) {
        const idx = title.indexOf(' - ');
        artist = idx > 0 ? title.slice(0, idx) : '未知歌手';
        if (idx > 0) title = title.slice(idx + 3);
    }
    return {
        id: String(t.hash),
        title: title,
        artist: artist,
        album: (t.albuminfo && t.albuminfo.name) || undefined,
        artwork: fixCover(t.cover, 300),
        duration: t.timelen ? Math.round(Number(t.timelen) / 1000) : 0,
        hash: String(t.hash),
    };
}

async function getPlaylistName(specialId) {
    try {
        const res = await axios.get(`https://www.kugou.com/yy/special/single/${specialId}.html`, {
            headers: { 'User-Agent': HEADERS['User-Agent'], 'Referer': 'https://www.kugou.com/songlist/' },
            timeout: 6000,
        });
        const m = /var\s+specialInfo\s*=\s*(\{.*?\});/.exec(res.data);
        if (m) {
            const info = JSON.parse(m[1]);
            if (info && info.name) return info.name;
        }
    } catch (e) { /* 名称获取失败时使用默认 */ }
    return `歌单 ${specialId}`;
}

module.exports = {
    platform: '酷狗',
    version: '0.0.1',
    author: '小趴菜',
    srcUrl: 'https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/kugou/index.js',
    supportedSearchType: ['music'],

    async search(query, page, type) {
        if (type !== 'music') {
            return { isEnd: true, data: [] };
        }
        const res = await axios.get('https://songsearch.kugou.com/song_search_v2', {
            params: {
                format: 'json',
                keyword: query,
                page: page,
                pagesize: PAGE_SIZE,
            },
            headers: HEADERS,
            timeout: 8000,
        });
        const data = res.data && res.data.data;
        const lists = (data && data.lists) || [];
        const total = Number(data && data.total) || 0;
        return {
            isEnd: lists.length === 0 || page * PAGE_SIZE >= total,
            data: lists.map(musicItemFromSearch),
        };
    },

    async getMediaSource(musicItem, quality) {
        const hash = qualityToHash(musicItem, quality);
        if (!hash) {
            return null;
        }
        // 1) 官方 trackercdn 通道（免费歌曲可用）
        try {
            const url = await getUrlFromTrackercdn(hash, 8000);
            if (url) return { url: url };
        } catch (e) { /* 回退到下一通道 */ }
        // 2) 海棠解析 API（当前实测不可用，仅作保留回退）
        const level = quality === 'high' || quality === 'super' ? 'lossless' : 'exhigh';
        try {
            const url = await getUrlFromHaitang(hash, level, 8000);
            if (url) return { url: url };
        } catch (e) { /* 全部通道失败 */ }
        throw new Error('酷狗：所有取流通道均未获取到可播放链接（VIP/无版权歌曲）');
    },

    async getMusicInfo(musicItem) {
        const hash = musicItem.hash || musicItem.id;
        const res = await axios.get('https://m.kugou.com/app/i/getSongInfo.php', {
            params: { cmd: 'playInfo', hash: String(hash).toUpperCase() },
            headers: HEADERS,
            timeout: 8000,
        });
        const d = res.data || {};
        if (!d.songName && !d.fileName) {
            return {};
        }
        const result = {};
        if (d.songName) result.title = d.songName;
        if (d.singerName) result.artist = d.singerName;
        const timelen = Number(d.extra && d.extra['128timelength']) || Number(d.extra && d.extra.sqtimelength) || 0;
        if (timelen > 0) {
            result.duration = Math.round(timelen / 1000);
        } else if (Number(d.timeLength) > 0) {
            result.duration = Math.round(Number(d.timeLength));
        }
        if (d.req_albumid || d.albumid) {
            try {
                const alb = await axios.get('http://mobilecdnbj.kugou.com/api/v3/album/info', {
                    params: { albumid: d.req_albumid || d.albumid, version: '9108', plat: '0' },
                    headers: HEADERS,
                    timeout: 8000,
                });
                const adata = (alb.data && alb.data.data) || {};
                if (adata.albumname) result.album = adata.albumname;
                const cover = fixCover(adata.imgurl || d.album_img, 400);
                if (cover) result.artwork = cover;
            } catch (e) { /* 专辑信息可选 */ }
        } else {
            const cover = fixCover(d.imgUrl, 400);
            if (cover) result.artwork = cover;
        }
        return result;
    },

    async getLyric(musicItem) {
        const hash = musicItem.hash || musicItem.id;
        const title = musicItem.title || '';
        const res = await axios.get('https://krcs.kugou.com/search', {
            params: {
                keyword: title,
                duration: musicItem.duration > 0 ? String(musicItem.duration) : '-1',
                hash: hash,
                ver: '1',
                man: 'yes',
                client: 'mobi',
            },
            headers: HEADERS,
            timeout: 8000,
        });
        const candidates = (res.data && res.data.candidates) || [];
        if (!candidates.length || !candidates[0].id || !candidates[0].accesskey) {
            return { rawLrc: '' };
        }
        const c = candidates[0];
        const dl = await axios.get('https://lyrics.kugou.com/download', {
            params: {
                ver: '1',
                client: 'pc',
                id: c.id,
                accesskey: c.accesskey,
                fmt: 'lrc',
                charset: 'utf8',
            },
            headers: HEADERS,
            timeout: 8000,
        });
        const content = dl.data && dl.data.content;
        if (!content) {
            return { rawLrc: '' };
        }
        let lrc = CryptoJS.enc.Base64.parse(content).toString(CryptoJS.enc.Utf8);
        lrc = lrc.replace(/^\uFEFF/, '');
        // 去掉酷狗私有元信息行
        lrc = lrc.split('\n').filter((line) => !/^\[(id|hash|sign|qq|total|kana):/i.test(line.trim())).join('\n');
        return { rawLrc: lrc };
    },

    async importMusicItem(urlLike) {
        const text = String(urlLike || '');
        let m = /hash=([0-9A-Fa-f]{32})/.exec(text);
        if (!m) {
            m = /([0-9A-Fa-f]{32})/.exec(text);
        }
        if (!m) {
            throw new Error('无法从输入中识别酷狗歌曲 hash');
        }
        const hash = m[1].toUpperCase();
        const res = await axios.get('https://m.kugou.com/app/i/getSongInfo.php', {
            params: { cmd: 'playInfo', hash: hash },
            headers: HEADERS,
            timeout: 8000,
        });
        const d = res.data || {};
        if (!d.songName && !d.fileName) {
            throw new Error('未查询到歌曲信息');
        }
        const timelen = Number(d.extra && d.extra['128timelength']) || 0;
        return {
            id: hash,
            title: d.songName || d.fileName,
            artist: d.singerName || (d.author_name || '未知歌手'),
            artwork: fixCover(d.imgUrl, 300),
            duration: timelen > 0 ? Math.round(timelen / 1000) : 0,
            hash: hash,
        };
    },

    async importPlaylist(urlLike) {
        const text = String(urlLike || '');
        let m = /special\/single\/([0-9A-Za-z]+)/.exec(text);
        if (!m) {
            m = /special[_-]?(\d+)\.html/.exec(text);
        }
        if (!m) {
            m = /^(\d{4,})$/.exec(text.trim());
        }
        if (!m) {
            throw new Error('无法识别酷狗歌单链接（支持 https://www.kugou.com/yy/special/single/{id}.html）');
        }
        const specialId = m[1];
        const tracks = await getPlaylistTracks(specialId);
        if (!tracks.length) {
            throw new Error('歌单为空或拉取失败');
        }
        return tracks.map(musicItemFromPlaylistTrack);
    },

    async getPlaylistInfo(playlistItem, page) {
        const specialId = playlistItem.id;
        if (page > 1) {
            return { isEnd: true, musicList: [] };
        }
        const tracks = await getPlaylistTracks(specialId);
        const name = await getPlaylistName(specialId);
        const first = tracks[0] || {};
        return {
            isEnd: true,
            musicList: tracks.map(musicItemFromPlaylistTrack),
            playlistItem: {
                title: name,
                worksNum: tracks.length,
                artwork: fixCover(first.cover, 300),
            },
        };
    },
};
