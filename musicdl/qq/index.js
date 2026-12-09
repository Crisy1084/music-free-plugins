/**
 * MusicFree 插件：QQ音乐（musicdl 移植）
 * 出处：https://github.com/CharlesPikachu/musicdl （musicdl/modules/sources/qq.py）
 *
 * 搜索/歌词/详情/专辑/歌单/榜单均走官方接口（u.y.qq.com musicu.fcg / c.y.qq.com fcg）。
 * 取流链路（按 musicdl 顺序，仅保留实测可用通道，详见 README「已知限制」）：
 *  1. vkeys.cn 公益解析（支持 VIP 歌曲，320k/无损）
 *  2. api.nki.pw 公益解析（SQ 无损）
 *  3. tang.api.s01s.cn 公益解析（SQ 无损）
 *  4. cyapi.top 公益解析（320k MP3）
 *  5. api.xunhuisi.store 公益解析（192k M4A）
 *  6. 官方 music.vkey.GetVkey（仅免费歌曲，128k/320k）
 * 其余 musicdl 中引用的第三方解析通道实测均已失效，不再纳入请求链。
 */
const axios = require('axios');
const CryptoJS = require('crypto-js');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';
const SEARCH_HEADERS = { 'User-Agent': UA, 'Referer': 'https://y.qq.com/', 'Origin': 'https://y.qq.com/' };
const MUSIC_DOMAIN = 'https://isure.stream.qqmusic.qq.com/';
const PAGE_SIZE = 30;

