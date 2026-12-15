/**
 * 栖弦音源-网易云音乐 v0.0.1
 * 由 lx2musicfree 生成:2026-12-15
 * LX 音源:栖弦Dev1.1.2蛊 v橘子·最后更新·2026-11-19
 * 搜索:网易云音乐官方接口;取源:LX 脚本(栖弦音源)
 */
"use strict";

var LX_SCRIPT = "/*!\n * @name 栖弦Dev1.1.2蛊\n * @description 全平台多源音源\n * @version 橘子·最后更新·2026-11-19\n * @author \n */\nconst { EVENT_NAMES, request, on, send } = globalThis.lx;\n\n// ============ 常量 ============\nconst CHIYAN_KEY = '199c87dfb00e56ff8fd604c8adadafcece8f08d490a327ba78067bc1a3736663';\nconst NKI_KEY    = 'ed34917b6e3ca97d609a82e73c82599c176a07a4bcad5f5f7ab4ee95b3fa90ba';\nconst HYW_KEY    = '6C1F-53W0-GRKI-EVFG';\nconst CUNYU_TOKEN= 'mwu4zgfLyMiYmMzIzdm5mZiYnZbLzwm4';\nconst MIGU_KEY   = '60b0413e3e00aecbd56257f60e803e02';\nconst IKUN_KEY   = 'IKM-P18300001-HBtJk8EzMwCBW1v6-t4';\nconst IKUN_KEY2  = 'IKM-P79900001-787LKHVGzFxOQFIc-vM';\n\n// --- 缓存与并发控制 ---\nconst CACHE_TTL = 20 * 60 * 1000;      // 链接缓存有效期：20 分钟（防止短时间重复请求同一首歌）\nconst CACHE_MAX = 300;                 // 缓存上限，超过后淘汰最旧的\nconst INFLIGHT_MAX = 5;                // 最大同时处理的歌曲数（非子源并发，是客户端请求层）\nconst PENDING_MAX = 6;                 // 排队上限\nconst PENDING_MAX_AGE = 120 * 1000;    // 排队超时时间：2 分钟\n\n// --- 智能路由打分参数 ---\nconst STATS_DECAY = 0.99;              // 衰减率（越久远的数据，权重越低，让系统能动态适应接口变化）\nconst STATS_LIMIT = 200;               // 每个源最多记录 200 次样本，防止内存泄漏\nconst MIN_SAMPLES = 3;                 // 至少测试 3 次，才开始用分数干预排序\nconst NO_SOURCE_TTL = 30 * 60 * 1000;  // 标记为“无源”后，30 分钟内不再请求它，节省时间\n\nconst PLAY_LEVEL = '320k';             // 默认播放音质\nconst STRICT_LEVELS = ['master', 'jymaster', 'hires', 'flac24bit', 'flac', 'atmos', 'atmos_plus', 'sky', 'jyeffect'];\nconst PLAY_TOTAL_TIMEOUT = 8000;         // 播放时总超时：8 秒\nconst DOWNLOAD_TOTAL_TIMEOUT = 10000;    // 下载时总超时：10 秒\nconst SIZE_PROBE_TIMEOUT = 5000;         // 体积探测超时：5 秒\n\n// ============ 🛠️ 核心开关区 ============\n\n// 【子源调试日志】\nconst LOG_SUBSOURCE = false; \n\n// 【跨平台串台校验】\nconst STRICT_HOST = false;\n\n// 【音频格式校验】\nconst STRICT_SUFFIX = true; \n\n// 【体积校验总开关】\nconst ENABLE_SIZE_CHECK = true;  \n\n// 【体积校验日志】\nconst LOG_SIZE_CHECK = true;     \n\n// 【🔥 并发发车时间差（毫秒）】\nconst SOURCE_STEP_GAP = 0; \n\n// 【跨平台兜底配置】\nconst KW_FALLBACK = { tx: true, wy: true, kg: true, mg: true };\nconst KW_FALLBACK_DELAY = 500;\n\nconst WY_FALLBACK = { tx: true, kg: true, kw: true, mg: true };\nconst WY_FALLBACK_DELAY = 500;\n\nconst TX_FALLBACK = { wy: true, kg: true, kw: true, mg: true };\nconst TX_FALLBACK_DELAY = 500;\n\n// 【咪咕路径替换】\nconst ENABLE_MIGU_MAGIC = true;\n\n// 【咪咕映射字典】\nconst MIGU_REVERSE_RULES = {\n    'hires': [\n        { re: /\\/歌曲下载\\/flac\\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },\n        { re: /\\/标清高清\\/MP3_(128|320)_16_Stero\\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },\n        { re: /\\/歌曲下载\\/MP3_(128|320)_16_Stero\\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },\n    ],\n    'flac24bit': [\n        { re: /\\/歌曲下载\\/flac\\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },\n        { re: /\\/标清高清\\/MP3_(128|320)_16_Stero\\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },\n        { re: /\\/歌曲下载\\/MP3_(128|320)_16_Stero\\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },\n    ],\n    'flac': [\n        { re: /\\/歌曲下载\\/flac_24bit\\//i, to: '/歌曲下载/flac/', ext: '.flac' },\n        { re: /\\/标清高清\\/MP3_(128|320)_16_Stero\\//i, to: '/歌曲下载/flac/', ext: '.flac' },\n        { re: /\\/歌曲下载\\/MP3_(128|320)_16_Stero\\//i, to: '/歌曲下载/flac/', ext: '.flac' },\n    ],\n    '320k': [\n        { re: /\\/歌曲下载\\/flac_24bit\\//i, to: '/标清高清/MP3_320_16_Stero/', ext: '.mp3' },\n        { re: /\\/歌曲下载\\/flac\\//i, to: '/标清高清/MP3_320_16_Stero/', ext: '.mp3' },\n        { re: /\\/标清高清\\/MP3_128_16_Stero\\//i, to: '/标清高清/MP3_320_16_Stero/', ext: '.mp3' },\n        { re: /\\/歌曲下载\\/MP3_(128|320)_16_Stero\\//i, to: '/歌曲下载/MP3_320_16_Stero/', ext: '.mp3' },\n    ],\n    '128k': [\n        { re: /\\/歌曲下载\\/flac_24bit\\//i, to: '/标清高清/MP3_128_16_Stero/', ext: '.mp3' },\n        { re: /\\/歌曲下载\\/flac\\//i, to: '/标清高清/MP3_128_16_Stero/', ext: '.mp3' },\n        { re: /\\/标清高清\\/MP3_320_16_Stero\\//i, to: '/标清高清/MP3_128_16_Stero/', ext: '.mp3' },\n        { re: /\\/歌曲下载\\/MP3_(128|320)_16_Stero\\//i, to: '/歌曲下载/MP3_128_16_Stero/', ext: '.mp3' },\n    ],\n    'master': [],\n    'atmos': [],\n    'atmos_plus': [],\n};\n\n// ============ 播放/下载源顺序 ============\nconst PLAY_ORDER = {\n    tx: ['tx_cy', 'tx_ly', 'tx_ly2', 'tx_yx', 'tx_ht', 'tx_ikun1', 'tx_nki', 'tx_tang', 'tx_xhs', 'tx_hyw', 'tx_ikun2', 'tx_zddyr', 'tx_anime', 'tx_lzm'],\n    wy: ['wy_cy', 'wy_ikun', 'wy_ikun1', 'wy_nx', 'wy_hyw', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', 'wy_gdstudio', 'wy_anime', 'wy_cy2', 'wy_lzm', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],\n    kg: ['kg_cy', 'kg_ht', 'kg_zddyr', 'kg_hyw', 'kg_ikun1', 'kg_ikun2', 'kg_anime'],\n    kw: ['kw_mobi', 'kw_car', 'kw_zx', 'kw_ht', 'kw_ikun', 'kw_ikun1', 'kw_ikun2', 'kw_anime'],\n    mg: ['mg_sy', 'mg_wen', 'mg_official', 'mg_zddyr', ],\n};\n\nconst DOWNLOAD_ORDER = {\n    tx: {\n        master:     ['tx_yx', 'tx_ly', 'tx_ly2', 'tx_ht', 'tx_zddyr', 'tx_ikun1', 'tx_ikun2', 'tx_anime'],\n        atmos_plus: ['tx_ly', 'tx_ly2', 'tx_yx', 'tx_ht', 'tx_ikun1', 'tx_ikun2'],\n        atmos:      ['tx_ly', 'tx_ly2', 'tx_yx', 'tx_ht', 'tx_ikun1', 'tx_ikun2', 'tx_anime', 'tx_nki','tx_tang'],\n        jyeffect:   ['tx_ly', 'tx_ly2'],\n        sky:        ['tx_ly', 'tx_ly2'],\n        hires:      ['tx_ly', 'tx_ly2', 'tx_yx', 'tx_ikun1', 'tx_ikun2', 'tx_tang'],\n        flac24bit:  ['tx_ly', 'tx_ly2', 'tx_ht', 'tx_hyw', 'tx_yx', 'tx_ikun1', 'tx_ikun2', 'tx_tang'],\n        flac:       ['tx_ly', 'tx_ly2', 'tx_ht', 'tx_hyw', 'tx_yx', 'tx_ikun1', 'tx_ikun2', 'tx_cy', 'tx_tang', 'tx_nki', 'tx_anime'],\n    },\n    wy: {\n        master:     ['wy_ikun', 'wy_ikun1', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],\n        jymaster:   ['wy_ikun', 'wy_ikun1', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],\n        atmos:      ['wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_ikun', 'wy_ikun1', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],\n        sky:        ['wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', 'wy_cy2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],\n        jyeffect:   ['wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],\n        atmos_plus: ['wy_cy', 'wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_zddyr', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun', 'wy_ikun1', 'wy_ikun2', 'wy_cy2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],\n        hires:      ['wy_cy', 'wy_ikun', 'wy_ikun1', 'wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_hyw', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],\n        flac24bit:  ['wy_cy', 'wy_ikun', 'wy_ikun1', 'wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_hyw', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],\n        flac:       ['wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nx', 'wy_ikun', 'wy_ikun1', 'wy_cy', 'wy_hyw', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', 'wy_gdstudio', 'wy_cy2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],\n    },\n    kg: {\n        master:     ['kg_ht', 'kg_zddyr', 'kg_ikun1', 'kg_ikun2', 'kg_anime'],\n        hires:      ['kg_hyw', 'kg_ht', 'kg_zddyr', 'kg_ikun1', 'kg_ikun2'],\n        atmos:      ['kg_ht', 'kg_ikun1', 'kg_ikun2'],\n        flac24bit:  ['kg_hyw', 'kg_ht', 'kg_zddyr', 'kg_ikun1', 'kg_ikun2'],\n        flac:       ['kg_cy', 'kg_ht', 'kg_zddyr', 'kg_hyw', 'kg_ikun1', 'kg_ikun2', 'kg_anime'],\n    },\n    kw: {\n        master:     ['kw_zx', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun1', 'kw_ikun2'],\n        atmos_plus: ['kw_zx', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun1', 'kw_ikun2'],\n        atmos:      ['kw_zx', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun1', 'kw_ikun2'],\n        hires:      ['kw_car', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun1', 'kw_ikun2'],\n        flac24bit:  ['kw_car', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun1', 'kw_ikun2'],\n        flac:       ['kw_car', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun1', 'kw_ikun2', 'kw_anime'],\n    },\n    mg: {\n        hires:      [ 'mg_wen', 'mg_official', 'mg_sy','mg_zddyr', ],\n        flac24bit:  [ 'mg_wen', 'mg_official', 'mg_sy','mg_zddyr', ],\n        flac:       [ 'mg_wen', 'mg_official', 'mg_sy','mg_zddyr', ],\n    },\n};\n\n// ============ 白名单 ============\nconst PLATFORM_HOSTS = {\n    tx: ['stream.qqmusic.qq.com', 'qqmusic.qq.com', 'bdycdn.cn', 'bdycdn.com', 'tc.qq.com', 'isure6.ptqqmusic.gitv.tv', 'aqqmusic.tc.qq.com', 'ws.stream.qqmusic.qq.com', 'c.y.qq.com'],\n    wy: ['music.126.net', '126.net', 'metingapi.nanorocky.top', 'kuwo.cn', 'kuwo.com', '175.27.166.236'],\n    kg: ['kugou.com', 'bdycdn.cn', 'bdycdn.com', 'kuwo.cn', 'kuwo.com', '175.27.166.236'],\n    kw: ['kuwo.cn', 'kuwo.com', '175.27.166.236'],\n    mg: ['migu.cn', 'freetyst.nf.migu.cn', 'kuwo.cn', 'kuwo.com', '175.27.166.236'],\n};\nfunction hostOk(url, platform) {\n    if (!url || !platform) return false;\n    const hosts = PLATFORM_HOSTS[platform];\n    if (!hosts) return true;\n    const low = String(url).toLowerCase();\n    for (let i = 0; i < hosts.length; i++) if (low.indexOf(hosts[i]) >= 0) return true;\n    return false;\n}\n\n// ============ 严格档格式校验 ============\nfunction suffixOk(url, quality) {\n    const lowUrl = String(url).toLowerCase();\n    \n    if (lowUrl.indexOf('.mflac') >= 0 || lowUrl.indexOf('mgg') >= 0) {\n        return false;\n    }\n\n    const isLossless = STRICT_LEVELS.indexOf(quality) >= 0;\n    if (!isLossless) return true; \n    \n    if (quality === 'atmos' || quality === 'atmos_plus') {\n        if (lowUrl.indexOf('.mp3') >= 0) return false;\n        return true;\n    }\n\n    if (lowUrl.indexOf('.mp3') >= 0 || lowUrl.indexOf('.m4a') >= 0 || lowUrl.indexOf('m800') >= 0) {\n        return false;\n    }\n    return true;\n}\n\nfunction isTrialUrl(url) {\n    const low = String(url || '').toLowerCase();\n    let features = [];\n\n    if (/music\\.163\\.com\\/song\\/media\\/outer\\/url/i.test(low)) features.push('网易云外链');\n    if (/\\/outer\\/url/i.test(low) || /\\/song\\/media\\/outer/i.test(low)) features.push('外链跳转器');\n    if (/fcg_pyq_play/i.test(low)) features.push('非音频网页');\n    if (/\\/rs02[0-9a-z]+\\.mp3/i.test(low)) features.push('QQ铃声截断(RS02)');\n    if (/trial|试听|audition|preview|free.?trial/i.test(low)) features.push('trial关键词');\n    if (/_30\\.(mp3|flac|m4a|aac)|30s\\.(mp3|flac|m4a|aac)|short\\.(mp3|flac|m4a)/i.test(low)) features.push('30s文件');\n    if (/cdn-img\\.gitcode\\.com/i.test(low)) features.push('gitcode假试听');\n\n    return features.length > 0 ? features.join(', ') : null;\n}\n\n// ============ 工具 ============\nfunction log() {\n    if (!LOG_SUBSOURCE) return;\n    try {\n        const a = Array.prototype.slice.call(arguments);\n        console.log.apply(console, a);\n    } catch (e) {}\n}\nfunction isValidUrl(u) { return typeof u === 'string' && /^https?:\\/\\//i.test(u); }\nfunction httpsToHttp(u) { return String(u || '').replace(/^https:\\/\\//i, 'http://'); }\n\nfunction b64Encode(str) {\n    try {\n        const lxBuf = globalThis.lx && globalThis.lx.utils && globalThis.lx.utils.buffer;\n        if (lxBuf && lxBuf.from) return lxBuf.bufToString(lxBuf.from(str, 'utf-8'), 'base64');\n    } catch (e) {}\n    try {\n        if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf-8').toString('base64');\n    } catch (e) {}\n    try { return btoa(unescape(encodeURIComponent(str))); } catch (e) { return ''; }\n}\n\nfunction parseSize(s) {\n    if (!s) return 0;\n    if (typeof s === 'number') return s > 0 ? s : 0;\n    const m = String(s).trim().match(/^([\\d.]+)\\s*([KMGT]?)B?$/i);\n    if (!m) return 0;\n    const n = parseFloat(m[1]);\n    const unit = (m[2] || '').toUpperCase();\n    const mul = { '': 1, K: 1024, M: 1048576, G: 1073741824, T: 1099511627776 }[unit] || 1;\n    return n * mul;\n}\nfunction fmtMB(n) { return (n / 1048576).toFixed(1) + 'M'; }\n\nfunction expectedSize(mi, quality) {\n    if (!mi) return 0;\n    \n    const aliases = {\n        'hires': ['hires', 'flac24bit'],\n        'flac24bit': ['flac24bit', 'hires'],\n        'master': ['master', 'flac24bit'],\n        'atmos': ['atmos', 'flac24bit'],\n        'atmos_plus': ['atmos_plus', 'flac24bit'],\n        'sky': ['sky', 'flac24bit'],\n        'jyeffect': ['jyeffect', 'flac24bit']\n    };\n    const checkKeys = aliases[quality] || [quality];\n\n    if (mi._types) {\n        for (let i = 0; i < checkKeys.length; i++) {\n            const k = checkKeys[i];\n            if (mi._types[k] && mi._types[k].size) {\n                return parseSize(mi._types[k].size);\n            }\n        }\n    }\n\n    if (Array.isArray(mi.types)) {\n        for (let i = 0; i < checkKeys.length; i++) {\n            const k = checkKeys[i];\n            for (let j = 0; j < mi.types.length; j++) {\n                if (mi.types[j].type === k) return parseSize(mi.types[j].size);\n            }\n        }\n    }\n    return 0;\n}\n\nasync function probeUrl(url) {\n    try {\n        const finalRes = await httpRequest(url, {\n            method: 'GET',\n            headers: { 'Range': 'bytes=0-0', 'User-Agent': 'Mozilla/5.0 (Linux; Android 13)' },\n            timeout: SIZE_PROBE_TIMEOUT,\n        });\n\n        const h = (finalRes.headers || {});\n        const cr = String(h['content-range'] || '');\n        const m = cr.match(/\\/(\\d+)/);\n        \n        let size = 0;\n        if (m) size = parseInt(m[1], 10);\n        else if (h['content-length']) size = parseInt(h['content-length'], 10) || 0;\n        \n        return { size: size };\n    } catch (e) { \n        return { size: 0 }; \n    }\n}\n\nfunction httpRequest(url, options) {\n    options = options || { method: 'GET' };\n    return new Promise(function (resolve, reject) {\n        request(url, Object.assign({ timeout: 12000 }, options), function (err, res) {\n            if (err) return reject(new Error('请求错误: ' + err.message));\n            let body = res && res.body;\n            if (typeof body === 'string') {\n                const t = body.trim();\n                if (t.charAt(0) === '{' || t.charAt(0) === '[') { try { body = JSON.parse(t); } catch (e) {} }\n            }\n            resolve({ statusCode: (res && res.statusCode) || 0, headers: (res && res.headers) || {}, body: body });\n        });\n    });\n}\nasync function httpGet(url, params, headers) {\n    let full = url;\n    if (params) {\n        const qs = Object.keys(params).filter(function (k) { return params[k] !== undefined && params[k] !== null; })\n            .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');\n        if (qs) full += (url.indexOf('?') >= 0 ? '&' : '?') + qs;\n    }\n    const opts = { method: 'GET' };\n    if (headers) opts.headers = headers;\n    const res = await httpRequest(full, opts);\n    if (res.statusCode >= 400) throw new Error('HTTP ' + res.statusCode);\n    return res.body;\n}\nasync function httpPost(url, body, headers) {\n    const opts = { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, headers || {}), body: JSON.stringify(body) };\n    const res = await httpRequest(url, opts);\n    if (res.statusCode >= 400) throw new Error('HTTP ' + res.statusCode);\n    return res.body;\n}\nasync function httpPostForm(url, body, headers) {\n    const qs = Object.keys(body).map(function(k) { return encodeURIComponent(k) + '=' + encodeURIComponent(body[k]); }).join('&');\n    const opts = { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/x-www-form-urlencoded' }, headers || {}), body: qs };\n    const res = await httpRequest(url, opts);\n    if (res.statusCode >= 400) throw new Error('HTTP ' + res.statusCode);\n    return res.body;\n}\nfunction pickField(obj, paths) {\n    for (let i = 0; i < paths.length; i++) {\n        const ks = paths[i].split('.');\n        let v = obj;\n        for (let j = 0; j < ks.length; j++) {\n            if (v == null) { v = undefined; break; }\n            const k = ks[j];\n            const m = k.match(/^([^\\[]+)\\[(\\d+)\\]$/);\n            if (m) { const t = v[m[1]]; v = t == null ? undefined : t[parseInt(m[2], 10)]; }\n            else v = v[k];\n        }\n        if (isValidUrl(v)) return httpsToHttp(v);\n    }\n    return null;\n}\nfunction idOf(mi, platform) {\n    if (!mi) return '';\n    let cand = '';\n    if (platform === 'tx') cand = mi.songmid || mi.mid || mi.id || '';\n    else if (platform === 'kg') cand = mi.hash || mi.songmid || String(mi.id || '').replace(/^kg_/, '') || '';\n    else if (platform === 'mg') cand = mi.copyrightId || mi.songmid || mi.id || '';\n    else cand = mi.songmid || mi.id || '';\n    return String(cand).replace(/^(kw_|qq_|wy_|kg_|mg_)/, '');\n}\n\nfunction miguCopyrightId(mi) {\n    if (!mi) return '';\n    if (mi.copyrightId) return String(mi.copyrightId);\n    const raw = String(mi.id || mi.songmid || '').replace(/^mg_/, '');\n    if (raw && /[A-Za-z]/.test(raw)) return raw;\n    return '';\n}\n\nasync function miguInternalId(mi) {\n    const cid = miguCopyrightId(mi);\n    if (cid) {\n        try {\n            const info = await httpGet('http://101.200.224.166/musicfree/index.php',\n                { key: MIGU_KEY, action: 'musicInfo', copyright_id: cid });\n            if (info && info.music && info.music.id) return String(info.music.id);\n        } catch (e) {}\n    }\n    return idOf(mi, 'mg');\n}\n\n// ==================== 星海 Token（服务器签发） ====================\nlet xhTk = '', xhTs = 0, xhPrm = null;\nasync function xhGetTk() {\n    if (xhTk && Date.now() - xhTs < 240000) return xhTk;\n    if (xhPrm) return xhPrm;\n    xhPrm = (async () => {\n        const r = await httpGet('https://yy1.zddyr.top/lx/api/token.php',\n            { device_id: 'lx-online-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4) },\n            { 'User-Agent': 'lx-music', 'X-Client': 'XingHaiMusicSource/v3.2.17 (Android)' });\n        if (!r?.data?.token) throw new Error('token.php 无 token');\n        xhTk = r.data.token; xhTs = Date.now();\n        return xhTk;\n    })().finally(() => { xhPrm = null; });\n    return xhPrm;\n}\n\n// ============ 状态 ============\nconst urlCache = new Map();\nconst sidMap = new Map();\nconst noSourceMap = new Map();\nconst inflight = {};\nconst pending = [];\nlet currentPlayingKey = null;\nconst stats = { play: {}, download: {} };\n\nfunction markNoSource(source, mid) {\n    if (!mid) return;\n    noSourceMap.set(source + ':' + mid, Date.now() + NO_SOURCE_TTL);\n}\nfunction isNoSource(source, mid) {\n    if (!mid) return false;\n    const key = source + ':' + mid;\n    const expire = noSourceMap.get(key);\n    if (!expire) return false;\n    if (Date.now() > expire) { noSourceMap.delete(key); return false; }\n    return true;\n}\n\nfunction scoreKey(sid, quality) { return quality ? (sid + '@' + quality) : sid; }\n\nfunction recOk(action, key, ms) {\n    const s = stats[action];\n    if (!s[key]) s[key] = { ok: 0, fail: 0, ms: 0, n: 0 };\n    const e = s[key];\n    if (e.n >= STATS_LIMIT) { e.ok *= .5; e.fail *= .5; e.ms *= .5; e.n *= .5; } \n    e.ok = e.ok * STATS_DECAY + 1;\n    e.fail *= STATS_DECAY;\n    e.ms = e.ms * STATS_DECAY + (ms || 0);\n    e.n = e.n * STATS_DECAY + 1;\n}\nfunction recFail(action, key) {\n    const s = stats[action];\n    if (!s[key]) s[key] = { ok: 0, fail: 0, ms: 0, n: 0 };\n    const e = s[key];\n    if (e.n >= STATS_LIMIT) { e.ok *= .5; e.fail *= .5; e.ms *= .5; e.n *= .5; }\n    e.fail = e.fail * STATS_DECAY + 1;\n    e.ok *= STATS_DECAY;\n    e.n = e.n * STATS_DECAY + 1;\n}\nfunction sortByScore(action, list, quality) {\n    list.sort(function (a, b) {\n        const sa = stats[action][scoreKey(a, quality)] || stats[action][a];\n        const sb = stats[action][scoreKey(b, quality)] || stats[action][b];\n        if (!sa && !sb) return 0;\n        if (!sa) return -1;\n        if (!sb) return 1;\n        const ra = sa.ok / (sa.ok + sa.fail + 1);\n        const rb = sb.ok / (sb.ok + sb.fail + 1);\n        if (Math.abs(ra - rb) > 0.1) return rb - ra; \n        const msA = sa.n > 0 ? sa.ms / sa.n : Infinity;\n        const msB = sb.n > 0 ? sb.ms / sb.n : Infinity;\n        return msA - msB; \n    });\n    return list;\n}\n\n// ============ 缓存 ============\nfunction buildCacheKey(source, mi, quality) {\n    let id = '';\n    if (source === 'kg') id = (mi && (mi.hash || mi.songmid || String(mi.id || '').replace(/^kg_/, ''))) || '';\n    else if (source === 'mg') id = (mi && (mi.copyrightId || mi.songmid || mi.id)) || '';\n    else id = (mi && (mi.songmid || mi.id || mi.mid)) || '';\n    const title = (mi && (mi.title || mi.name)) || '';\n    const artist = (mi && (mi.artist || mi.singer)) || '';\n    const fb = title + '|' + artist;\n    return source + ':' + (id || fb) + ':' + quality;\n}\nfunction getCachedUrl(key) {\n    const item = urlCache.get(key);\n    if (!item) return null;\n    if (Date.now() > item.expireAt) {\n        urlCache.delete(key);\n        sidMap.delete(String(item.url));\n        return null;\n    }\n    return item.url;\n}\nfunction setCachedUrl(key, url) {\n    if (!isValidUrl(url)) return false;\n    const isPhp = url.toLowerCase().indexOf('.php') >= 0;\nurlCache.set(key, { url: url, expireAt: Date.now() + Math.max(60 * 1000, isPhp ? CACHE_TTL - 15 * 60 * 1000 : CACHE_TTL), ts: Date.now() });\n    if (urlCache.size > CACHE_MAX) {\n        const arr = [];\n        urlCache.forEach(function (v, k) { arr.push([k, v]); });\n        arr.sort(function (a, b) { return a[1].ts - b[1].ts; });\n        for (let i = 0; i < arr.length - CACHE_MAX; i++) {\n            const evicted = urlCache.get(arr[i][0]);\n            if (evicted) sidMap.delete(String(evicted.url));\n            urlCache.delete(arr[i][0]);\n        }\n    }\n    return true;\n}\nfunction cleanupCache() {\n    const now = Date.now();\n    const toDel = [];\n    urlCache.forEach(function (v, k) { if (now > v.expireAt) toDel.push(k); });\n    for (let i = 0; i < toDel.length; i++) {\n        const v = urlCache.get(toDel[i]);\n        if (v) sidMap.delete(String(v.url));\n        urlCache.delete(toDel[i]);\n    }\n    noSourceMap.forEach(function (expire, key) {\n        if (now > expire) noSourceMap.delete(key);\n    });\n}\n\n// ============ inflight / pending ============\nfunction isPendingExpired(e) { return Date.now() - e.pendingTs >= PENDING_MAX_AGE; }\nfunction cleanupExpiredPending() {\n    for (let i = pending.length - 1; i >= 0; i--) {\n        if (isPendingExpired(pending[i])) {\n            const e = pending.splice(i, 1)[0];\n            if (e.reject) e.reject(new Error('pending timeout'));\n        }\n    }\n}\nfunction pumpPendingToInflight() {\n    cleanupExpiredPending();\n    while (Object.keys(inflight).length < INFLIGHT_MAX && pending.length > 0) {\n        const e = pending.shift();\n        if (isPendingExpired(e)) { if (e.reject) e.reject(new Error('pending timeout')); continue; }\n        startInflight(e);\n    }\n}\nfunction startInflight(entry) {\n    entry.ts = Date.now();\n    inflight[entry.id] = entry;\n    (async function () {\n        let url = null;\n        try { url = await fetchUrlBySource(entry.source, entry.musicInfo, entry.quality); }\n        catch (e) { log('  ⛔ 获取失败 | ' + entry.id + ' | ' + e.message); }\n        if (isValidUrl(url)) {\n            setCachedUrl(entry.key, url);\n            log('  ✅ 获取成功 | ' + entry.id);\n            if (entry.resolve) entry.resolve(url);\n        } else {\n            if (entry.reject) entry.reject(new Error('音源返回了无效的播放地址'));\n        }\n        if (inflight[entry.id] === entry) delete inflight[entry.id];\n        pumpPendingToInflight();\n    })();\n}\nfunction evictOldestInflight(protectId) {\n    while (Object.keys(inflight).length >= INFLIGHT_MAX) {\n        let oid = null, ots = Infinity;\n        for (const id in inflight) {\n            if (id === protectId || id === currentPlayingKey) continue;\n            if (inflight[id].ts < ots) { ots = inflight[id].ts; oid = id; }\n        }\n        if (!oid) break;\n        const e = inflight[oid]; e.pendingTs = Date.now(); delete inflight[oid];\n        if (pending.length >= PENDING_MAX) { const d = pending.shift(); if (d.reject) d.reject(new Error('pending overflow')); }\n        pending.push(e);\n    }\n}\nasync function getOrFetchUrl(source, mi, quality) {\n    const key = buildCacheKey(source, mi, quality);\n    currentPlayingKey = key;\n\n    const c = getCachedUrl(key);\n    if (c) {\n        log('  💾 命中缓存 | ' + key);\n        return Promise.resolve({ _url: c, _fromCache: true });\n    }\n\n    for (const id in inflight) {\n        if (inflight[id].key === key) {\n            return inflight[id].promise.then(function (u) { return { _url: u, _fromCache: false }; });\n        }\n    }\n    for (let i = 0; i < pending.length; i++) {\n        if (pending[i].key === key) {\n            const e = pending.splice(i, 1)[0];\n            if (isPendingExpired(e)) { if (e.reject) e.reject(new Error('pending timeout')); break; }\n            if (Object.keys(inflight).length >= INFLIGHT_MAX) evictOldestInflight(key);\n            startInflight(e);\n            return e.promise.then(function (u) { return { _url: u, _fromCache: false }; });\n        }\n    }\n    cleanupExpiredPending();\n    let rp, rf;\n    const promise = new Promise(function (res, rej) { rp = res; rf = rej; });\n    const entry = { id: key, key: key, source: source, musicInfo: mi, quality: quality, promise: promise, resolve: rp, reject: rf, ts: 0, pendingTs: 0 };\n    if (Object.keys(inflight).length >= INFLIGHT_MAX) evictOldestInflight(key);\n    startInflight(entry);\n    return promise.then(function (u) { return { _url: u, _fromCache: false }; });\n}\n\n// ============ ikun 子源 ============\nasync function ikun_common(mi, source, q, useKey) {\n    const id = idOf(mi, source);\n    const headers = { 'User-Agent': 'lx-music-desktop/2.10.1' };\n    if (useKey) headers['X-Api-Key'] = IKUN_KEY;\n    const r = await httpPost('https://c.wwwweb.top/music/url', { source: source, musicId: id, quality: q }, headers);\n    if (!r || r.code !== 200) throw new Error('ikun获取URL失败');\n    if (!isValidUrl(r.url)) throw new Error('ikun无URL');\n    return httpsToHttp(r.url);\n}\nasync function tx_ikun1(mi, q) { return ikun_common(mi, 'tx', q, true); }\nasync function wy_ikun(mi, q) { return ikun_common(mi, 'wy', q, false); }\nasync function wy_ikun1(mi, q) { return ikun_common(mi, 'wy', q, true); }\nasync function kg_ikun1(mi, q) { return ikun_common(mi, 'kg', q, true); }\nasync function kw_ikun(mi, q) { return ikun_common(mi, 'kw', q, false); }\nasync function kw_ikun1(mi, q) { return ikun_common(mi, 'kw', q, true); }\n\nconst IKUN2_QUALITY = {\n    tx: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],\n    wy: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master', 'jymaster'], \n    kg: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master'],\n    kw: ['128k', '320k', 'flac', 'flac24bit', 'hires'],\n};\nasync function ikun2_common(mi, source, q) {\n    const supported = IKUN2_QUALITY[source];\n    if (!supported || supported.indexOf(q) < 0) throw new Error('ikun2不支持 ' + q);\n    const id = idOf(mi, source);\n    if (!id) throw new Error('ikun2缺ID');\n    const r = await httpPost('https://c.wwwweb.top/music/url',\n        { source: source, musicId: id, quality: q },\n        { 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': IKUN_KEY2 });\n    if (!r || r.code !== 200) throw new Error('ikun2获取URL失败');\n    if (!isValidUrl(r.url)) throw new Error('ikun2无URL');\n    return httpsToHttp(r.url);\n}\nasync function tx_ikun2(mi, q) { return ikun2_common(mi, 'tx', q); }\nasync function wy_ikun2(mi, q) { return ikun2_common(mi, 'wy', q); }\nasync function kg_ikun2(mi, q) { return ikun2_common(mi, 'kg', q); }\nasync function kw_ikun2(mi, q) { return ikun2_common(mi, 'kw', q); }\n\n// ============ anime 子源 ============\nasync function tx_anime(mi, q) {\n    const mid = idOf(mi, 'tx');\n    if (!mid) throw new Error('anime缺mid');\n    const map = { '128k': '128k', '320k': '192k', 'flac': 'flac', 'master': 'master', 'atmos': '320k' };\n    const r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'tx', musicId: mid, quality: map[q] || q }, { 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': '' });\n    if (!r || r.code !== 200) throw new Error('anime获取URL失败');\n    if (!isValidUrl(r.url)) throw new Error('anime无URL');\n    return httpsToHttp(r.url);\n}\nasync function wy_anime(mi, q) {\n    const id = idOf(mi, 'wy');\n    if (!id) throw new Error('anime缺id');\n    const map = { '128k': '128k' };\n    const r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'wy', musicId: id, quality: map[q] || q }, { 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': '' });\n    if (!r || r.code !== 200) throw new Error('anime获取URL失败');\n    if (!isValidUrl(r.url)) throw new Error('anime无URL');\n    return httpsToHttp(r.url);\n}\nasync function kg_anime(mi, q) {\n    const hash = idOf(mi, 'kg');\n    if (!hash) throw new Error('anime缺hash');\n    const map = { '128k': '128k', '320k': '320k', 'flac': 'flac', 'master': 'master' };\n    const r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'kg', musicId: hash, quality: map[q] || q }, { 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': '' });\n    if (!r || r.code !== 200) throw new Error('anime获取URL失败');\n    if (!isValidUrl(r.url)) throw new Error('anime无URL');\n    return httpsToHttp(r.url);\n}\nasync function kw_anime(mi, q) {\n    const rid = idOf(mi, 'kw');\n    if (!rid) throw new Error('anime缺rid');\n    const map = { '128k': '128k', '320k': '192k', 'flac': 'flac' };\n    const r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'kw', musicId: rid, quality: map[q] || q }, { 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': '' });\n    if (!r || r.code !== 200) throw new Error('anime获取URL失败');\n    if (!isValidUrl(r.url)) throw new Error('anime无URL');\n    return httpsToHttp(r.url);\n}\n\n// ============ QQ 子源 ============\nasync function qq_cy(mi, q) {\n    const mid = idOf(mi, 'tx');\n    if (isNoSource('tx_cy', mid)) throw new Error('迟言已标记无源');\n    const map = { '128k': 'm4a', '320k': '320k', 'flac': 'flac', 'flac24bit': 'flac' };\n    const r = await httpGet('https://cyapi.top/API/qq_music.php', { apikey: CHIYAN_KEY, type: 'json', mid: mid, quality: map[q] || '320k' });\n    if (!r || !isValidUrl(r.url)) {\n        markNoSource('tx_cy', mid);\n        throw new Error('迟言无URL');\n    }\n    if (!/stream\\.qqmusic\\.qq\\.com/i.test(r.url)) {\n        markNoSource('tx_cy', mid);\n        throw new Error('迟言假链接');\n    }\n    return httpsToHttp(r.url);\n}\nasync function qq_xhs(mi) {\n    const mid = idOf(mi, 'tx');\n    const r = await httpGet('https://api.xunhuisi.store/API/QQMusic/Song.php', { id: mid, quality: 'high', type: 'json' });\n    if (!r || !isValidUrl(r.music_url)) throw new Error('巡回寺无URL');\n    return httpsToHttp(r.music_url);\n}\nasync function qq_hyw(mi, q) {\n    const mid = idOf(mi, 'tx');\n    const r = await httpGet('http://103.79.184.97/api/music/url', { source: 'tx', songId: mid, quality: q, key: HYW_KEY }, { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': HYW_KEY });\n    const u = pickField(r, ['url', 'data.url']);\n    if (!u) throw new Error('HYW无URL');\n    return u;\n}\nasync function qq_tang(mi, q) {\n    const mid = idOf(mi, 'tx');\n    const r = await httpGet('https://tang.api.s01s.cn/music_open_api.php', { mid: mid });\n    if (!r || typeof r !== 'object') throw new Error('tang无响应');\n\n    const map = {\n        'master':     'song_play_url_sq',      \n        'jymaster':   'song_play_url_sq',     \n        'atmos_plus': 'song_play_url_pq',      \n        'atmos':      'song_play_url_pq',      \n        'jyeffect':   'song_play_url_pq',      \n        'sky':        'song_play_url_pq',      \n        'flac24bit':  'song_play_url_sq',      \n        'hires':      'song_play_url_sq',     \n        'flac':       'song_play_url_sq',     \n        '320k':       'song_play_url_hq',     \n        '128k':       'song_play_url_standard' \n    };\n\n    const field = map.hasOwnProperty(q) ? map[q] : 'song_play_url_sq';\n\n    if (r[field] && typeof r[field] === 'string' && r[field].trim()) {\n        return httpsToHttp(r[field].trim());\n    }\n    \n    throw new Error('tang无 ' + q + ' 链接');\n}\nasync function qq_ht(mi, q) {\n    const mid = idOf(mi, 'tx');\n    const map = { master: 'jymaster', atmos_plus: '2999', atmos: 'jyeffect', flac: 'lossless', flac24bit: 'lossless', '320k': 'exhigh', '128k': 'standard' };\n    const r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url', { source: 'tx', rid: mid, level: map[q] || 'exhigh' }, { 'User-Agent': 'Mozilla/5.0' });\n    const u = pickField(r, ['data.url']);\n    if (!u) throw new Error('长青海棠无URL');\n    return u;\n}\nasync function qq_nki(mi, q) {\n    const mid = idOf(mi, 'tx');\n    if (!mid) throw new Error('西瓜糖缺mid');\n    \n    const r = await httpGet('https://api.nki.pw/API/music_open_api.php', { apikey: NKI_KEY, mid: mid, json: 1 });\n    if (!r) throw new Error('西瓜糖无响应');\n\n    const map = {\n    'hires': 'song_play_url_accom',\n    'flac24bit': 'song_play_url_accom',\n    'atmos': 'song_play_url_pq',\n    'flac': 'song_play_url_sq',\n    '320k': 'song_play_url_hq',\n    '128k': 'song_play_url_standard'\n};\n    const field = map[q];\n    if (!field) throw new Error('西瓜糖不支持 ' + q);\n\n    const u = r[field];\n    if (!isValidUrl(u)) throw new Error('西瓜糖无 ' + q + ' 链接');\n    \n    return httpsToHttp(u);\n}\nasync function qq_yx(mi, q) {\n    const title = (mi && (mi.title || mi.name)) || '';\n    if (!title) throw new Error('云汐缺歌名');\n\n    const wantMid = idOf(mi, 'tx');\n    const singer = (mi && (mi.artist || mi.singer)) || '';\n    const mainSinger = singer.split(/[\\/&、,，]/)[0].trim();\n    const kw = mainSinger ? (title + ' ' + mainSinger) : title;\n\n    const map = { \n        '128k': '1', '192k': '1', '320k': '1', \n        'flac': '4', 'flac24bit': '4', \n        'master': '5', 'jymaster': '5', 'hires': '5', \n        'atmos_plus': '7', 'atmos': '1' \n    };\n    const type = map[q] || '1';\n\n    log('  [yx] ▶ 云汐双路并发 | 目标 mid=' + wantMid + ' | kw=\"' + kw + '\" | type=' + type);\n\n    const pFast = httpGet('https://a.aa.cab/qq.music', {\n        msg: kw, num: 1, n: 1, type: type, html: 'true'\n    }).catch(e => { return null; });\n\n    const pList = httpGet('https://a.aa.cab/qq.music', {\n        msg: kw, num: 10, type: type, html: 'true'\n    }).catch(e => { return null; });\n\n    function isMatch(item) {\n        if (!item) return false;\n        const rTitle = String(item.song || '').trim().toLowerCase();\n        const rSinger = String(item.singer || '').trim().toLowerCase();\n        const wTitle = title.trim().toLowerCase();\n        const wSinger = mainSinger.toLowerCase();\n\n        const titleMatch = (rTitle === wTitle);\n        const singerMatch = !wSinger || rSinger.indexOf(wSinger) >= 0 || wSinger.indexOf(rSinger) >= 0;\n        return titleMatch && singerMatch;\n    }\n\n    let fallbackUrl = null;\n\n    try {\n        const r1 = await pFast;\n        const item = r1 && r1.data && (Array.isArray(r1.data) ? r1.data[0] : r1.data);\n        if (item) {\n            const u = pickField(r1, ['data.music', 'data.data.music', 'music', 'playUrl', 'url', 'data.url']);\n            if (u) fallbackUrl = u; \n            if (isMatch(item)) {\n                log('  [yx] 🎯 极速命中 | ' + item.song + ' - ' + item.singer);\n                if (fallbackUrl) return fallbackUrl;\n            }\n        }\n    } catch (e) { log('  [yx] ⚠️ 极速错误: ' + e.message); }\n\n    let list = [];\n    try {\n        const r2 = await pList;\n        if (r2 && Array.isArray(r2.data)) list = r2.data;\n        else if (r2 && r2.data && r2.data.mid) list = [r2.data];\n        else if (r2 && Array.isArray(r2.data.list)) list = r2.data.list;\n    } catch (e) { log('  [yx] ⚠️ 列表错误: ' + e.message); }\n\n    let hit = null;\n    if (list.length > 0) {\n        if (wantMid) {\n            for (let i = 0; i < list.length; i++) {\n                if (String(list[i].mid) === String(wantMid)) {\n                    hit = list[i];\n                    log('  [yx] 🎯 列表命中 MID | n=' + hit.num);\n                    break;\n                }\n            }\n        }\n        if (!hit) {\n            for (let i = 0; i < list.length; i++) {\n                if (isMatch(list[i])) {\n                    hit = list[i];\n                    log('  [yx] 🎯 列表模糊命中 | ' + hit.song + ' | n=' + hit.num);\n                    break;\n                }\n            }\n        }\n        if (!hit) {\n            hit = list[0];\n            log('  [yx] ⚠️ 强行兜底取第 1 首 | ' + hit.song + ' | n=' + hit.num);\n        }\n    }\n\n    if (hit) {\n        try {\n            const targetNum = hit.num;\n            const r3 = await httpGet('https://a.aa.cab/qq.music', {\n                msg: kw, num: targetNum, n: targetNum, type: type, html: 'true'\n            });\n            const u = pickField(r3, ['data.music', 'data.data.music', 'music', 'playUrl', 'url', 'data.url']);\n            if (u) {\n                log('  [yx] ✅ 列表取链成功 (num=' + targetNum + ', n=' + targetNum + ')');\n                return u;\n            }\n        } catch (e) { log('  [yx] ⚠️ 列表取链失败: ' + e.message); }\n    }\n\n    if (fallbackUrl) {\n        log('  [yx] 🚑 兜底使用极速备用链接');\n        return fallbackUrl;\n    }\n\n    throw new Error('云汐彻底无源');\n}\nasync function qq_zddyr(mi, q) {\n    const mid = idOf(mi, 'tx');\n    const map = { master: 'master', hires: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };\n    const quality = map[q] || '320k';\n\n    const token = await xhGetTk();\n\n    const r = await httpGet('https://yy1.zddyr.top/lx/api/',\n        { source: 'tx', songmid: mid, quality: quality },\n        { 'X-Token': token, 'X-Client': 'XingHaiMusicSource/v3.2.17 (Android)', 'User-Agent': 'lx-music' });\n    const u = pickField(r, ['url', 'data.url']);\n    if (!u) throw new Error('星海(tx)无URL: ' + ((r && r.msg) || ''));\n    return u;\n}\n\nasync function tx_ly(mi, q) {\n    const mid = idOf(mi, 'tx');\n    const map = { '128k': '4', '320k': '8', flac: '10', flac24bit: '10', hires: '10', atmos: '12', master: '16' };\n    const quality = map[q] || '8';\n\n    const url = `https://api.vkeys.cn/v2/music/tencent/geturl?mid=${mid}&quality=${quality}`;\n    const r = await httpGet(url);\n    \n    if (!r || r.code !== 200 || !r.data || !r.data.url) {\n        throw new Error('落月无URL');\n    }\n\n    const qualityStr = r.data.quality || '';\n    if (qualityStr.indexOf('试听') >= 0) {\n        throw new Error('落月返回了试听片段');\n    }\n\n    return httpsToHttp(r.data.url);\n}\n\nasync function tx_ly2(mi, q) {\n    const mid = idOf(mi, 'tx');\n    if (!mid) throw new Error('落月缺 mid');\n\n    const map = { \n        'master': '14',\n        'jymaster': '14',\n        'atmos_plus': '16',\n        'atmos': '13',\n        'hires': '10',\n        'flac24bit': '10',\n        'flac': '10',\n        '320k': '8',\n        '128k': '4'\n    };\n    \n    const quality = map[q];\n    if (!quality) throw new Error('落月不支持该档位');\n\n    const url = `https://api.vkeys.cn/music/tencent/song/link?mid=${mid}&quality=${quality}`;\n    const r = await httpGet(url);\n    \n    if (!r || r.code !== 0 || !r.data || !r.data.url) {\n        throw new Error('落月无源');\n    }\n\n    return httpsToHttp(r.data.url);\n}\n\nasync function tx_lzm(mi, q) {\n    const id = idOf(mi, 'tx');\n    if (!id) throw new Error('明明缺ID');\n    const r = await httpPostForm('https://music.lzmhhh.com/api/music/url', { id: id, type: 'qq' }, { 'Referer': 'https://music.lzmhhh.com/' });\n    const u = pickField(r, ['url', 'data.url', 'data']);\n    if (!u) throw new Error('明明无URL');\n    return u;\n}\n\n// ============ 网易云 子源 ============\nasync function wy_cy(mi, q) {\n    const id = idOf(mi, 'wy');\n    const map = { \n        master: 'jymaster', \n        jymaster: 'jymaster',\n        atmos: 'hires', \n        atmos_plus: 'lossless', \n        sky: 'lossless',\n        jyeffect: 'lossless',\n        hires: 'hires', \n        flac24bit: 'hires', \n        flac: 'lossless', \n        '320k': 'exhigh', \n        '128k': 'standard' \n    };\n    const r = await httpGet('https://www.cunyuapi.top/163music_play', { id: id, quality: map[q] || 'exhigh', api_token: CUNYU_TOKEN });\n    const u = r && r.song_file_url;\n    if (!isValidUrl(u)) throw new Error('存雨无URL');\n    return httpsToHttp(u);\n}\n\nasync function wy_xt(mi, q) {\n    const id = idOf(mi, 'wy');\n    if (!id || !/^\\d+$/.test(id)) throw new Error('xt: 缺少有效数字 ID');\n\n    const map = {\n        '128k': 1,\n        '320k': 2,\n        'flac': 3,\n        'flac24bit': 4,\n        'hires': 4,\n        'atmos': 5,\n        'atmos_plus': 5,\n        'master': 7,\n        'jymaster': 7\n    };\n    const yz = map[q] || 7;\n\n    const url = `https://api.s0o1.com/API/wyy_music/?id=${id}&yz=${yz}`;\n    const res = await httpGet(url); \n    \n    if (!res || !res.data || !res.data.url) {\n        throw new Error('xt 接口未返回 URL');\n    }\n    return res.data.url.replace(/^https:\\/\\//i, 'http://');\n}\n\nasync function wy_xtv2(mi, q) {\n    const id = idOf(mi, 'wy');\n    if (!id || !/^\\d+$/.test(id)) throw new Error('xtv2: 缺少有效数字 ID');\n\n    const map = {\n        '128k': 'standard',\n        '320k': 'exhigh',\n        'flac': 'lossless',\n        'flac24bit': 'hires',\n        'hires': 'hires',\n        'atmos': 'jyeffect',\n        'atmos_plus': 'jyeffect',\n        'master': 'jymaster',\n        'jymaster': 'jymaster'\n    };\n    const level = map[q] || 'lossless';\n\n    const url = `https://api.s0o1.com/API/wyy_v2/?action=song&url=${id}&level=${level}&type=json`;\n    const res = await httpGet(url); \n    \n    if (!res || res.status !== 200 || !res.data || !res.data.url) {\n        throw new Error('xtv2 接口未返回 URL');\n    }\n    return res.data.url.replace(/^https:\\/\\//i, 'http://');\n}\n\nasync function wy_nx(mi, q) {\n    const id = idOf(mi, 'wy');\n    const map = { \n        master: 'jymaster', \n        jymaster: 'jymaster', \n        atmos: 'jyeffect', \n        atmos_plus: 'lossless', \n        sky: 'lossless',\n        jyeffect: 'lossless',\n        hires: 'hires', \n        flac24bit: 'hires', \n        flac: 'lossless', \n        '320k': 'exhigh', \n        '128k': 'standard' \n    };\n    const r = await httpGet('https://mcp.nianxinxz.com/share/ceshi/wy.php', { id: id, level: map[q] || 'exhigh' });\n    if (!r || r.code !== 200) throw new Error('念心无数据');\n    if (!isValidUrl(r.url)) throw new Error('念心无URL');\n    return httpsToHttp(r.url);\n}\n\nasync function wy_cy2(mi, q) {\n    const id = idOf(mi, 'wy');\n    if (!id) throw new Error('迟言缺ID');\n    \n    const songName = (mi && (mi.title || mi.name)) || '';\n    const singerName = (mi && (mi.artist || mi.singer)) || '';\n    const msg = `${songName} ${singerName}`.trim();\n    if (!msg) throw new Error('迟言缺搜索词');\n\n    const searchData = await httpGet('https://cyapi.top/API/netease.php', {\n        apikey: CHIYAN_KEY, msg: msg, type: 'json'\n    });\n    const list = searchData && searchData.list ? searchData.list : [];\n    if (!list.length) throw new Error('迟言搜索无结果');\n\n    let targetN = 1;\n    let idIndex = list.findIndex(item => String(item.id) === String(id));\n    if (idIndex !== -1) {\n        targetN = idIndex + 1;\n    } else {\n        for (let i = 0; i < list.length; i++) {\n            if ((list[i].name || '').includes(songName) && (list[i].artists || '').includes(singerName)) {\n                targetN = i + 1; break;\n            }\n        }\n    }\n\n    const data = await httpGet('https://cyapi.top/API/netease.php', {\n        apikey: CHIYAN_KEY, msg: msg, n: String(targetN), type: 'json'\n    });\n    if (!data || !isValidUrl(data.url)) {\n        throw new Error('迟言无URL');\n    }\n    return httpsToHttp(data.url);\n}\n\nasync function wy_ht(mi, q) {\n    const id = idOf(mi, 'wy');\n    const map = { \n        master: 'jymaster', \n        jymaster: 'jymaster', \n        atmos: 'jyeffect', \n        atmos_plus: 'lossless', \n        sky: 'lossless',\n        jyeffect: 'lossless',\n        hires: 'hires', \n        flac24bit: 'hires', \n        flac: 'lossless', \n        '320k': 'exhigh', \n        '128k': 'standard' \n    };\n    const r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url', { source: 'wy', rid: id, level: map[q] || 'exhigh' }, { 'User-Agent': 'Mozilla/5.0' });\n    const u = pickField(r, ['data.url']);\n    if (!u) throw new Error('长青海棠无URL');\n    return u;\n}\nasync function wy_ht2(mi, q) {\n    const id = idOf(mi, 'wy');\n    const map = { \n        'master':     'jymaster', \n        'jymaster':   'jymaster',\n        'atmos':      'sky', \n        'atmos_plus': 'lossless', \n        'sky':        'sky',\n        'jyeffect':   'jyeffect',\n        'hires':      'hires', \n        'flac24bit':  'hires',\n        'flac':       'lossless', \n        '320k':       'exhigh', \n        '128k':       'standard' \n    };\n    const level = map[q];\n    if (!level) throw new Error('海棠(net)不支持 ' + q);\n\n    const r = await httpGet('https://musicapi.haitangw.net/music/wy_song_kw.php', \n        { type: 'json', id: id, level: level });\n    \n    const u = r?.data?.url;\n    if (!isValidUrl(u)) throw new Error('海棠(net)无URL');\n    return httpsToHttp(u);\n}\nasync function wy_ht3(mi, q) {\n    const id = idOf(mi, 'wy');\n    const map = { \n        'master':     'jymaster', \n        'jymaster':   'jymaster',\n        'atmos':      'sky', \n        'atmos_plus': 'lossless', \n        'sky':        'sky',\n        'jyeffect':   'jyeffect',\n        'hires':      'hires', \n        'flac24bit':  'hires',\n        'flac':       'lossless', \n        '320k':       'exhigh', \n        '128k':       'standard' \n    };\n    const level = map[q];\n    if (!level) throw new Error('海棠(cc)不支持 ' + q);\n\n    const r = await httpGet('https://music.haitangw.cc/music/wy_song_kw.php', \n        { type: 'json', id: id, level: level });\n    \n    const u = r?.data?.url;\n    if (!isValidUrl(u)) throw new Error('海棠(cc)无URL');\n    return httpsToHttp(u);\n}\nasync function wy_hyw(mi, q) {\n    const id = idOf(mi, 'wy');\n    const r = await httpGet('http://103.79.184.97/api/music/url', { platform: 'wy', songId: id, quality: q, key: HYW_KEY }, { 'User-Agent': 'lx-music-mobile/2.0.0', 'X-Card-Key': HYW_KEY });\n    const u = pickField(r, ['url', 'data.url', 'data']);\n    if (!u) throw new Error('HYW无URL');\n    return u;\n}\nasync function wy_zddyr(mi, q) {\n    const id = idOf(mi, 'wy');\n    const map = { hires: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };\n    const quality = map[q];\n    if (!quality) throw new Error('星海(wy)不支持 ' + q);\n\n    const token = await xhGetTk();\n\n    const r = await httpGet('https://yy1.zddyr.top/lx/api/',\n        { source: 'wy', songmid: id, quality: quality },\n        { 'X-Token': token, 'X-Client': 'XingHaiMusicSource/v3.2.17 (Android)', 'User-Agent': 'lx-music' });\n    const u = pickField(r, ['url', 'data.url']);\n    if (!u) throw new Error('星海(wy)无URL');\n    return u;\n}\nasync function wy_qgg(mi, q) {\n    const id = idOf(mi, 'wy');\n    const map = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' };\n    const level = map[q];\n    if (!level) throw new Error('芩鬼鬼不支持 ' + q);\n    const r = await httpGet('https://api.cenguigui.cn/api/netease/music_v1.php',\n        { id: id, type: 'json', level: level });\n    const u = pickField(r, ['data.url']);\n    if (!u) throw new Error('芩鬼鬼无URL');\n    return u;\n}\nasync function wy_nanorocky(mi, q) {\n    const id = idOf(mi, 'wy');\n    const map = { \n        '128k': '128', '320k': '320', flac: '999', flac24bit: '999',\n        hires: '1999', atmos: '2999', master: '9999' \n    };\n    const br = map[q] || '320';\n    const url = `https://metingapi.nanorocky.top/?server=netease&type=url&br=${br}&id=${id}`;\n\n    return new Promise((resolve, reject) => {\n        httpRequest(url, { \n            method: 'GET', timeout: 8000, \n            headers: { 'Range': 'bytes=0-10', 'User-Agent': 'Mozilla/5.0' } \n        }, (err, res) => {\n            if (err) return resolve(url);\n            if (res.statusCode === 200 || res.statusCode === 206) return resolve(url);\n            reject(new Error('nanorocky状态码异常: ' + res.statusCode));\n        });\n    });\n}\n\nasync function wy_bugpk(mi, q) {\n    const id = idOf(mi, 'wy');\n    const map = { \n        master: 'jymaster', \n        atmos: 'sky', \n        hires: 'hires', \n        flac24bit: 'lossless', \n        flac: 'lossless', \n        '320k': 'exhigh', \n        '128k': 'standard' \n    };\n    const level = map[q] || 'standard';\n    \n    const res = await httpRequest(`https://api.bugpk.com/api/163_music?type=json&ids=${id}&level=${level}`, { \n        method: 'GET', \n        timeout: 15000 \n    });\n    \n    if (res.body && res.body.status === 200 && res.body.url) {\n        return httpsToHttp(res.body.url);\n    }\n    throw new Error('BugPk无有效URL');\n}\n\nasync function wy_gdstudio(mi, q) {\n    const id = idOf(mi, 'wy');\n    if (!id) throw new Error('gdstudio缺ID');\n\n    const map = {\n        '128k': 128,\n        '320k': 320,\n        flac: 1411,\n    };\n    const br = map[q] || 1411;\n\n    const base = {\n        use_xbridge3: 'true', loader_name: 'forest', need_sec_link: '1',\n        sec_link_scene: 'im', theme: 'light',\n        types: 'url', source: 'netease', id: id\n    };\n    const API = 'https://music-api.gdstudio.xyz/api.php';\n\n    async function call(b) {\n        const r = await httpGet(API, Object.assign({ br: b }, base));\n        if (!r || !isValidUrl(r.url)) throw new Error('gdstudio无URL');\n        return r.url;\n    }\n\n    try { return await call(br); } catch (e) {\n        await new Promise(function (res) { setTimeout(res, 1200); });\n        try { return await call(br); } catch (e2) {\n            if (br !== 320) { try { return await call(320); } catch (e3) {} }\n            if (br !== 128) { try { return await call(128); } catch (e4) {} }\n            throw new Error('gdstudio失败');\n        }\n    }\n}\n\nasync function wy_leiz(mi, q) {\n    const id = idOf(mi, 'wy');\n    const map = {\n        'master': 'jymaster', 'jymaster': 'jymaster',\n        'atmos_plus': 'jyeffect', 'atmos': 'jyeffect', \n        'sky': 'sky', 'jyeffect': 'jyeffect',\n        'flac24bit': 'hires', 'hires': 'hires',\n        'flac': 'lossless', '320k': 'exhigh', '128k': 'standard'\n    };\n    const level = map[q];\n    if (!level) throw new Error('LeiZ不支持');\n    \n    const jumpUrl = `https://api.bileizhen.top/api/netease?id=${id}&level=${level}`;\n    \n    return new Promise((resolve, reject) => {\n        request(jumpUrl, {\n            method: 'GET',\n            headers: { 'Range': 'bytes=0-0', 'User-Agent': 'Mozilla/5.0' },\n            timeout: 4000\n        }, function(err, res) {\n            if (err || !res || !res.url || res.url === jumpUrl) {\n                return reject(new Error('LeiZ无URL'));\n            }\n            resolve(res.url);\n        });\n    });\n}\n\nasync function wy_kangqi(mi, q) {\n    const id = idOf(mi, 'wy');\n    const map = {\n        'master': 'jymaster', 'jymaster': 'jymaster',\n        'atmos_plus': 'lossless', 'atmos': 'jyeffect', \n        'sky': 'sky', 'jyeffect': 'jyeffect',\n        'flac24bit': 'hires', 'hires': 'hires',\n        'flac': 'lossless', '320k': 'exhigh', '128k': 'standard'\n    };\n    const level = map[q];\n    if (!level) throw new Error('KangQi不支持');\n    const r = await httpGet('https://ncm.kangqiovo.com/Song_V1', { id, level, type: 'json' });\n    const u = pickField(r, ['url', 'data.url']);\n    if (!u) throw new Error('KangQi无URL');\n    return u;\n}\n\nasync function wy_yutang(mi, q) {\n    const id = idOf(mi, 'wy');\n    const map = {\n        'flac24bit': 'hires', 'hires': 'hires',\n        'flac': 'lossless', '320k': 'exhigh', '128k': 'standard'\n    };\n    const level = map[q];\n    if (!level) throw new Error('雨棠小屋不支持');\n    const r = await httpGet('https://api.yutangxiaowu.cn/api/music/Song_V1', { url: id, level, type: 'json' });\n    const u = pickField(r, ['url', 'data.url']);\n    if (!u) throw new Error('雨棠小屋无URL');\n    return u;\n}\n\nasync function wy_lzm(mi, q) {\n    const id = idOf(mi, 'wy');\n    if (!id) throw new Error('明明音乐缺ID');\n    const r = await httpPostForm('https://music.lzmhhh.com/api/music/url', { id: id, type: 'wy' }, { 'Referer': 'https://music.lzmhhh.com/' });\n    const u = pickField(r, ['url', 'data.url', 'data']);\n    if (!u) throw new Error('明明音乐无URL');\n    return u;\n}\n\n// ============ 酷狗 子源 ============\nasync function kg_cy(mi, q) {\n    const hash = idOf(mi, 'kg');\n    if (!hash) throw new Error('迟言缺 hash');\n    const map = { '128k': '128', '320k': '320', flac: 'flac' };\n    const quality = map[q] || '320';\n    const r = await httpGet('https://cyapi.top/API/kugou_music.php', { apikey: CHIYAN_KEY, id: hash, quality: quality });\n    const url = r && r.data && r.data.url;\n    if (!isValidUrl(url)) throw new Error('迟言无URL');\n    return httpsToHttp(url);\n}\nasync function kg_ht(mi, q) {\n    const hash = idOf(mi, 'kg');\n    const map = { master: 'master', jymaster: 'jymaster', hires: 'hires', atmos: 'atmos', flac24bit: 'flac24bit', flac: 'lossless', '320k': '320k', '128k': '128k' };\n    const level = map[q] || '320k';\n    const r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url',\n        { source: 'kg', rid: hash, level: level },\n        { 'User-Agent': 'Mozilla/5.0' });\n    const u = pickField(r, ['data.url']);\n    if (!u) throw new Error('长青海棠无URL');\n    return u;\n}\nasync function kg_zddyr(mi, q) {\n    const hash = idOf(mi, 'kg');\n    const map = { master: 'master', hires: 'hires', flac24bit: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };\n    const quality = map[q] || '320k';\n\n    const token = await xhGetTk();\n\n    const r = await httpGet('https://yy1.zddyr.top/lx/api/',\n        { source: 'kg', mainHash: hash, quality: quality },\n        { 'X-Token': token, 'X-Client': 'XingHaiMusicSource/v3.2.17 (Android)', 'User-Agent': 'lx-music' });\n    if (!r || !isValidUrl(r.url)) throw new Error('星海无URL');\n    return httpsToHttp(r.url);\n}\nasync function kg_hyw(mi, q) {\n    const hash = idOf(mi, 'kg');\n    const map = { master: 'master', hires: 'hires', flac24bit: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };\n    const quality = map[q] || '320k';\n    \n    const url = 'http://103.79.184.97/api/music/url?source=kg&songId=' + encodeURIComponent(hash) + '&quality=' + encodeURIComponent(quality) + '&key=' + encodeURIComponent(HYW_KEY);\n    const res = await httpRequest(url, { method: 'GET', headers: { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': HYW_KEY }, timeout: 3000 });\n    const u = pickField(res.body, ['url', 'data.url']);\n    if (!u) throw new Error('HYW无URL');\n    return u;\n}\n\n// ============ 通用兜底 ============\nasync function searchKwFallback(kw) {\n    const url = 'http://search.kuwo.cn/r.s?client=kt&all=' + encodeURIComponent(kw) +\n        '&pn=0&rn=30&uid=794762570&ver=kwplayer_ar_9.2.2.1&vipver=1' +\n        '&show_copyright_off=1&newver=1&ft=music&cluster=0&strategy=2012' +\n        '&encoding=utf8&rformat=json&vermerge=1&mobi=1&issubtitle=1&_=' + Date.now();\n    try {\n        let res = await httpGet(url, null, { 'User-Agent': 'Mozilla/5.0' });\n        if (typeof res === 'string') {\n            let s = res.trim();\n            if (s.charAt(0) === '(') s = s.slice(1);\n            if (s.charAt(s.length - 1) === ')') s = s.slice(0, -1);\n            try { res = JSON.parse(s); } catch (e) { return []; }\n        }\n        const list = (res && res.abslist) ? res.abslist : [];\n        return list.map(o => ({\n            id: o.MUSICRID ? String(o.MUSICRID).replace(/^MUSIC_/, '') : (o.DC_TARGETID || o.rid || ''),\n            title: o.SONGNAME || o.NAME || '',\n            artist: o.ARTIST || o.FARTIST || '',\n            duration: Number(o.DURATION || 0) * 1000,\n        }));\n    } catch (e) {\n        return [];\n    }\n}\n\nasync function searchWyFallback(kw) {\n    const url = 'https://music.163.com/api/cloudsearch/pc?s=' + encodeURIComponent(kw) + '&type=1&limit=30&offset=0';\n    try {\n        let res = await httpGet(url, null, {\n            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',\n            'Referer': 'https://music.163.com/',\n        });\n        if (typeof res === 'string') { try { res = JSON.parse(res); } catch (e) { return []; } }\n        const songs = (res && res.result && res.result.songs) || [];\n        if (!Array.isArray(songs)) return [];\n        return songs.map(s => ({\n            id: String(s.id),\n            title: s.name || '',\n            artist: (s.ar || s.artists || []).map(a => a.name).filter(Boolean).join('&'),\n            duration: Number(s.dt || 0),\n        }));\n    } catch (e) {\n        return [];\n    }\n}\n\nasync function searchQQ(kw) {\n    const url = 'https://c.y.qq.com/soso/fcgi-bin/client_search_cp?n=30&w=' + encodeURIComponent(kw);\n    try {\n        const res = await httpRequest(url, { method: 'GET', headers: { 'User-Agent': 'Mozilla/5.0' } });\n        let body = res.body;\n        if (typeof body === 'string') {\n            const t = body.trim();\n            if (t.indexOf('callback(') === 0) {\n                const inner = t.replace(/^callback\\(/, '').replace(/\\);?$/, '');\n                try { body = JSON.parse(inner); } catch (e) { return []; }\n            } else {\n                try { body = JSON.parse(t); } catch (e) { return []; }\n            }\n        }\n        if (!body || typeof body !== 'object') return [];\n        const songs = body.data && body.data.song && body.data.song.list;\n        if (!Array.isArray(songs)) return [];\n        return songs.map(s => ({\n            songmid: String(s.mid || s.songmid || ''),\n            title: s.songname || '',\n            artist: Array.isArray(s.singer) ? s.singer.map(x => x.name).filter(Boolean).join('&') : '',\n            duration: Number(s.interval || 0) * 1000,\n        }));\n    } catch (e) {\n        log('[搜索QQ] 异常: ' + e.message);\n        return [];\n    }\n}\n\nasync function syncFallback(mi, q, cfg) {\n    if (mi.__in_fallback) throw new Error('已在兜底中，禁止递归');\n\n    const localMi = Object.assign({}, mi, { __in_fallback: true });\n\n    await new Promise(resolve => setTimeout(resolve, cfg.delay));\n    if (localMi.__is_resolved) throw new Error('静默退出');\n\n    const songName = localMi.title || localMi.name || '';\n    const singerName = localMi.artist || localMi.singer || '';\n    if (!songName || !singerName) throw new Error('缺少歌名或歌手');\n\n    let expectedDuration = 0;\n    if (localMi.interval) {\n        if (typeof localMi.interval === 'string' && localMi.interval.indexOf(':') > -1) {\n            const parts = localMi.interval.split(':');\n            if (parts.length === 2) expectedDuration = (parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10)) * 1000;\n        } else {\n            expectedDuration = Number(localMi.interval || 0);\n            if (expectedDuration > 0 && expectedDuration < 10000) expectedDuration *= 1000;\n        }\n    }\n\n    const mainArtist = String(singerName).split(/[\\/&、,，]/)[0].trim();\n    const stripHtml = (s) => String(s || '').replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, '').trim();\n    const norm = (s) => stripHtml(s).toLowerCase().replace(/[\\s\\u3000]+/g, '');\n    const wT = norm(songName);\n    const wA = norm(mainArtist);\n    if (!wT || !wA) throw new Error('歌名或歌手为空');\n\n    function getInterLen(s1, s2) {\n        let a = s1.split(''), b = s2.split(''), count = 0;\n        for (let i = 0; i < a.length; i++) {\n            const idx = b.indexOf(a[i]);\n            if (idx !== -1) { count++; b.splice(idx, 1); }\n        }\n        return count;\n    }\n\n    function calcSim(a, b) {\n        if (!a || !b) return 0;\n        if (a === b) return 1.0;\n        const inter = getInterLen(a, b);\n        if (inter === 0) return 0;\n        const union = a.length + b.length - inter;\n        return inter / union;\n    }\n\n    function matchList(list) {\n        let best = null, bestScore = -1;\n        for (let i = 0; i < list.length; i++) {\n            const o = list[i];\n            const curId = o.songmid || o.id || o.rid;\n            if (!curId) continue;\n            const rTitle = norm(o.title || '');\n            const rArtist = norm(o.artist || '');\n            const rDuration = Number(o.duration || 0);\n            const durDiff = (expectedDuration > 0 && rDuration > 0) ? Math.abs(rDuration - expectedDuration) : -1;\n\n            if (expectedDuration > 0 && rDuration > 0 && durDiff > 1500) continue;\n\n            const tSim = calcSim(wT, rTitle);\n            const aSim = calcSim(wA, rArtist);\n\n            const passStrict = (tSim >= 0.3 && aSim >= 0.2);\n            const passLooseA = (i <= 2 && expectedDuration > 0 && rDuration > 0 && durDiff <= 150 && tSim >= 0.1 && aSim >= 0.3);\n            const passLooseB = (i <= 2 && expectedDuration > 0 && rDuration > 0 && durDiff <= 150 && tSim >= 0.8);\n\n            if (!passStrict && !passLooseA && !passLooseB) continue;\n\n            const score = (tSim + aSim) / 2;\n            if (score > bestScore) {\n                bestScore = score;\n                best = { id: curId, title: o.title || '', artist: o.artist || '' };\n            }\n        }\n        return best;\n    }\n\n    const labelMap = { tx: 'QQ', wy: '网易', kg: '酷狗', kw: '酷我', mg: '咪咕' };\n    const tag = '[' + (labelMap[cfg.platform] || cfg.platform) + '兜底]';\n\n    let hit = null;\n\n    const list1 = await cfg.search(songName + ' ' + mainArtist);\n    if (list1 && list1.length) {\n        hit = matchList(list1);\n        if (hit) log(tag + ' L1(歌曲+歌手) 命中 → ' + hit.title + ' - ' + hit.artist);\n    }\n\n    if (!hit) {\n        const list2 = await cfg.search(mainArtist);\n        if (list2 && list2.length) {\n            hit = matchList(list2);\n            if (hit) log(tag + ' L2(歌手) 命中 → ' + hit.title + ' - ' + hit.artist);\n        }\n    }\n\n    if (!hit) {\n        log(tag + ' 未匹配到合适音源');\n        throw new Error('未匹配到合适音源');\n    }\n    if (localMi.__is_resolved) throw new Error('静默退出');\n\n    const newMi = cfg.makeMi(localMi, hit.id);\n    return await cfg.getUrl(newMi, q);\n}\n\nasync function sync_kw(mi, q) {\n    return await syncFallback(mi, q, {\n        platform: 'kw',\n        delay: KW_FALLBACK_DELAY,\n        search: searchKwFallback,\n        getUrl: kwGetUrl,\n        makeMi: (mi, rid) => Object.assign({}, mi, { rid: rid, songmid: rid, id: 'kw_' + rid, source: 'kw' }),\n    });\n}\n\nasync function sync_wy(mi, q) {\n    return await syncFallback(mi, q, {\n        platform: 'wy',\n        delay: WY_FALLBACK_DELAY,\n        search: searchWyFallback,\n        getUrl: wyGetUrl,\n        makeMi: (mi, sid) => {\n            const m = Object.assign({}, mi, { songmid: sid, id: 'wy_' + sid, source: 'wy' });\n            delete m._types;\n            return m;\n        },\n    });\n}\n\nasync function sync_tx(mi, q) {\n    return await syncFallback(mi, q, {\n        platform: 'tx',\n        delay: TX_FALLBACK_DELAY,\n        search: searchQQ,\n        getUrl: txGetUrl,\n        makeMi: (mi, mid) => {\n            const m = Object.assign({}, mi, { songmid: mid, mid: mid, id: 'tx_' + mid, source: 'tx' });\n            delete m._types;\n            return m;\n        },\n    });\n}\n\n// ============ 酷我 子源 ============\nasync function kw_mobi(mi, q) {\n    const rid = idOf(mi, 'kw');\n    const map = { master: '20900kmflac', atmos_plus: '20501kmflac', atmos: '20201kmflac', hires: '2000kflac', flac24bit: '2000kflac', flac: '2000kflac', '320k': '320kmp3', '128k': '128kmp3' };\n    const r = await httpGet('http://nmobi.kuwo.cn/mobi.s',\n        { f: 'web', user: 0, source: 'kwplayerhd_ar_6.6.6.6_tianbao_T1A_qirui.apk', type: 'convert_url_with_sign', rid: rid, br: map[q] || '320kmp3' },\n        { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' });\n    const u = pickField(r, ['data.url']);\n    if (!u) throw new Error('酷我手机无URL');\n    return u;\n}\nasync function kw_car(mi, q) {\n    const rid = idOf(mi, 'kw');\n    const map = { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '2000kflac', hires: '2000kflac' };\n    const r = await httpGet('http://mobi.kuwo.cn/mobi.s',\n        { f: 'web', user: 0, source: 'kwplayercar_ar_6.0.0.9_B_jiakong_vh.apk', type: 'convert_url_with_sign', br: map[q] || '320kmp3', sig: 0, rid: rid },\n        { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' });\n    const u = pickField(r, ['data.url']);\n    if (!u) throw new Error('酷我车机无URL');\n    return u;\n}\nasync function kw_zx(mi, q) {\n    const rid = idOf(mi, 'kw');\n    const map = { master: 'master', atmos_plus: 'atmos_plus', atmos: 'atmos' };\n    const level = map[q];\n    if (!level) throw new Error('酷我专线不支持 ' + q);\n    return 'http://175.27.166.236:8928/kwstream?id=' + encodeURIComponent(rid) + '&level=' + encodeURIComponent(level) + '&stream=1';\n}\nasync function kw_ht(mi, q) {\n    const rid = idOf(mi, 'kw');\n    const map = { master: 'master', atmos_plus: 'atmos_plus', atmos: 'atmos' };\n    const level = map[q];\n    if (!level) throw new Error('长青海棠(kw)不支持 ' + q);\n    const r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url',\n        { source: 'kw', rid: rid, level: level },\n        { 'User-Agent': 'Mozilla/5.0' });\n    const u = pickField(r, ['data.url']);\n    if (!u) throw new Error('长青海棠(kw)无URL');\n    return u;\n}\n\n// ============ 咪咕 子源 ============\nasync function mg_wen(mi, q) {\n    const map = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'SQ', hires: 'SQ', master: 'SQ', atmos: 'SQ', atmos_plus: 'SQ' };\n    const quality = map[q] || 'HQ';\n    const realId = await miguInternalId(mi);\n    const r = await httpGet('http://101.200.224.166/musicfree/index.php',\n        { key: MIGU_KEY, action: 'musicSource', id: realId, quality: quality });\n    if (!r || !isValidUrl(r.url)) throw new Error('温部署无URL');\n    return httpsToHttp(r.url);\n}\nasync function mg_sy(mi, q) {\n    const map = {\n        '128k': 'PQ', '320k': 'HQ',\n        flac: 'SQ', flac24bit: 'ZQ24', hires: 'ZQ24',\n        master: 'ZQ32', atmos: 'ZQ24', atmos_plus: 'ZQ32',\n    };\n    const br = map[q] || 'HQ';\n\n    const wantCid = mi && mi.copyrightId ? String(mi.copyrightId) : '';\n    if (!wantCid) throw new Error('溯音缺 cid');\n\n    const kw = [\n        mi && (mi.title || mi.name),\n        mi && (mi.artist || mi.singer)\n    ].filter(Boolean).join(' ').trim();\n    if (!kw) throw new Error('溯音缺关键词');\n\n    const taskFast = (async function () {\n        const r = await httpGet('https://oiapi.net/api/MiGu_Music', { msg: kw, br: br, n: 1 });\n        if (!r || r.code !== 1 || !r.data || !isValidUrl(r.data.url)) {\n            throw new Error('极速无URL');\n        }\n        if (String(r.data.copyrightId || '') !== wantCid) {\n            throw new Error('极速 cid 不符');\n        }\n        return r.data.url;\n    })();\n\n    const taskSearch = (async function () {\n        const searchRes = await httpGet('https://oiapi.net/api/MiGu_Music', { msg: kw });\n        if (!searchRes || searchRes.code !== 1) throw new Error('搜索失败');\n        let list = Array.isArray(searchRes.data) ? searchRes.data\n                 : (searchRes.data && typeof searchRes.data === 'object' ? [searchRes.data] : []);\n\n        let hitIdx = -1;\n        for (let i = 0; i < list.length; i++) {\n            if (String(list[i].copyrightId || '') === wantCid) { hitIdx = i; break; }\n        }\n        if (hitIdx < 0) throw new Error('无此 cid');\n\n        const r = await httpGet('https://oiapi.net/api/MiGu_Music', { msg: kw, br: br, n: hitIdx + 1 });\n        if (!r || r.code !== 1 || !r.data || !isValidUrl(r.data.url)) {\n            throw new Error('取链失败');\n        }\n        if (String(r.data.copyrightId || '') !== wantCid) {\n            throw new Error('cid 不符');\n        }\n        return r.data.url;\n    })();\n\n    try {\n        return await Promise.any([taskFast, taskSearch]);\n    } catch (e) {\n        throw new Error('溯音无源');\n    }\n}\nasync function mg_zddyr(mi, q) {\n    const map = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac', hires: 'flac' };\n    const quality = map[q] || '320k';\n    const realId = await miguInternalId(mi);\n\n    const token = await xhGetTk();\n\n    const name = (mi && (mi.title || mi.name)) || '';\n    const singer = (mi && (mi.artist || mi.singer)) || '';\n    const url = 'https://yy1.zddyr.top/lx/api/?source=migu'\n        + '&name=' + encodeURIComponent(name)\n        + '&singer=' + encodeURIComponent(singer)\n        + '&songmid=' + encodeURIComponent(realId)\n        + '&quality=' + encodeURIComponent(quality);\n\n    const r = await httpGet(url, null, {\n        'X-Token': token,\n        'X-Client': 'XingHaiMusicSource/v3.2.17 (Android)',\n        'User-Agent': 'lx-music',\n    });\n    if (!r || !isValidUrl(r.url)) throw new Error('星海无URL');\n    return httpsToHttp(r.url);\n}\n\nasync function mg_zddyr2(mi, q) {\n    const map = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac', hires: 'flac' };\n    const quality = map[q] || '320k';\n    const realId = await miguInternalId(mi);\n\n    const url = 'https://yy1.zddyr.top/lx/api/?source=migu'\n        + '&songmid=' + encodeURIComponent(realId)\n        + '&quality=' + encodeURIComponent(quality);\n\n    const r = await httpGet(url);\n    if (!r || !isValidUrl(r.url)) throw new Error('星海2无URL');\n    return httpsToHttp(r.url);\n}\n\nfunction extractAnyUrl(obj, depth) {\n    depth = depth || 0;\n    if (depth > 6 || obj == null) return null;\n    if (typeof obj === 'string') {\n        const s = obj.trim();\n        return /^https?:\\/\\//i.test(s) ? s : null;\n    }\n    if (typeof obj !== 'object') return null;\n    const keys = ['playUrl', 'url', 'musicUrl', 'play_url', 'src'];\n    for (let i = 0; i < keys.length; i++) {\n        const v = obj[keys[i]];\n        if (v && typeof v === 'string') {\n            const u = extractAnyUrl(v, depth + 1);\n            if (u) return u;\n        }\n    }\n    const vals = Object.keys(obj).map(function (k) { return obj[k]; });\n    for (let i = 0; i < vals.length; i++) {\n        const u = extractAnyUrl(vals[i], depth + 1);\n        if (u) return u;\n    }\n    return null;\n}\n\nasync function mg_official(mi, q) {\n    const songId = String(mi.id || mi.songmid || '').replace(/^mg_/, '');\n    if (!songId) throw new Error(' 缺 songId');\n\n    const randomId = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');\n\n    const headers = {\n        'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',\n        'channel': '014000D',\n        'token': '',\n        'aversionid': randomId,\n    };\n\n    async function reqApi(flag) {\n        const u = 'https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.4?netType=01&resourceType=E&songId=' + encodeURIComponent(songId) + '&toneFlag=' + flag;\n        const r = await httpRequest(u, { method: 'GET', headers, timeout: 5000 });\n        const body = r.body;\n        let url = null;\n        if (body && body.code === '000000') {\n            url = extractAnyUrl(body.data) || extractAnyUrl(body);\n        }\n        if (!isValidUrl(url)) {\n            let msg = 'API 拒绝';\n            if (body && body.data && body.data.dialogInfo) msg = body.data.dialogInfo.text || '无版权';\n            else if (body && body.info) msg = body.info;\n            throw new Error(msg);\n        }\n        return url;\n    }\n\n    let baseUrl;\n    try { baseUrl = await reqApi('HQ'); }\n    catch (e) { baseUrl = await reqApi('PQ'); }\n\n    return httpsToHttp(baseUrl);\n}\n\n// ============ 并发竞速挑优 ============\nasync function serialTry(candidates, mi, q, platform, action, totalTimeoutMs) {\n    if (candidates.length === 0) throw new Error('无候选源');\n\n    const startTs = Date.now();\n    const isLossless = STRICT_LEVELS.indexOf(q) >= 0;\n    const expSize = isLossless ? expectedSize(mi, q) : 0;\n\n    return new Promise(function (resolve, reject) {\n        let done = false;\n        let activeCount = 0;\n        let firedCount = 0; \n        const totalCount = candidates.length;\n        const errors = [];\n        const timers = [];\n\n        timers.push(setTimeout(function () {\n            if (done) return;\n            done = true;\n            clearTimers();\n            reject(new Error(platform + (action === 'download' ? '严格模式' : '播放') + '全部失败: ' + errors.join(' | ')));\n        }, totalTimeoutMs));\n\n        function clearTimers() {\n            for (let i = 0; i < timers.length; i++) clearTimeout(timers[i]);\n            timers.length = 0;\n        }\n\n        function recordFail(cand, reason) {\n            if (done) return;\n            errors.push(cand.sid + ':' + reason);\n            recFail(action, scoreKey(cand.sid, q));\n        }\n\n        function checkAllFailed() {\n            if (!done && firedCount === totalCount && activeCount === 0) {\n                done = true;\n                clearTimers();\n                reject(new Error(platform + (action === 'download' ? '严格模式' : '播放') + '全部失败: ' + errors.join(' | ')));\n            }\n        }\n\n        function fireAll() {\n            if (done) return;\n            for (let i = 0; i < candidates.length; i++) {\n                const cand = candidates[i];\n                timers.push(setTimeout(function () {\n                    if (done) { firedCount++; checkAllFailed(); return; }\n                    firedCount++;\n                    activeCount++;\n                    handleCandidate(cand).finally(() => {\n                        activeCount--;\n                        checkAllFailed();\n                    });\n                }, i * SOURCE_STEP_GAP));\n            }\n        }\n\n        async function handleCandidate(cand) {\n            const elapsed = Date.now() - startTs;\n            const left = totalTimeoutMs - elapsed;\n            if (left <= 800) {\n                recordFail(cand, '总超时');\n                return;\n            }\n\n            const perTimeout = left; \n            if (!done) log('  🔄 [' + cand.sid + '] 尝试 | ' + q + ' | 剩余总超时 ' + perTimeout + 'ms');\n            const t0 = Date.now();\n\n            let url;\n            try {\n                url = await Promise.race([\n                    cand.fn(mi, q),\n                    new Promise(function (_, rej) { setTimeout(function () { rej(new Error('总超时')); }, perTimeout); }),\n                ]);\n            } catch (e) {\n                if (done) return;\n                recordFail(cand, e.message);\n                log('  ❌ [' + cand.sid + '] 失败 | ' + e.message);\n                return;\n            }\n\n            if (done) return;\n\n            if (!isValidUrl(url)) {\n                recordFail(cand, '无效URL');\n                log('  ❌ [' + cand.sid + '] 无效URL');\n                return;\n            }\n\n            if (platform === 'mg' && ENABLE_MIGU_MAGIC) {\n                const rules = MIGU_REVERSE_RULES[q] || [];\n                if (rules.length > 0) {\n                    let decoded = decodeURIComponent(url);\n                    for (let i = 0; i < rules.length; i++) {\n                        const rule = rules[i];\n                        if (rule.re.test(decoded)) {\n                            decoded = decoded.replace(rule.re, rule.to);\n                            decoded = decoded.replace(/\\.(mp3|m4a|flac|wav)(?=\\?|$)/i, rule.ext);\n                            url = encodeURI(decoded);\n                            log(`  🔄 [${cand.sid}] 反推命中: ${q}`);\n                            break;\n                        }\n                    }\n                }\n            }\n\n            if (STRICT_HOST && !hostOk(url, platform)) {\n                recordFail(cand, '串台');\n                log('  ❌ [' + cand.sid + '] 串台 | ' + url.slice(0, 80));\n                return;\n            }\n            if (STRICT_SUFFIX && !suffixOk(url, q)) {\n                recordFail(cand, '格式不符');\n                \n                let suffix = 'unknown';\n                const lowUrl = url.toLowerCase();\n                if (lowUrl.includes('.mflac')) suffix = 'mflac';\n                else if (lowUrl.includes('mgg')) suffix = 'mgg';\n                else if (lowUrl.includes('.mp3')) suffix = 'mp3';\n                else if (lowUrl.includes('.m4a')) suffix = 'm4a';\n                else if (lowUrl.includes('m800')) suffix = 'm800';\n                else {\n                    const match = lowUrl.match(/\\.([a-z0-9]+)(?:\\?|$)/);\n                    if (match) suffix = match[1];\n                }\n                \n                log('  🚫 [' + cand.sid + '] 格式不符 ' + q + ' → ' + suffix);\n                return;\n            }\n\n            const trialFeature = isTrialUrl(url);\n            if (trialFeature) {\n                recordFail(cand, trialFeature);\n                log('  🚫 [' + cand.sid + '] 拦截: ' + trialFeature + ' → ' + url.slice(0, 80));\n                return;\n            }\n\n            if (ENABLE_SIZE_CHECK && isLossless) {\n                let finalProbe = await probeUrl(url);\n\n                if (finalProbe.size === 0) {\n                    recordFail(cand, '测不出体积');\n                    if (LOG_SIZE_CHECK) log('  📉 [' + cand.sid + '] 测不出体积 判定为假货/外链 直接踢掉');\n                    return;\n                }\n\n                if (expSize > 0) {\n                    const actualMB = finalProbe.size / 1048576;\n                    const expMB = expSize / 1048576;\n                    const minRule1 = Math.max(0, expMB - 5);\n                    const maxRule1 = expMB + 5;\n                    const baseTen = Math.floor(expMB / 10) * 10;\n                    const minRule2 = baseTen === 0 ? 0 : baseTen;\n                    const maxRule2 = baseTen + 10;\n                    const minMB = Math.min(minRule1, minRule2);\n                    const maxMB = Math.max(maxRule1, maxRule2);\n\n                    if (actualMB < minMB || actualMB > maxMB) {\n                        recordFail(cand, '体积不符');\n                        if (LOG_SIZE_CHECK) log('  🚫 [' + cand.sid + '] 体积异常 | 实际: ' + actualMB.toFixed(1) + 'MB | 预期: ' + expMB.toFixed(1) + 'MB | 合法区间: ' + minMB.toFixed(1) + '~' + maxMB.toFixed(1) + 'MB | 直接踢掉');\n                        return;\n                    } else {\n                        if (LOG_SIZE_CHECK) log('  🎯 [' + cand.sid + '] 体积通过 | 实际: ' + actualMB.toFixed(1) + 'MB | 落在 ' + minMB.toFixed(1) + '~' + maxMB.toFixed(1) + 'MB');\n                    }\n                } else {\n                    // 盲测\n                    const actualMB = finalProbe.size / 1048576;\n                    const lowUrl = url.toLowerCase();\n                    let isInvalid = false;\n\n                    if (q === 'atmos' || q === 'atmos_plus') {\n                        if (lowUrl.includes('.mp3')) {\n                            recordFail(cand, '假全景声(MP3)');\n                            if (LOG_SIZE_CHECK) log('  🚫 [' + cand.sid + '] 体积校验失败: 请求全景声却返回了 MP3');\n                            isInvalid = true;\n                        } else if (actualMB < 5) {\n                            recordFail(cand, '体积过小(盲测)');\n                            if (LOG_SIZE_CHECK) log('  🚫 [' + cand.sid + '] 未知预期体积 但实际只有 ' + actualMB.toFixed(1) + 'MB 直接踢掉');\n                            isInvalid = true;\n                        } else if (actualMB > 250) {\n                            recordFail(cand, '体积过大(盲测)');\n                            if (LOG_SIZE_CHECK) log('  🚫 [' + cand.sid + '] 未知预期体积 但实际高达 ' + actualMB.toFixed(1) + 'MB 直接踢掉');\n                            isInvalid = true;\n                        }\n                    } else {\n                        if (lowUrl.includes('.mp3') || lowUrl.includes('.m4a')) {\n                            recordFail(cand, '假无损(MP3/M4A)');\n                            if (LOG_SIZE_CHECK) log('  🚫 [' + cand.sid + '] 体积校验失败: 请求无损却返回了 MP3/M4A');\n                            isInvalid = true;\n                        } else if (actualMB < 10) {\n                            recordFail(cand, '体积过小(盲测)');\n                            if (LOG_SIZE_CHECK) log('  🚫 [' + cand.sid + '] 未知预期体积 但实际只有 ' + actualMB.toFixed(1) + 'MB 直接踢掉');\n                            isInvalid = true;\n                        } else if (actualMB > 600) {\n                            recordFail(cand, '体积过大(盲测)');\n                            if (LOG_SIZE_CHECK) log('  🚫 [' + cand.sid + '] 未知预期体积 但实际高达 ' + actualMB.toFixed(1) + 'MB 直接踢掉');\n                            isInvalid = true;\n                        }\n                    }\n                    \n                    if (isInvalid) return;\n\n                    if (LOG_SIZE_CHECK) log('  🎯 [' + cand.sid + '] 盲测通过 | 实际: ' + actualMB.toFixed(1) + 'MB (未知预期)');\n                }\n            }\n\n            if (done) return;\n            const ms = Date.now() - t0;\n            recOk(action, scoreKey(cand.sid, q), ms);\n            log('  ✅ [' + cand.sid + '] 成功 | ' + q + ' | ' + ms + 'ms | ' + url.slice(0, 120));\n            sidMap.set(String(url), cand.sid);\n            \n            done = true; \n            mi.__is_resolved = true;\n            clearTimers(); \n            resolve(url); \n        }\n\n        fireAll();\n    });\n}\n\n// ============ 每个平台一个 getter ============\nasync function txGetUrl(mi, quality) {\n    const isStrict = STRICT_LEVELS.indexOf(quality) >= 0;\n    const q = isStrict ? quality : PLAY_LEVEL;\n    const action = isStrict ? 'download' : 'play';\n    const FN_MAP = { tx_cy: qq_cy, tx_xhs: qq_xhs, tx_hyw: qq_hyw, tx_tang: qq_tang, tx_ht: qq_ht, tx_nki: qq_nki, tx_yx: qq_yx, tx_zddyr: qq_zddyr, tx_ly: tx_ly, tx_ly2: tx_ly2, tx_ikun1: tx_ikun1, tx_ikun2: tx_ikun2, tx_anime: tx_anime, tx_lzm: tx_lzm, sync_kw: sync_kw, sync_wy: sync_wy, sync_tx: sync_tx };\n    let list = isStrict ? (DOWNLOAD_ORDER.tx[q] || DOWNLOAD_ORDER.tx.flac || []).slice() : PLAY_ORDER.tx.slice();\n    list = sortByScore(action, list, q);\n    if (!mi.__in_fallback) {\n        if (KW_FALLBACK.tx) list.push('sync_kw');\n        if (WY_FALLBACK.tx) list.push('sync_wy');\n        list.push('sync_tx');\n    }\n    const candidates = [];\n    for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] });\n    const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT;\n    return await serialTry(candidates, mi, q, 'tx', action, timeout);\n}\nasync function wyGetUrl(mi, quality) {\n    const isStrict = STRICT_LEVELS.indexOf(quality) >= 0;\n    const q = isStrict ? quality : PLAY_LEVEL;\n    const action = isStrict ? 'download' : 'play';\n    const FN_MAP = { wy_cy: wy_cy, wy_cy2: wy_cy2, wy_ikun: wy_ikun, wy_ikun1: wy_ikun1, wy_nx: wy_nx, wy_ht: wy_ht, wy_ht2: wy_ht2, wy_ht3: wy_ht3, wy_hyw: wy_hyw, wy_zddyr: wy_zddyr, wy_qgg: wy_qgg, wy_nanorocky: wy_nanorocky, wy_bugpk: wy_bugpk, wy_xt: wy_xt, wy_xtv2: wy_xtv2, wy_ikun2: wy_ikun2, wy_gdstudio: wy_gdstudio, wy_anime: wy_anime, wy_leiz: wy_leiz, wy_kangqi: wy_kangqi, wy_yutang: wy_yutang, wy_lzm: wy_lzm, sync_kw: sync_kw, sync_tx: sync_tx, sync_wy: sync_wy };\n    \n    let list = isStrict ? (DOWNLOAD_ORDER.wy[q] || DOWNLOAD_ORDER.wy.flac || []).slice() : PLAY_ORDER.wy.slice();\n    list = sortByScore(action, list, q);\n    if (!mi.__in_fallback) {\n        if (KW_FALLBACK.wy) list.push('sync_kw');\n        if (TX_FALLBACK.wy) list.push('sync_tx');\n        list.push('sync_wy');\n    }\n    \n    const candidates = [];\n    for (let i = 0; i < list.length; i++) {\n        if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] });\n    }\n    const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT;\n    return await serialTry(candidates, mi, q, 'wy', action, timeout);\n}\nasync function kgGetUrl(mi, quality) {\n    const isStrict = STRICT_LEVELS.indexOf(quality) >= 0;\n    const q = isStrict ? quality : PLAY_LEVEL;\n    const action = isStrict ? 'download' : 'play';\n    const FN_MAP = { kg_cy: kg_cy, kg_ht: kg_ht, kg_zddyr: kg_zddyr, kg_hyw: kg_hyw, kg_ikun1: kg_ikun1, kg_ikun2: kg_ikun2, kg_anime: kg_anime, sync_kw: sync_kw, sync_wy: sync_wy, sync_tx: sync_tx };\n    let list = isStrict ? (DOWNLOAD_ORDER.kg[q] || DOWNLOAD_ORDER.kg.flac || []).slice() : PLAY_ORDER.kg.slice();\n    list = sortByScore(action, list, q);\n    if (!mi.__in_fallback) {\n        if (KW_FALLBACK.kg) list.push('sync_kw');\n        if (WY_FALLBACK.kg) list.push('sync_wy');\n        if (TX_FALLBACK.kg) list.push('sync_tx');\n    }\n    const candidates = [];\n    for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] });\n    const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT;\n    return await serialTry(candidates, mi, q, 'kg', action, timeout);\n}\nasync function kwGetUrl(mi, quality) {\n    const isStrict = STRICT_LEVELS.indexOf(quality) >= 0;\n    const q = isStrict ? quality : PLAY_LEVEL;\n    const action = isStrict ? 'download' : 'play';\n    const FN_MAP = { kw_mobi: kw_mobi, kw_car: kw_car, kw_zx: kw_zx, kw_ht: kw_ht, kw_ikun: kw_ikun, kw_ikun1: kw_ikun1, kw_ikun2: kw_ikun2, kw_anime: kw_anime, sync_wy: sync_wy, sync_tx: sync_tx, sync_kw: sync_kw };\n    let list = isStrict ? (DOWNLOAD_ORDER.kw[q] || DOWNLOAD_ORDER.kw.flac || []).slice() : PLAY_ORDER.kw.slice();\n    list = sortByScore(action, list, q);\n    if (!mi.__in_fallback) {\n        if (WY_FALLBACK.kw) list.push('sync_wy');\n        if (TX_FALLBACK.kw) list.push('sync_tx');\n        list.push('sync_kw');\n    }\n    const candidates = [];\n    for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] });\n    const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT;\n    return await serialTry(candidates, mi, q, 'kw', action, timeout);\n}\nasync function mgGetUrl(mi, quality) {\n    const isStrict = STRICT_LEVELS.indexOf(quality) >= 0;\n    const q = isStrict ? quality : PLAY_LEVEL;\n    const action = isStrict ? 'download' : 'play';\n    const FN_MAP = { mg_sy: mg_sy, mg_wen: mg_wen, mg_official: mg_official, mg_zddyr: mg_zddyr, mg_zddyr2: mg_zddyr2, sync_kw: sync_kw, sync_wy: sync_wy, sync_tx: sync_tx };\n    let list = isStrict ? (DOWNLOAD_ORDER.mg[q] || DOWNLOAD_ORDER.mg.flac || []).slice() : PLAY_ORDER.mg.slice();\n    list = sortByScore(action, list, q);\n    if (!mi.__in_fallback) {\n        if (KW_FALLBACK.mg) list.push('sync_kw');\n        if (WY_FALLBACK.mg) list.push('sync_wy');\n        if (TX_FALLBACK.mg) list.push('sync_tx');\n    }\n    const candidates = [];\n    for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] });\n    const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT;\n    return await serialTry(candidates, mi, q, 'mg', action, timeout);\n}\n\nconst SOURCE_GETTERS = {\n    tx: txGetUrl, wy: wyGetUrl, kg: kgGetUrl, kw: kwGetUrl, mg: mgGetUrl,\n};\nasync function fetchUrlBySource(source, mi, quality) {\n    const getter = SOURCE_GETTERS[source];\n    if (!getter) throw new Error('未知音源: ' + source);\n    return await getter(mi, quality);\n}\n\n// ============ 对外配置 ============\nconst sourceConfig = {\n    tx: { name: 'QQ音乐', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'master', 'hires', 'atmos', 'atmos_plus', 'jyeffect', 'sky', 'jymaster'] },\n    wy: { name: '网易云', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'jyeffect', 'sky', 'atmos_plus', 'atmos', 'master', 'jymaster'] },\n    kg: { name: '酷狗',   type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master', 'jymaster'] },\n    kw: { name: '酷我',   type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'] },\n    mg: { name: '咪咕',   type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'master', 'atmos', 'atmos_plus'] },\n};\n\n// ============ 取链主函数 ============\nconst handleGetMusicUrl = async (source, musicInfo, quality) => {\n    const songId = musicInfo.hash ?? musicInfo.songmid ?? musicInfo.id;\n    if (!songId) throw new Error('无法获取歌曲ID');\n\n    const title = musicInfo.title || musicInfo.name || '未知歌曲';\n    const singer = musicInfo.artist || musicInfo.singer || '未知歌手';\n    const t0 = Date.now();\n\n    const supported = sourceConfig[source] ? sourceConfig[source].qualitys : ['128k'];\n    const targetQuality = supported.includes(quality) ? quality : (supported[supported.length - 1] || '128k');\n\n    const hostSize = expectedSize(musicInfo, targetQuality);\n    const expLog = hostSize > 0 ? (hostSize / 1048576).toFixed(2) + 'mb' : '未知';\n\n    console.log('--- 开始 | ' + source + ' | ' + targetQuality + ' | ' + title + ' - ' + singer + ' | id=' + songId + ' | ' + expLog);\n\n    try {\n        const pack = await getOrFetchUrl(source, musicInfo, targetQuality);\n        const url = pack._url;\n        const fromCache = pack._fromCache;\n        const cost = Date.now() - t0;\n        const sid = sidMap.get(String(url)) || (fromCache ? '缓存' : '未知');\n\n        if (fromCache) {\n            console.log('--- 结束 | 成功 | ' + cost + 'ms | 最终使用源: ' + sid + ' | ' + String(url));\n        } else {\n            console.log('--- 结束 | 成功 | ' + cost + 'ms | 最终使用源: ' + sid);\n        }\n        return url;\n    } catch (e) {\n        const cost = Date.now() - t0;\n        console.log('--- 结束 | 失败 | ' + cost + 'ms | ' + (e && e.message ? e.message : String(e)).slice(0, 150));\n        throw e;\n    }\n};\n\non(EVENT_NAMES.request, function (payload) {\n    const action = payload.action, source = payload.source, info = payload.info;\n    if (action !== 'musicUrl') return Promise.reject(new Error('action not support'));\n    if (!info || !info.musicInfo) return Promise.reject(new Error('请求参数不完整'));\n    cleanupCache();\n    const q = info.type || PLAY_LEVEL;\n    return handleGetMusicUrl(source, info.musicInfo, q);\n});\n\nsend(EVENT_NAMES.inited, {\n    openDevTools: false,\n    sources: sourceConfig,\n});\n\nlog('栖弦Dev 已加载');";