function randomGuid() {
    const chars = 'abcdef1234567890';
    let s = '';
    for (let i = 0; i < 32; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
}

function randomSearchId() {
    return String(Math.floor(Math.random() * 2e9));
}

/** POST musicu.fcg */
async function musicuPost(requestData, timeout) {
    const res = await axios.post('https://u.y.qq.com/cgi-bin/musicu.fcg', requestData, {
        headers: Object.assign({ 'Content-Type': 'application/json' }, SEARCH_HEADERS),
        timeout: timeout || 8000,
    });
    return res.data || {};
}

/** GET c.y.qq.com 经典 fcg 接口 */
async function fcgGet(path, params, referer) {
    const res = await axios.get('https://c.y.qq.com' + path, {
        params: params,
        headers: { 'User-Agent': UA, 'Referer': referer || 'https://y.qq.com/' },
        timeout: 8000,
    });
    return typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
}

function pickArtists(singer) {
    if (Array.isArray(singer)) {
        return singer.map((s) => s && s.name).filter(Boolean).join('/') || '未知歌手';
    }
    if (typeof singer === 'string' && singer) return singer;
    return '未知歌手';
}

function albumArtwork(albumMid, size) {
    if (!albumMid) return undefined;
    return `https://y.gtimg.cn/music/photo_new/T002R${size || 500}x${size || 500}M000${albumMid}.jpg`;
}

/** 搜索接口返回的歌曲结构 -> MusicItem */
function stripEm(str) {
    return String(str || '').replace(/<\/?em>/g, '').trim();
}

function musicItemFromSearch(s) {
    const album = s.album || {};
    return {
        id: String(s.mid || s.songmid),
        title: stripEm(s.title || s.songname) || '未知歌曲',
        artist: pickArtists(s.singer),
        album: stripEm(album.title || album.name) || undefined,
        artwork: albumArtwork(album.mid, 500),
        duration: Number(s.interval) || 0,
        mediaMid: (s.file && s.file.media_mid) || s.strMediaMid || '',
    };
}

/** fcg 老接口（专辑/歌单/榜单）的歌曲结构 -> MusicItem */
function musicItemFromLegacy(s, albumFallback, artworkFallback) {
    const id = s.songmid || s.mid || s.songid;
    if (!id) return null;
    return {
        id: String(id),
        title: s.songname || s.title || '未知歌曲',
        artist: pickArtists(s.singer || s.singername),
        album: (s.albumname || (s.album && (s.album.title || s.album.name)) || albumFallback) || undefined,
        artwork: albumArtwork(s.albummid || (s.album && s.album.mid), 500) || artworkFallback,
        duration: Number(s.interval) || Number(s.songminute ? s.songminute * 60 : 0) || 0,
        mediaMid: (s.file && s.file.media_mid) || s.strMediaMid || '',
    };
}

/**
 * vkeys.cn 公益解析（musicdl _parsewithvkeysapi）。
 * 实测可用音质：11（Hi-Res/RS01）、10（无损 FLAC）、8（320k MP3），<=7 被拒绝。
 */
async function getUrlFromVkeys(mid, vkeysQuality, timeout) {
    const res = await axios.get('https://api.vkeys.cn/music/tencent/song/link', {
        params: { mid: mid, quality: vkeysQuality },
        headers: { 'User-Agent': UA },
        timeout: timeout || 8000,
    });
    const data = res.data && res.data.data;
    const url = data && data.url;
    if (res.data && Number(res.data.code) === 0 && url && typeof url === 'string' && url.indexOf('http') === 0) {
        return url;
    }
    return null;
}

/**
 * nki / tang 公益解析（musicdl _parsewithnkiapi / _parsewithtangapi）。
 * 响应字段：song_play_url_sq（SQ 无损）及多个备选清晰度字段。
 */
async function getUrlFromOpenApi(baseUrl, mid, timeout) {
    const res = await axios.get(baseUrl, {
        params: { mid: mid },
        headers: { 'User-Agent': UA },
        timeout: timeout || 9000,
    });
    const d = res.data || {};
    const url = d.song_play_url_sq || d.song_play_url_pq || d.song_play_url_accom ||
        d.song_play_url_hq || d.song_play_url || d.song_play_url_standard || d.song_play_url_fq;
    if (url && typeof url === 'string' && url.indexOf('http') === 0) return url;
    return null;
}

/** cyapi.top 公益解析（musicdl _parsewithcyapi），返回 320k MP3 */
async function getUrlFromCyapi(mid, timeout) {
    const res = await axios.get('https://cyapi.top/API/qq_music.php', {
        params: {
            apikey: '1ffdf5733f5d538760e63d7e46ba17438d9f7b9dfc18c51be1109386fd74c3a1',
            type: 'json',
            mid: mid,
            quality: 'lossless',
        },
        headers: { 'User-Agent': UA },
        timeout: timeout || 8000,
    });
    const url = res.data && res.data.url;
    if (url && typeof url === 'string' && url.indexOf('http') === 0) return url;
    return null;
}

/** xunhuisi 公益解析（musicdl _parsewithxunhuisiapi），返回 192k M4A */
async function getUrlFromXunhuisi(mid, timeout) {
    const res = await axios.get('https://api.xunhuisi.store/API/QQMusic/Song.php', {
        params: { mid: mid, type: 'json' },
        headers: { 'User-Agent': UA },
        timeout: timeout || 8000,
    });
    const url = res.data && res.data.music_url;
    if (url && typeof url === 'string' && url.indexOf('http') === 0) return url;
    return null;
}

/** 官方 music.vkey.GetVkey（仅免费歌曲可用，VIP 歌曲返回空 purl） */
async function getUrlFromOfficialVkey(musicItem, prefix, ext, timeout) {
    const mid = musicItem.id;
    const mediaMid = musicItem.mediaMid || mid;
    const data = await musicuPost({
        comm: { ct: '19', cv: '0', format: 'json', inCharset: 'utf-8', outCharset: 'utf-8', uid: '0' },
        req: {
            module: 'music.vkey.GetVkey',
            method: 'UrlGetVkey',
            param: {
                filename: [`${prefix}${mediaMid}${mid}${ext}`],
                guid: randomGuid(),
                songmid: [mid],
                songtype: [0],
            },
        },
    }, timeout);
    const reqData = data.req && data.req.data;
    let purl = reqData && reqData.midurlinfo && reqData.midurlinfo[0] && reqData.midurlinfo[0].purl;
    if (!purl) purl = reqData && reqData.midurlinfo && reqData.midurlinfo[0] && reqData.midurlinfo[0].wifiurl;
    if (purl && typeof purl === 'string' && purl.length > 0) {
        if (purl.indexOf('http') === 0) return purl;
        return MUSIC_DOMAIN + purl;
    }
    return null;
}

/** vkeys.cn 音质代号映射（实测 11/RS01 返回的链接不可播放，故 super 也使用 10） */
function vkeysQualityFor(quality) {
    if (quality === 'super' || quality === 'high') return [10];
    return [8];
}

/** 官方 GetVkey 音质映射（免费歌曲可用范围） */
function officialSpecsFor(quality) {
    if (quality === 'high' || quality === 'super') return [['F000', '.flac'], ['M800', '.mp3'], ['M500', '.mp3']];
    if (quality === 'standard') return [['M800', '.mp3'], ['M500', '.mp3']];
    return [['M500', '.mp3']];
}

module.exports = {
    platform: 'QQ音乐',
    version: '0.0.1',
    author: '小趴菜',
    srcUrl: 'https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/qq/index.js',
    supportedSearchType: ['music'],

    async search(query, page, type) {
        if (type !== 'music') {
            return { isEnd: true, data: [] };
        }
        const data = await musicuPost({
            comm: { ct: '19', cv: '1845', format: 'json', inCharset: 'utf-8', outCharset: 'utf-8', uid: '0' },
            'music.search.SearchCgiService': {
                module: 'music.search.SearchCgiService',
                method: 'DoSearchForQQMusicMobile',
                param: {
                    searchid: randomSearchId(),
                    query: query,
                    search_type: 0,
                    num_per_page: PAGE_SIZE,
                    page_num: page,
                    highlight: 1,
                    grp: 1,
                },
            },
        });
        const svc = data['music.search.SearchCgiService'];
        const body = svc && svc.data && svc.data.body;
        const items = (body && body.item_song) || [];
        return {
            isEnd: items.length < PAGE_SIZE,
            data: items.map(musicItemFromSearch),
        };
    },

    async getMediaSource(musicItem, quality) {
        const mid = musicItem.id;
        if (!mid) return null;
        // 1) vkeys.cn（VIP 歌曲可用）
        for (const q of vkeysQualityFor(quality)) {
            try {
                const url = await getUrlFromVkeys(mid, q, 8000);
                if (url) return { url: url };
            } catch (e) { /* 回退到下一通道 */ }
        }
        // 2) nki 公益解析（SQ 无损）
        try {
            const url = await getUrlFromOpenApi('https://api.nki.pw/API/music_open_api.php', mid, 9000);
            if (url) return { url: url };
        } catch (e) { /* 回退到下一通道 */ }
        // 3) tang 公益解析（SQ 无损）
        try {
            const url = await getUrlFromOpenApi('https://tang.api.s01s.cn/music_open_api.php', mid, 8000);
            if (url) return { url: url };
        } catch (e) { /* 回退到下一通道 */ }
        // 4) cyapi.top（320k MP3）
        try {
            const url = await getUrlFromCyapi(mid, 8000);
            if (url) return { url: url };
        } catch (e) { /* 回退到下一通道 */ }
        // 5) xunhuisi（192k M4A）
        try {
            const url = await getUrlFromXunhuisi(mid, 8000);
            if (url) return { url: url };
        } catch (e) { /* 回退到下一通道 */ }
        // 6) 官方 GetVkey（免费歌曲可用）
        for (const spec of officialSpecsFor(quality)) {
            try {
                const url = await getUrlFromOfficialVkey(musicItem, spec[0], spec[1], 8000);
                if (url) return { url: url };
            } catch (e) { /* 回退到下一音质规格 */ }
        }
        throw new Error('QQ音乐：所有取流通道均未获取到可播放链接');
    },

    async getMusicInfo(musicItem) {
        const data = await musicuPost({
            comm: { ct: '19', cv: '0', format: 'json' },
            songinfo: {
                module: 'music.pf_song_detail_svr',
                method: 'get_song_detail_yqq',
                param: { song_mid: musicItem.id },
            },
        });
        const track = data.songinfo && data.songinfo.data && data.songinfo.data.track_info;
        if (!track) return {};
        const result = {};
        if (track.title) result.title = track.title;
        result.artist = pickArtists(track.singer);
        const album = track.album || {};
        if (album.title || album.name) result.album = album.title || album.name;
        if (album.mid) result.artwork = albumArtwork(album.mid, 500);
        if (track.interval) result.duration = Number(track.interval);
        if (track.file && track.file.media_mid) result.mediaMid = track.file.media_mid;
        return result;
    },

    async getLyric(musicItem) {
        const res = await fcgGet('/lyric/fcgi-bin/fcg_query_lyric_new.fcg', {
            songmid: musicItem.id,
            g_tk: '5381',
            loginUin: '0',
            hostUin: '0',
            format: 'json',
            inCharset: 'utf8',
            outCharset: 'utf-8',
            platform: 'yqq',
        }, 'https://y.qq.com/portal/player.html');
        const result = { rawLrc: '' };
        if (res.lyric) {
            result.rawLrc = CryptoJS.enc.Base64.parse(res.lyric).toString(CryptoJS.enc.Utf8);
        }
        if (res.trans) {
            const trans = CryptoJS.enc.Base64.parse(res.trans).toString(CryptoJS.enc.Utf8);
            if (trans) result.translation = trans;
        }
        return result;
    },

    async getAlbumInfo(albumItem, page) {
        const albumMid = albumItem.id;
        const res = await fcgGet('/v8/fcg-bin/fcg_v8_album_info_cp.fcg', {
            albummid: albumMid,
            format: 'json',
            platform: 'h5',
            needNewCode: '1',
        });
        const d = res.data || {};
        if (page > 1) {
            return { isEnd: true, musicList: [] };
        }
        const list = d.list || [];
        const artwork = albumArtwork(albumMid, 500);
        const musicList = list.map((s) => musicItemFromLegacy(s, d.name, artwork)).filter(Boolean);
        return {
            isEnd: true,
            musicList: musicList,
            albumItem: {
                title: d.name || albumItem.title,
                artist: d.singername || undefined,
                artwork: artwork,
                date: d.adate || d.a_date || undefined,
                description: d.desc || undefined,
                worksNum: musicList.length,
            },
        };
    },

    async getPlaylistInfo(playlistItem, page) {
        if (page > 1) {
            return { isEnd: true, musicList: [] };
        }
        const disstid = playlistItem.id;
        const res = await fcgGet('/qzone/fcg-bin/fcg_ucc_getcdinfo_byids_cp.fcg', {
            disstid: String(disstid),
            type: '1',
            json: '1',
            utf8: '1',
            onlysong: '0',
            format: 'json',
        }, `https://y.qq.com/n/ryqq/playlist/${disstid}`);
        const cd = res.cdlist && res.cdlist[0];
        if (!cd) {
            throw new Error('歌单不存在或拉取失败');
        }
        const artwork = cd.logo || undefined;
        const musicList = (cd.songlist || [])
            .map((s) => musicItemFromLegacy(s, s.albumname || undefined, artwork))
            .filter(Boolean);
        return {
            isEnd: true,
            musicList: musicList,
            playlistItem: {
                title: cd.dissname || playlistItem.title,
                artist: cd.creator && cd.creator.name,
                artwork: artwork,
                description: cd.desc || undefined,
                worksNum: cd.cur_song_num || musicList.length,
                playCount: cd.visitnum || undefined,
            },
        };
    },

    async getTopLists() {
        // 巅峰榜（topid 为 QQ 音乐多年不变的固定值），封面在进入榜单详情时获取
        return [
            {
                title: '巅峰榜',
                data: [
                    { id: '26', title: '热歌榜' },
                    { id: '27', title: '新歌榜' },
                    { id: '4', title: '飙升榜' },
                ],
            },
        ];
    },

    async getTopListDetail(topListItem, page) {
        if (page > 1) {
            return { isEnd: true, musicList: [] };
        }
        const res = await fcgGet('/v8/fcg-bin/fcg_v8_toplist_cp.fcg', {
            tpl: '3',
            page: 'detail',
            date: '',
            topid: topListItem.id,
            type: 'top',
            song_begin: '0',
            song_num: '100',
            g_tk: '5381',
            uin: '0',
            format: 'json',
            platform: 'h5',
            needNewCode: '1',
        });
        const topinfo = res.topinfo || {};
        const songlist = res.songlist || [];
        const picUrl = topinfo.pic_v12 || topinfo.pic || topinfo.pic_h5 || undefined;
        const musicList = songlist
            .map((s) => musicItemFromLegacy(s.data || s, undefined, picUrl))
            .filter(Boolean);
        return {
            isEnd: true,
            musicList: musicList,
            topListItem: {
                title: topinfo.ListName || topinfo.listName || topListItem.title,
                description: (topinfo.info && String(topinfo.info).replace(/<[^>]+>/g, '').trim()) || undefined,
                artwork: picUrl,
                worksNum: res.total_song_num || musicList.length,
                playCount: topinfo.listennum || undefined,
            },
        };
    },

    async importMusicItem(urlLike) {
        const text = String(urlLike || '');
        const m = /songDetail\/([0-9A-Za-z]{9,16})/.exec(text) ||
            /song\/([0-9A-Za-z]{9,16})(?:\.html|\/|$|\?)/.exec(text);
        if (!m) {
            throw new Error('无法从输入中识别 QQ 音乐歌曲 mid');
        }
        const mid = m[1];
        const info = await this.getMusicInfo({ id: mid });
        if (!info.title) {
            throw new Error('未查询到歌曲信息');
        }
        const item = Object.assign({ id: mid }, info);
        const detail = await musicuPost({
            comm: { ct: '19', cv: '0', format: 'json' },
            songinfo: {
                module: 'music.pf_song_detail_svr',
                method: 'get_song_detail_yqq',
                param: { song_mid: mid },
            },
        });
        const track = detail.songinfo && detail.songinfo.data && detail.songinfo.data.track_info;
        if (track && track.file && track.file.media_mid) {
            item.mediaMid = track.file.media_mid;
        }
        return item;
    },

    async importPlaylist(urlLike) {
        const text = String(urlLike || '');
        let m = /playlist\/([0-9A-Za-z]+)/.exec(text);
        if (!m) {
            m = /disstid=(\d+)/.exec(text);
        }
        if (!m) {
            m = /^(\d{4,})$/.exec(text.trim());
        }
        if (!m) {
            throw new Error('无法识别 QQ 音乐歌单链接（支持 https://y.qq.com/n/ryqq/playlist/{disstid}）');
        }
        const res = await fcgGet('/qzone/fcg-bin/fcg_ucc_getcdinfo_byids_cp.fcg', {
            disstid: m[1],
            type: '1',
            json: '1',
            utf8: '1',
            onlysong: '0',
            format: 'json',
        }, `https://y.qq.com/n/ryqq/playlist/${m[1]}`);
        const cd = res.cdlist && res.cdlist[0];
        if (!cd) {
            throw new Error('歌单不存在或拉取失败');
        }
        return (cd.songlist || [])
            .map((s) => musicItemFromLegacy(s, s.albumname || undefined, cd.logo || undefined))
            .filter(Boolean);
    },
};