/* ===================== LX 运行时桥(内嵌) ===================== */
var LXRuntime = (function () {
var axios = require("axios");
var CryptoJS = require("crypto-js");

/* ================================ Buffer polyfill ================================ */

var B64_CHARS =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function u8ToHex(bytes) {
    var out = [];
    for (var i = 0; i < bytes.length; i++) {
        out.push((bytes[i] >> 4).toString(16), (bytes[i] & 15).toString(16));
    }
    return out.join("");
}

function hexToU8(hex) {
    var out = new Uint8Array(hex.length >> 1);
    for (var i = 0; i < out.length; i++) {
        out[i] = parseInt(hex.substr(i * 2, 2), 16) || 0;
    }
    return out;
}

function u8ToB64(bytes) {
    var out = "";
    for (var i = 0; i < bytes.length; i += 3) {
        var b1 = bytes[i];
        var b2 = i + 1 < bytes.length ? bytes[i + 1] : -1;
        var b3 = i + 2 < bytes.length ? bytes[i + 2] : -1;
        out += B64_CHARS[b1 >> 2];
        out += B64_CHARS[((b1 & 3) << 4) | (b2 >= 0 ? b2 >> 4 : 0)];
        out += b2 < 0 ? "=" : B64_CHARS[((b2 & 15) << 2) | (b3 >= 0 ? b3 >> 6 : 0)];
        out += b3 < 0 ? "=" : B64_CHARS[b3 & 63];
    }
    return out;
}

function b64ToU8(b64) {
    var clean = b64.replace(/[^A-Za-z0-9+/]/g, "");
    var out = new Uint8Array((clean.length * 3) >> 2);
    var p = 0;
    for (var i = 0; i < clean.length; i += 4) {
        var c1 = B64_CHARS.indexOf(clean[i]);
        var c2 = B64_CHARS.indexOf(clean[i + 1]);
        var c3 = B64_CHARS.indexOf(clean[i + 2]);
        var c4 = B64_CHARS.indexOf(clean[i + 3]);
        if (c1 < 0 || c2 < 0) break;
        if (p < out.length) out[p++] = (c1 << 2) | (c2 >> 4);
        if (c3 >= 0 && p < out.length) out[p++] = ((c2 & 15) << 4) | (c3 >> 2);
        if (c4 >= 0 && p < out.length) out[p++] = ((c3 & 3) << 6) | c4;
    }
    return out.subarray(0, p);
}

function utf8ToU8(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
        var code = str.codePointAt(i);
        if (code > 0xffff) i++;
        if (code < 0x80) {
            out.push(code);
        } else if (code < 0x800) {
            out.push(0xc0 | (code >> 6), 0x80 | (code & 63));
        } else if (code < 0x10000) {
            out.push(
                0xe0 | (code >> 12),
                0x80 | ((code >> 6) & 63),
                0x80 | (code & 63)
            );
        } else {
            out.push(
                0xf0 | (code >> 18),
                0x80 | ((code >> 12) & 63),
                0x80 | ((code >> 6) & 63),
                0x80 | (code & 63)
            );
        }
    }
    return new Uint8Array(out);
}

function u8ToUtf8(bytes) {
    var out = "";
    var i = 0;
    while (i < bytes.length) {
        var b = bytes[i];
        if (b < 0x80) {
            out += String.fromCharCode(b);
            i++;
        } else if (b < 0xe0) {
            out += String.fromCharCode(((b & 31) << 6) | (bytes[i + 1] & 63));
            i += 2;
        } else if (b < 0xf0) {
            out += String.fromCharCode(
                ((b & 15) << 12) | ((bytes[i + 1] & 63) << 6) | (bytes[i + 2] & 63)
            );
            i += 3;
        } else {
            var cp =
                ((b & 7) << 18) |
                ((bytes[i + 1] & 63) << 12) |
                ((bytes[i + 2] & 63) << 6) |
                (bytes[i + 3] & 63);
            cp -= 0x10000;
            out += String.fromCharCode(
                0xd800 + (cp >> 10),
                0xdc00 + (cp & 0x3ff)
            );
            i += 4;
        }
    }
    return out;
}

function toBytes(arg, enc) {
    if (arg instanceof Uint8Array) return new Uint8Array(arg);
    if (Array.isArray(arg)) return new Uint8Array(arg);
    if (typeof arg === "number") return new Uint8Array(Math.max(0, arg));
    if (arg && typeof arg === "object" && typeof arg.length === "number") {
        // LxBuffer 或其它类数组对象(脚本把结果回传给 utils 时)
        var out = new Uint8Array(arg.length);
        for (var i = 0; i < arg.length; i++) out[i] = arg[i] & 0xff;
        return out;
    }
    if (typeof arg === "string") {
        switch ((enc || "utf8").toLowerCase()) {
            case "hex":
                return hexToU8(arg);
            case "base64":
                return b64ToU8(arg);
            case "utf8":
            case "utf-8":
                return utf8ToU8(arg);
            default: // binary / latin1
                var out = new Uint8Array(arg.length);
                for (var i = 0; i < arg.length; i++) out[i] = arg.charCodeAt(i) & 0xff;
                return out;
        }
    }
    throw new Error("lx.utils.buffer.from: 不支持的参数类型");
}

function fromBytes(bytes, enc) {
    switch ((enc || "utf8").toLowerCase()) {
        case "hex":
            return u8ToHex(bytes);
        case "base64":
            return u8ToB64(bytes);
        case "utf8":
        case "utf-8":
            return u8ToUtf8(bytes);
        default: {
            var out = "";
            for (var i = 0; i < bytes.length; i++)
                out += String.fromCharCode(bytes[i]);
            return out;
        }
    }
}

function LxBuffer(arg, enc) {
    var bytes = toBytes(arg, enc);
    // 不能直接 subclass Uint8Array(部分 JS 引擎对 subclass 数组有兼容问题),
    // 用普通对象 + 下标访问,binary 视角即逐字节字符串
    var obj = {};
    for (var i = 0; i < bytes.length; i++) obj[i] = bytes[i];
    obj.length = bytes.length;
    obj.toString = function (format) {
        return fromBytes(bytes, format);
    };
    return obj;
}

/* ================================ crypto ================================ */

function toWordArray(bytesLike) {
    // LxBuffer / Uint8Array / Array -> CryptoJS WordArray
    var bytes = toBytes(bytesLike);
    var words = [];
    for (var i = 0; i < bytes.length; i += 4) {
        words.push(
            ((bytes[i] || 0) << 24) |
            ((bytes[i + 1] || 0) << 16) |
            ((bytes[i + 2] || 0) << 8) |
            (bytes[i + 3] || 0)
        );
    }
    return CryptoJS.lib.WordArray.create(words, bytes.length);
}

function wordArrayToBuffer(wa) {
    var bytes = new Uint8Array(wa.sigBytes);
    for (var i = 0; i < wa.sigBytes; i++) {
        bytes[i] = (wa.words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
    }
    return LxBuffer(bytes);
}

/* ================================ 事件总线 ================================ */

var EVENT_NAMES = {
    request: "request",
    inited: "inited",
    updateAlert: "updateAlert",
};

/* ================================ 对外 API ================================ */

/**
 * 启动一个 LX 音源脚本。
 * @param {string} scriptText LX 脚本文本
 * @param {object} [opts]
 * @param {number} [opts.bootTimeout=12000]  初始化(inited 事件)超时
 * @param {number} [opts.requestTimeout=9000] request() 默认超时
 * @returns {Promise<LxRuntime>} resolve 后可通过 getMusicUrl 取链接
 */
function boot(scriptText, opts) {
    opts = opts || {};
    var bootTimeout = opts.bootTimeout || 12000;
    var requestTimeout = opts.requestTimeout || 9000;

    // 从头部注释解析脚本元信息(@name/@version/...),对齐宿主 currentScriptInfo
    var scriptInfo = { name: "", description: "", version: "", author: "", homepage: "", rawScript: scriptText };
    var head = scriptText.slice(0, 2048);
    var metaRe = /@(\w+)\s+([^\r\n*]+)/g;
    var m;
    while ((m = metaRe.exec(head))) {
        var key = m[1];
        var val = m[2].trim();
        if (key in scriptInfo && key !== "rawScript") scriptInfo[key] = val;
    }

    var requestHandler = null;
    var initedPayload = null;
    var updateAlertPayload = null;
    var booted = false;

    var lxApi = {
        EVENT_NAMES: EVENT_NAMES,
        version: "2.0.0",
        env: "mobile",
        currentScriptInfo: scriptInfo,
        on: function (eventName, handler) {
            if (eventName !== EVENT_NAMES.request) return Promise.reject(new Error("The event is not supported: " + eventName));
            requestHandler = handler;
            return Promise.resolve();
        },
        send: function (eventName, data) {
            if (eventName === EVENT_NAMES.inited) {
                if (booted) return Promise.reject(new Error("Script is inited"));
                booted = true;
                initedPayload = data || {};
                return Promise.resolve();
            }
            if (eventName === EVENT_NAMES.updateAlert) {
                if (updateAlertPayload) return Promise.reject(new Error("The update alert can only be called once."));
                updateAlertPayload = data || {};
                if (data && data.log) console.warn("[lx-runtime] 源更新提示:", String(data.log).slice(0, 200));
                return Promise.resolve();
            }
            return Promise.reject(new Error("The event is not supported: " + eventName));
        },
        request: function (url, options, callback) {
            return httpRequest(url, options || {}, callback, requestTimeout);
        },
        utils: {
            crypto: {
                md5: function (input) {
                    if (input instanceof Uint8Array || (input && typeof input === "object" && typeof input.length === "number" && !(typeof input === "string"))) {
                        return CryptoJS.MD5(toWordArray(input)).toString();
                    }
                    return CryptoJS.MD5(String(input)).toString();
                },
                aesEncrypt: function (buffer, mode, key, iv) {
                    // 对齐 Node createCipheriv(mode, key, iv):块模式默认 PKCS7 填充
                    var parts = String(mode || "").toLowerCase().split("-");
                    var seg = parts[2] || "cbc";
                    var cipherCfg = { mode: CryptoJS.mode[(seg || "cbc").toUpperCase()] };
                    if (iv !== undefined && iv !== null) cipherCfg.iv = toWordArray(iv);
                    if (seg !== "ecb") {
                        if (cipherCfg.iv === undefined) throw new Error("aesEncrypt: 缺少 iv");
                    }
                    var cipher = CryptoJS.AES.encrypt(toWordArray(buffer), toWordArray(key), cipherCfg);
                    return wordArrayToBuffer(cipher.ciphertext);
                },
                rsaEncrypt: function () {
                    throw new Error("lx.utils.crypto.rsaEncrypt 暂不支持(现有音源未使用)");
                },
                randomBytes: function (size) {
                    var wa = CryptoJS.lib.WordArray.random(size);
                    return wordArrayToBuffer(wa);
                },
            },
            buffer: {
                from: function (arg, enc) {
                    return LxBuffer(arg, enc);
                },
                bufToString: function (buf, format) {
                    return LxBuffer(buf, "binary").toString(format);
                },
            },
            zlib: {
                inflate: function () {
                    return Promise.reject(new Error("lx.utils.zlib 暂不支持(现有音源未使用)"));
                },
                deflate: function () {
                    return Promise.reject(new Error("lx.utils.zlib 暂不支持(现有音源未使用)"));
                },
            },
        },
    };

    function httpRequest(url, options, callback, defaultTimeout) {
        var method = (options.method || "get").toUpperCase();
        var headers = {};
        if (options.headers) {
            for (var k in options.headers) {
                if (Object.prototype.hasOwnProperty.call(options.headers, k) && typeof options.headers[k] === "string") {
                    headers[k] = options.headers[k];
                }
            }
        }

        // needle 语义:body > form > formData
        var data;
        var contentType = (function () {
            for (var k in headers) {
                if (k.toLowerCase() === "content-type") return headers[k];
            }
            return null;
        })();

        if (options.body !== undefined && options.body !== null) {
            data = options.body;
            if (typeof data === "object" && !(data instanceof Uint8Array)) {
                if (contentType && contentType.toLowerCase().indexOf("json") !== -1) {
                    data = JSON.stringify(data);
                    if (!contentType) headers["Content-Type"] = "application/json";
                } else {
                    // needle 默认把对象表单编码
                    data = formEncode(data);
                    if (!contentType) headers["Content-Type"] = "application/x-www-form-urlencoded";
                }
            }
        } else if (options.form !== undefined && options.form !== null) {
            data = formEncode(options.form);
            if (!contentType) headers["Content-Type"] = "application/x-www-form-urlencoded";
        } else if (options.formData !== undefined && options.formData !== null) {
            callback(new Error("lx.request: formData 暂不支持"));
            return function () {};
        }

        var timeout = typeof options.timeout === "number" && options.timeout > 0
            ? Math.min(options.timeout, 30000)
            : defaultTimeout;

        var axiosCfg = {
            method: method,
            url: url,
            headers: headers,
            timeout: timeout,
            maxRedirects: typeof options.follow_max === "number" ? options.follow_max : 5,
            // 保持响应为原始文本,再自行 JSON.parse,对齐 preload 的行为
            transformResponse: [function (d) { return d; }],
        };
        if (data !== undefined) axiosCfg.data = data;
        if (method === "GET" && data !== undefined) axiosCfg.url = url;

        var settled = false;
        if (global.LX_DEBUG) console.log("[lx-http]", method, url, data !== undefined ? "body:" + String(data).slice(0, 100) : "");
        var done = function (err, resp, body) {
            if (settled) return;
            settled = true;
            try { callback(err, resp, body); } catch (e) { console.error("[lx-runtime] 回调异常:", e && e.message); }
        };

        var abortController = typeof AbortController === "function" ? new AbortController() : null;
        if (abortController) axiosCfg.signal = abortController.signal;

        axios
            .request(axiosCfg)
            .then(function (response) {
                if (global.LX_DEBUG) console.log("[lx-http]", response.status, "←", url, (typeof response.data === "string" ? response.data : "").slice(0, 150).replace(/\s+/g, " "));
                var rawBody = typeof response.data === "string" ? response.data : "";
                if (response.data && typeof response.data !== "string") {
                    try { rawBody = JSON.stringify(response.data); } catch (e) { rawBody = String(response.data); }
                }
                var parsed = rawBody;
                try { parsed = JSON.parse(rawBody); } catch (e) { /* 保持字符串 */ }
                done(null, {
                    statusCode: response.status,
                    statusMessage: response.statusText || "",
                    headers: response.headers,
                    bytes: rawBody.length,
                    body: parsed,
                }, parsed);
            })
            .catch(function (err) {
                var resp = err && err.response;
                if (resp) {
                    // HTTP 非 2xx:needle 依旧回调正常 resp,脚本自行判断 statusCode
                    var rawBody2 = typeof resp.data === "string" ? resp.data : "";
                    var parsed2 = rawBody2;
                    try { parsed2 = JSON.parse(rawBody2); } catch (e) { /* 保持字符串 */ }
                    done(null, {
                        statusCode: resp.status,
                        statusMessage: resp.statusText || "",
                        headers: resp.headers,
                        bytes: rawBody2.length,
                        body: parsed2,
                    }, parsed2);
                } else {
                    if (global.LX_DEBUG) console.log("[lx-http] 请求失败:", url, "->", (err && (err.code || err.message)) || "unknown");
                    done(err || new Error("request failed"), null, null);
                }
            });

        return function cancel() {
            if (abortController && !settled) abortController.abort();
        };
    }

    function formEncode(obj) {
        var parts = [];
        for (var k in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, k)) {
                parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(obj[k] === null || obj[k] === undefined ? "" : obj[k]));
            }
        }
        return parts.join("&");
    }

    // 以非严格模式执行脚本(LX 脚本按宿主非严格环境编写,含混淆产物的八进制等写法);
    // 通过形参遮蔽宿主全局,脚本只能看到注入的运行时。
    // 注意:真实宿主中 contextBridge 会把 lx 暴露成真正的全局变量,
    // 脚本可能直接使用裸标识符 `lx.xxx`(不经过 globalThis),因此 `lx` 必须单独注入
    var wrapper = new Function(
        "globalThis", "window", "self", "lx",
        "console", "setTimeout", "setInterval", "clearTimeout", "clearInterval",
        "require", "module", "exports", "process", "Buffer",
        "fetch", "URL", "URLSearchParams", "XMLHttpRequest", "WebSocket", "document", "navigator",
        scriptText
    );
    var sandboxGlobal = { lx: lxApi };

    // fetch shim:Electron renderer 原生有 fetch,部分脚本(Hei/杰翔等)直接使用;
    // 用 axios 兜底实现 WHATWG Response 的最小面
    var fetchShim = function (url, options) {
        options = options || {};
        var headers = {};
        if (options.headers) {
            for (var k in options.headers) {
                if (Object.prototype.hasOwnProperty.call(options.headers, k)) headers[k] = options.headers[k];
            }
        }
        var body = options.body;
        if (body && typeof body === "object" && !(body instanceof Uint8Array) && typeof body !== "string") {
            try { body = JSON.stringify(body); } catch (e) { /* 保持 */ }
        }
        return axios
            .request({
                method: (options.method || "GET").toUpperCase(),
                url: String(url),
                headers: headers,
                data: body,
                timeout: requestTimeout,
                maxRedirects: 5,
                validateStatus: function () { return true; },
                transformResponse: [function (d) { return d; }],
            })
            .then(function (response) {
                var raw = typeof response.data === "string" ? response.data : "";
                return {
                    ok: response.status >= 200 && response.status < 300,
                    status: response.status,
                    statusText: response.statusText || "",
                    headers: {
                        get: function (name) {
                            return response.headers[String(name).toLowerCase()] !== undefined
                                ? response.headers[String(name).toLowerCase()]
                                : null;
                        },
                    },
                    text: function () { return Promise.resolve(raw); },
                    json: function () { return Promise.resolve(JSON.parse(raw)); },
                };
            });
    };

    var bootedPromise = new Promise(function (resolve, reject) {
        var timer = setTimeout(function () {
            reject(new Error("LX 音源初始化超时(未在 " + bootTimeout + "ms 内发送 inited)"));
        }, bootTimeout);
        var onInit = function () {
            clearTimeout(timer);
            resolve(makeRuntime());
        };

        // send('inited') 是同步回调,先包装 lxApi.send 以触发 onInit
        // 注意:rawSend 内部会同步置位 booted,必须在调用前快照,否则 inited 永远不会 resolve
        var rawSend = lxApi.send;
        lxApi.send = function (eventName, data) {
            var wasBooted = booted;
            var p = rawSend(eventName, data);
            if (eventName === EVENT_NAMES.inited && !wasBooted) {
                // 延后一拍,等 send 的 Promise 链走完
                Promise.resolve(p).then(onInit, function () {}).catch(function () {});
            }
            return p;
        };

        try {
            wrapper(
                sandboxGlobal, sandboxGlobal, sandboxGlobal, lxApi,
                console, setTimeout, setInterval, clearTimeout, clearInterval,
                undefined, undefined, undefined, undefined, undefined,
                fetchShim, undefined, undefined, undefined, undefined, undefined, undefined
            );
            if (global.LX_DEBUG) console.log("[boot] 脚本顶层执行完成");
        } catch (err) {
            clearTimeout(timer);
            reject(new Error("LX 音源脚本执行失败: " + (err && err.message)));
        }
    });

    function normalizeQualitys(q) {
        if (Array.isArray(q)) return q.map(String);
        if (typeof q === "string" && q) return q.split(",");
        return [];
    }

    function makeRuntime() {
        var sources = (initedPayload && initedPayload.sources) || {};
        var supported = {};
        for (var key in sources) {
            if (!Object.prototype.hasOwnProperty.call(sources, key)) continue;
            var s = sources[key];
            if (!s || s.type !== "music") continue;
            supported[key] = {
                actions: s.actions || ["musicUrl"],
                qualitys: normalizeQualitys(s.qualitys),
            };
        }
        return {
            scriptInfo: scriptInfo,
            updateAlert: updateAlertPayload,
            sources: supported,
            isSourceSupported: function (source) {
                return !!supported[source];
            },
            getSupportedQualitys: function (source) {
                return (supported[source] && supported[source].qualitys.slice()) || [];
            },
            /** 取音乐链接,对齐宿主 request 事件协议 */
            getMusicUrl: function (source, musicInfo, quality) {
                if (!requestHandler) return Promise.reject(new Error("LX 音源未注册 request 事件"));
                if (!supported[source]) return Promise.reject(new Error("该 LX 音源不支持平台: " + source));
                return Promise.resolve()
                    .then(function () {
                        return requestHandler({ source: source, action: "musicUrl", info: { musicInfo: musicInfo, type: quality } });
                    })
                    .then(function (url) {
                        if (typeof url !== "string" || url.length > 2048 || !/^https?:/.test(url)) {
                            throw new Error("LX 音源返回了非法的链接");
                        }
                        return url;
                    });
            },
        };
    }

    return bootedPromise;
}

return { boot: boot, EVENT_NAMES: EVENT_NAMES };

})();

/* ===================== 平台搜索(内嵌) ===================== */
var PlatformSearch = (function () {
const axios = require("axios");
const CryptoJS = require("crypto-js");
const qs = require("qs");
const bigInt = require("big-integer");
const he = require("he");

const UA_PC =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0.0.0 Safari/537.36";

/* ============================== 酷我 kw ============================== */

const kw = {
    async searchMusic(query, page) {
        const res = (
            await axios.get("http://search.kuwo.cn/r.s", {
                params: {
                    all: query,
                    ft: "music",
                    itemset: "web_2013",
                    client: "kt",
                    pn: page - 1,
                    rn: 30,
                    rformat: "json",
                    encoding: "utf8",
                    pcjson: 1,
                },
            })
        ).data;
        const songs = (res.abslist || [])
            .filter((_) => _?.payInfo?.listen_fragment !== "1")
            .map((_) => {
                const rid = _.MUSICRID.replace("MUSIC_", "");
                return {
                    id: rid,
                    songmid: rid, // LX 取源字段
                    title: he.decode(_.NAME || ""),
                    artist: he.decode(_.ARTIST || ""),
                    album: he.decode(_.ALBUM || ""),
                    albumId: _.ALBUMID,
                    artistId: _.ARTISTID,
                    duration: Number(_.DURATION) || undefined,
                    artwork: _.web_albumpic_short
                        ? `https://img4.kuwo.cn/star/albumcover/256${_.web_albumpic_short.slice(
                              _.web_albumpic_short.indexOf("/")
                          )}`
                        : undefined,
                };
            });
        return { isEnd: (+res.PN + 1) * +res.RN >= +res.TOTAL, data: songs };
    },
};

/* ============================== 酷狗 kg ============================== */

const kg = {
    async searchMusic(query, page) {
        const res = (
            await axios.get("http://mobilecdn.kugou.com/api/v3/search/song", {
                headers: { "User-Agent": UA_PC },
                params: { format: "json", keyword: query, page, pagesize: 30, showtype: 1 },
            })
        ).data;
        const songs = (res.data?.info || [])
            .filter((_) => _.privilege === 0 || _.privilege === 8)
            .map((_) => ({
                id: _.hash,
                hash: _.hash, // LX 取源字段
                title: _.songname,
                artist:
                    _.singername ??
                    (_.authors?.map((a) => a?.author_name ?? "")?.join(", ") ||
                        _.filename?.split("-")?.[0]?.trim()),
                album: _.album_name ?? _.remark,
                album_id: _.album_id,
                album_audio_id: _.album_audio_id,
                artwork: _.album_sizable_cover
                    ? _.album_sizable_cover.replace("{size}", "400")
                    : undefined,
                "320hash": _["320hash"],
                sqhash: _.sqhash,
                origin_hash: _.origin_hash,
            }));
        return { isEnd: page * 30 >= res.data.total, data: songs };
    },
};

/* ============================== 网易云 wy ============================== */

function weapiRandomSecret() {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let s = "";
    for (let i = 0; i < 16; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    return s;
}

function weapiAesEncrypt(text, key) {
    return CryptoJS.AES.encrypt(CryptoJS.enc.Utf8.parse(text), CryptoJS.enc.Utf8.parse(key), {
        iv: CryptoJS.enc.Utf8.parse("0102030405060708"),
        mode: CryptoJS.mode.CBC,
    }).toString();
}

function weapiRsaEncrypt(text) {
    const reversed = text.split("").reverse().join("");
    const hex = reversed
        .split("")
        .map((ch) => ch.charCodeAt(0).toString(16))
        .join("");
    const res = bigInt(hex, 16)
        .modPow(
            bigInt("010001", 16),
            bigInt(
                "00e0b509f6259df8642dbc35662901477df22677ec152b5ff68ace615bb7b725152b3ab17a876aea8a5aa76d2e417629ec4ee341f56135fccf695280104e0312ecbda92557c93870114af6c9d05c4f7f0c3685b7a46bee255932575cce10b424d813cfe4875d3e82047b97ddef52741d546b8e289dc6935b3ece0462db0a22b8e7",
                16
            )
        )
        .toString(16);
    return "0".repeat(256 - res.length) + res;
}

function getParamsAndEnc(text) {
    const rand = weapiRandomSecret();
    return {
        params: weapiAesEncrypt(weapiAesEncrypt(text, "0CoJUm6Qyw8W8jud"), rand),
        encSecKey: weapiRsaEncrypt(rand),
    };
}

const wy = {
    async searchMusic(query, page) {
        const data = {
            s: query,
            limit: 30,
            type: 1,
            offset: (page - 1) * 30,
            csrf_token: "",
        };
        const res = (
            await axios.post(
                "https://music.163.com/weapi/search/get",
                qs.stringify(getParamsAndEnc(JSON.stringify(data))),
                {
                    headers: {
                        authority: "music.163.com",
                        "user-agent": UA_PC,
                        "content-type": "application/x-www-form-urlencoded",
                        origin: "https://music.163.com",
                        referer: "https://music.163.com/search/",
                    },
                }
            )
        ).data;
        const songs = (res.result?.songs || [])
            .filter(
                (_) => (_.fee === 0 || _.fee === 8) && (!_.privilege || _.privilege?.st >= 0)
            )
            .map((_) => ({
                id: String(_.id),
                songmid: String(_.id), // LX 取源字段
                title: _.name,
                artist: (_.ar || []).map((a) => a.name).join(", "),
                album: _.al?.name,
                albumId: _.al?.id,
                artistId: _.ar?.[0]?.id,
                duration: Math.round((_.dt || 0) / 1000),
                artwork: _.al?.picUrl,
            }));
        return { isEnd: res.result?.songCount <= page * 30, data: songs };
    },
};

/* ============================== 咪咕 mg ============================== */
// 移植自 lx-music-desktop musicSdk/mg/musicSearch.js(jadeite v3 签名接口)

function mgCreateSignature(time, str) {
    const deviceId = "963B7AA0D21511ED807EE5846EC87D20";
    const signatureMd5 = "6cdc72a439cef99a3418d2a78aa28c73";
    const sign = CryptoJS.MD5(
        `${str}${signatureMd5}yyapp2d16148780a1dcc7408e06336b98cfd50${deviceId}${time}`
    ).toString();
    return { sign, deviceId };
}

const mg = {
    async searchMusic(query, page) {
        const time = Date.now().toString();
        const signData = mgCreateSignature(time, query);
        const res = (
            await axios.get(
                `https://jadeite.migu.cn/music_search/v3/search/searchAll?isCorrect=0&isCopyright=1&searchSwitch=%7B%22song%22%3A1%2C%22album%22%3A0%2C%22singer%22%3A0%2C%22tagSong%22%3A1%2C%22mvSong%22%3A0%2C%22bestShow%22%3A1%2C%22songlist%22%3A0%2C%22lyricSong%22%3A0%7D&pageSize=30&text=${encodeURIComponent(
                    query
                )}&pageNo=${page}&sort=0&sid=USS`,
                {
                    headers: {
                        uiVersion: "A_music_3.6.1",
                        deviceId: signData.deviceId,
                        timestamp: time,
                        sign: signData.sign,
                        channel: "0146921",
                        "User-Agent":
                            "Mozilla/5.0 (Linux; U; Android 11.0.0) AppleWebKit/534.30 (KHTML, like Gecko) Version/4.0 Mobile Safari/534.30",
                    },
                }
            )
        ).data;
        const rawList = [];
        const ids = new Set();
        for (const group of res.songResultData?.resultList || []) {
            for (const data of group || []) {
                if (!data.songId || !data.copyrightId || ids.has(data.copyrightId)) continue;
                ids.add(data.copyrightId);
                rawList.push(data);
            }
        }
        const songs = rawList.map((data) => {
            let img = data.img3 || data.img2 || data.img1 || null;
            if (img && !/^https?:/.test(img)) img = "http://d.musicapp.migu.cn" + img;
            return {
                id: data.copyrightId,
                songmid: data.songId, // LX musicInfo.songmid(mg 的 songId)
                copyrightId: data.copyrightId, // LX 取源字段
                title: data.name,
                artist: (data.singerList || []).map((s) => s.name).join(", "),
                album: data.album,
                albumId: data.albumId,
                artwork: img,
            };
        });
        return {
            isEnd: songs.length < 30,
            data: songs,
        };
    },
};

/* ============================== QQ tx ============================== */
// 移植自 lx-music-desktop musicSdk/tx(u.y.qq.com musicu.fcg + zzcSign 签名)

const ZZC_PART_1 = [23, 14, 6, 36, 16, 40, 7, 19];
const ZZC_PART_2 = [16, 1, 32, 12, 19, 27, 8, 5];
const ZZC_SCRAMBLE = [
    89, 39, 179, 150, 218, 82, 58, 252, 177, 52, 186, 123, 120, 64, 242, 133, 143, 161, 121, 179,
];

function zzcSign(text) {
    const hash = CryptoJS.SHA1(text).toString();
    const part1 = ZZC_PART_1.map((i) => hash[i]).join("");
    const part2 = ZZC_PART_2.map((i) => hash[i]).join("");
    const bytes = ZZC_SCRAMBLE.map((v, i) => v ^ parseInt(hash.substr(i * 2, 2), 16));
    // 手写 base64(两端都不可依赖 Buffer)
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let b64 = "";
    for (let i = 0; i < bytes.length; i += 3) {
        const b1 = bytes[i];
        const b2 = i + 1 < bytes.length ? bytes[i + 1] : -1;
        const b3 = i + 2 < bytes.length ? bytes[i + 2] : -1;
        b64 += chars[b1 >> 2];
        b64 += chars[((b1 & 3) << 4) | (b2 >= 0 ? b2 >> 4 : 0)];
        b64 += b2 < 0 ? "=" : chars[((b2 & 15) << 2) | (b3 >= 0 ? b3 >> 6 : 0)];
        b64 += b3 < 0 ? "=" : chars[b3 & 63];
    }
    return ("zzc" + part1 + b64.replace(/[+/=]/g, "") + part2).toLowerCase();
}

function txGetSearchId() {
    let guid = "";
    for (let i = 0; i < 32; i++) guid += Math.floor(Math.random() * 16).toString(16);
    return guid.toUpperCase() + String(Math.floor(Math.random() * 100000)).padStart(5, "0");
}

const tx = {
    async searchMusic(query, page) {
        const body = {
            comm: {
                _channelid: "0",
                _os_version: "6.2.9200-2",
                ct: "19",
                cv: "2151",
                guid: "1F70E520B2EAA7D25E11760783C53CA9",
                patch: "118",
                psrf_access_token_expiresAt: 0,
                psrf_qqaccess_token: "",
                psrf_qqopenid: "",
                psrf_qqunionid: "",
                tmeAppID: "qqmusic",
                tmeLoginType: 0,
                uin: "0",
                wid: "7223299733393904640",
            },
            "music.search.SearchCgiService": {
                module: "music.search.SearchCgiService",
                method: "DoSearchForQQMusicDesktop",
                param: {
                    grp: 1,
                    num_per_page: 30,
                    page_num: page,
                    query,
                    remoteplace: "txt.newclient.top",
                    search_type: 0,
                    searchid: txGetSearchId(),
                },
            },
        };
        const sign = zzcSign(JSON.stringify(body));
        const res = await axios.post(
            `https://u.y.qq.com/cgi-bin/musics.fcg?sign=${sign}`,
            JSON.stringify(body),
            {
                headers: {
                    "User-Agent": "QQMusic 14090508(android 12)",
                    "Content-Type": "application/json",
                },
            }
        );
        const req = res.data?.["music.search.SearchCgiService"] ?? res.data?.req;
        if (!req || res.data.code !== 0 || req.code !== 0) throw new Error("QQ 搜索接口返回异常");
        const songs = (req.data?.body?.song?.list || [])
            .filter((item) => item.file?.media_mid)
            .map((item) => ({
                id: item.mid,
                songmid: item.mid, // LX musicInfo.songmid(QQ song mid)
                strMediaMid: item.file.media_mid,
                songId: item.id,
                title: item.title,
                artist: (item.singer || []).map((s) => s.name).join(", "),
                album: item.album?.name,
                albumId: item.album?.mid,
                duration: item.interval || undefined,
                artwork: item.album?.mid
                    ? `https://y.gtimg.cn/music/photo_new/T002R500x500M000${item.album.mid}.jpg`
                    : item.singer?.[0]?.mid
                      ? `https://y.gtimg.cn/music/photo_new/T001R500x500M000${item.singer[0].mid}.jpg`
                      : undefined,
            }));
        return { isEnd: songs.length < 30, data: songs };
    },
};

/* ============================== 公共映射 ============================== */

/** MusicFree MusicItem -> LX 扁平 musicInfo(kg 用 hash,mg 用 copyrightId+songmid,tx 用 songmid+strMediaMid) */
function toLxMusicInfo(platform, musicItem) {
    const info = {
        songmid: musicItem.songmid ?? musicItem.id,
        hash: musicItem.hash ?? musicItem.id,
        name: musicItem.title,
        singer: musicItem.artist,
        albumName: musicItem.album,
        albumId: musicItem.albumId,
        interval: null,
        img: musicItem.artwork ?? null,
    };
    if (platform === "kg") info.hash = musicItem.hash ?? musicItem.id;
    if (platform === "mg") {
        info.copyrightId = musicItem.copyrightId ?? musicItem.id;
        info.songmid = musicItem.songmid ?? musicItem.id;
    }
    if (platform === "tx") {
        info.strMediaMid = musicItem.strMediaMid ?? musicItem.songmid ?? musicItem.id;
        info.songId = musicItem.songId ?? null;
        info.albumMid = musicItem.albumId ?? null;
    }
    return info;
}

const PLATFORM_NAMES = {
    kw: "酷我音乐",
    kg: "酷狗音乐",
    wy: "网易云音乐",
    mg: "咪咕音乐",
    tx: "QQ音乐",
};

return { kw, kg, wy, mg, tx, toLxMusicInfo, PLATFORM_NAMES };

})();

/* ===================== 插件主体 ===================== */

var QUALITY_CHAIN = {"low":["128k","192k","320k","flac","flac24bit","hires"],"standard":["320k","192k","128k","flac","flac24bit","hires"],"high":["flac","flac24bit","hires","320k","192k","128k"],"super":["flac24bit","hires","master","sky","jymaster","flac","320k","192k","128k"]};
var __lxBootPromise = null;

function ensureLx() {
    if (!__lxBootPromise) {
        __lxBootPromise = LXRuntime.boot(LX_SCRIPT, { bootTimeout: 45000, requestTimeout: 9000 });
        __lxBootPromise.catch(function (e) {
            console.warn("[栖弦音源-网易云音乐] LX 音源初始化失败:", e && e.message);
        });
    }
    return __lxBootPromise;
}

module.exports = {
    platform: "栖弦音源-网易云音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/lx2musicfree/%E6%A0%96%E5%BC%A6%E9%9F%B3%E6%BA%90/%E7%BD%91%E6%98%93%E4%BA%91%E9%9F%B3%E4%B9%90/index.js",
    description: "网易云音乐 · LX 音源「栖弦Dev1.1.2蛊」移植(搜索=官方接口,取源=LX脚本)",
    supportedSearchType: ["music"],

    async search(query, page, type) {
        if (type !== "music") return { isEnd: true, data: [] };
        return PlatformSearch["wy"].searchMusic(query, page);
    },

    async getMediaSource(musicItem, quality) {
        const lx = await ensureLx();
        const supported = lx.getSupportedQualitys("wy");
        const chain = QUALITY_CHAIN[quality] || QUALITY_CHAIN.low;
        const lxQuality = chain.find((q) => supported.includes(q));
        if (!lxQuality) return null;
        const info = PlatformSearch.toLxMusicInfo("wy", musicItem);
        const url = await lx.getMusicUrl("wy", info, lxQuality);
        return {
            url,
            headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36" },
            maxAge: 600,
        };
    },
};
