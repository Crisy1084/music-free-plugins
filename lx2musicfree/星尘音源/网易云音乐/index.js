/**
 * 星尘音源-网易云音乐 v0.0.1
 * 由 lx2musicfree 生成:2026-12-15
 * LX 音源:星尘音乐源 v1.1.0
 * 搜索:网易云音乐官方接口;取源:LX 脚本(星尘音源)
 */
"use strict";

var LX_SCRIPT = "/*\n * @name 星尘音乐源\n * @description 全平台多源音源 · 星尘自研调度内核，多接口竞速、校验、缓存、打分\n * @version 1.1.0\n * @base 星尘音乐源·终章 1.1.0 (2026-11-15)\n * @note 竞速调度引擎统一接口池 std_* 子源并发择优，自动降级、宿主与后缀校验、体积防伪\n */\nconst { EVENT_NAMES, request, on, send } = globalThis.lx;\nconst XINGCHEN_KEY = '199c87dfb00e56ff8fd604c8adadafcece8f08d490a327ba78067bc1a3736663';\nconst NKI_KEY = 'ed34917b6e3ca97d609a82e73c82599c176a07a4bcad5f5f7ab4ee95b3fa90ba';\nconst HYW_KEY = '6C1F-53W0-GRKI-EVFG';\nconst CUNYU_TOKEN= 'mwu4zgfLyMiYmMzIzdm5mZiYnZbLzwm4';\nconst MIGU_KEY = '60b0413e3e00aecbd56257f60e803e02';\nconst IKUN_KEY = 'IKM-P18300001-HBtJk8EzMwCBW1v6-t4';\nconst IKUN_KEY2 = 'IKM-P79900001-787LKHVGzFxOQFIc-vM';\nconst CACHE_TTL = 20 * 60 * 1000;\nconst CACHE_MAX = 300;\nconst INFLIGHT_MAX = 5;\nconst PENDING_MAX = 6;\nconst PENDING_MAX_AGE = 120 * 1000;\nconst STATS_DECAY = 0.99;\nconst STATS_LIMIT = 200;\nconst MIN_SAMPLES = 3;\nconst NO_SOURCE_TTL = 30 * 60 * 1000;\nconst PLAY_LEVEL = '320k';\nconst STRICT_LEVELS = ['master', 'jymaster', 'hires', 'flac24bit', 'flac', 'atmos', 'atmos_plus', 'sky', 'jyeffect'];\nconst PLAY_TOTAL_TIMEOUT = 8000;\nconst DOWNLOAD_TOTAL_TIMEOUT = 10000;\nconst SIZE_PROBE_TIMEOUT = 5000;\nconst LOG_SUBSOURCE = false;\nconst STRICT_HOST = false;\nconst STRICT_SUFFIX = true;\nconst ENABLE_SIZE_CHECK = true;\nconst LOG_SIZE_CHECK = true;\nconst SOURCE_STEP_GAP = 0;\nconst KW_FALLBACK = {\ntx: true,\nwy: true,\nkg: true,\nmg: true,\n};\nconst KW_FALLBACK_DELAY = 500;\nconst ENABLE_MIGU_MAGIC = true;\nconst MIGU_REVERSE_RULES = {\n'hires': [\n{ re: /\\/歌曲下载\\/flac\\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },\n{ re: /\\/标清高清\\/MP3_(128|320)_16_Stero\\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },\n{ re: /\\/歌曲下载\\/MP3_(128|320)_16_Stero\\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },\n],\n'flac24bit': [\n{ re: /\\/歌曲下载\\/flac\\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },\n{ re: /\\/标清高清\\/MP3_(128|320)_16_Stero\\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },\n{ re: /\\/歌曲下载\\/MP3_(128|320)_16_Stero\\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },\n],\n'flac': [\n{ re: /\\/歌曲下载\\/flac_24bit\\//i, to: '/歌曲下载/flac/', ext: '.flac' },\n{ re: /\\/标清高清\\/MP3_(128|320)_16_Stero\\//i, to: '/歌曲下载/flac/', ext: '.flac' },\n{ re: /\\/歌曲下载\\/MP3_(128|320)_16_Stero\\//i, to: '/歌曲下载/flac/', ext: '.flac' },\n],\n'320k': [\n{ re: /\\/歌曲下载\\/flac_24bit\\//i, to: '/标清高清/MP3_320_16_Stero/', ext: '.mp3' },\n{ re: /\\/歌曲下载\\/flac\\//i, to: '/标清高清/MP3_320_16_Stero/', ext: '.mp3' },\n{ re: /\\/标清高清\\/MP3_128_16_Stero\\//i, to: '/标清高清/MP3_320_16_Stero/', ext: '.mp3' },\n{ re: /\\/歌曲下载\\/MP3_(128|320)_16_Stero\\//i, to: '/标清高清/MP3_320_16_Stero/', ext: '.mp3' },\n],\n'128k': [\n{ re: /\\/歌曲下载\\/flac_24bit\\//i, to: '/标清高清/MP3_128_16_Stero/', ext: '.mp3' },\n{ re: /\\/歌曲下载\\/flac\\//i, to: '/标清高清/MP3_128_16_Stero/', ext: '.mp3' },\n{ re: /\\/标清高清\\/MP3_320_16_Stero\\//i, to: '/标清高清/MP3_128_16_Stero/', ext: '.mp3' },\n{ re: /\\/歌曲下载\\/MP3_(128|320)_16_Stero\\//i, to: '/标清高清/MP3_128_16_Stero/', ext: '.mp3' },\n],\n'master': [],\n'atmos': [],\n'atmos_plus': [],\n};\nconst PLAY_ORDER = {\ntx: ['tx_cy', 'tx_ly', 'tx_yx', 'tx_ht', 'tx_ikun', 'tx_nki', 'tx_tang', 'tx_xhs', 'tx_hyw', 'tx_ikun2', 'tx_zddyr', 'tx_anime'],\nwy: ['wy_cy', 'wy_ikun', 'wy_ikun_key', 'wy_nx', 'wy_hyw', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', 'wy_gdstudio', 'wy_anime', 'wy_cy2'],\nkg: ['kg_ht', 'kg_zddyr', 'kg_hyw', 'kg_ikun', 'kg_ikun2', 'kg_anime'],\nkw: ['kw_mobi', 'kw_car', 'kw_zx', 'kw_ht', 'kw_ikun', 'kw_ikun2', 'kw_anime'],\nmg: ['mg_sy', 'mg_wen', 'mg_zddyr', 'mg_zddyr2'],\n};\nconst DOWNLOAD_ORDER = {\ntx: {\nmaster: ['tx_yx', 'tx_ly', 'tx_ht', 'tx_zddyr', 'tx_ikun', 'tx_ikun2', 'tx_anime'],\natmos_plus: ['tx_ly', 'tx_yx', 'tx_ht', 'tx_ikun', 'tx_ikun2'],\natmos: ['tx_ly', 'tx_yx', 'tx_ht', 'tx_ikun', 'tx_ikun2', 'tx_anime', 'tx_tang'],\njyeffect: ['tx_ly'],\nsky: ['tx_ly'],\nhires: ['tx_ly', 'tx_yx', 'tx_ikun', 'tx_ikun2', 'tx_tang'],\nflac24bit: ['tx_ly', 'tx_ht', 'tx_hyw', 'tx_yx', 'tx_ikun', 'tx_ikun2', 'tx_tang'],\nflac: ['tx_ly', 'tx_ht', 'tx_hyw', 'tx_yx', 'tx_ikun', 'tx_ikun2', 'tx_cy', 'tx_tang', 'tx_anime'],\n},\nwy: {\nmaster: ['wy_ikun', 'wy_ikun_key', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun2',],\njymaster: ['wy_ikun', 'wy_ikun_key', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun2', ],\natmos: ['wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_ikun', 'wy_ikun_key', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun2', ],\nsky: ['wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', 'wy_cy2'],\njyeffect: ['wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', ],\natmos_plus: ['wy_cy', 'wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_zddyr', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun', 'wy_ikun_key', 'wy_ikun2', 'wy_cy2'],\nhires: ['wy_cy', 'wy_ikun', 'wy_ikun_key', 'wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_hyw', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', ],\nflac24bit: ['wy_cy', 'wy_ikun', 'wy_ikun_key', 'wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_hyw', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', ],\nflac: ['wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nx', 'wy_ikun', 'wy_ikun_key', 'wy_cy', 'wy_hyw', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', 'wy_gdstudio', 'wy_cy2'],\n},\nkg: {\nmaster: ['kg_ht', 'kg_zddyr', 'kg_ikun', 'kg_ikun2', 'kg_anime'],\nhires: ['kg_hyw', 'kg_ht', 'kg_zddyr', 'kg_ikun', 'kg_ikun2'],\natmos: ['kg_ht', 'kg_ikun', 'kg_ikun2'],\nflac24bit: ['kg_hyw', 'kg_ht', 'kg_zddyr', 'kg_ikun', 'kg_ikun2'],\nflac: ['kg_ht', 'kg_zddyr', 'kg_hyw', 'kg_ikun', 'kg_ikun2', 'kg_anime'],\n},\nkw: {\nmaster: ['kw_zx', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun2'],\natmos_plus: ['kw_zx', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun2'],\natmos: ['kw_zx', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun2'],\nhires: ['kw_car', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun2'],\nflac24bit: ['kw_car', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun2'],\nflac: ['kw_car', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun2', 'kw_anime'],\n},\nmg: {\nhires: [ 'mg_wen', 'mg_sy','mg_zddyr', 'mg_zddyr2'],\nflac24bit: [ 'mg_wen', 'mg_sy','mg_zddyr', 'mg_zddyr2'],\nflac: [ 'mg_wen', 'mg_sy','mg_zddyr', 'mg_zddyr2'],\n},\n};\nconst PLATFORM_HOSTS = {\ntx: ['stream.qqmusic.qq.com', 'qqmusic.qq.com', 'bdycdn.cn', 'bdycdn.com', 'tc.qq.com', 'isure6.ptqqmusic.gitv.tv', 'aqqmusic.tc.qq.com', 'ws.stream.qqmusic.qq.com'],\nwy: ['music.126.net', '126.net', 'metingapi.nanorocky.top', 'kuwo.cn', 'kuwo.com', '175.27.166.236'],\nkg: ['kugou.com', 'bdycdn.cn', 'bdycdn.com', 'kuwo.cn', 'kuwo.com', '175.27.166.236'],\nkw: ['kuwo.cn', 'kuwo.com', '175.27.166.236'],\nmg: ['migu.cn', 'freetyst.nf.migu.cn', 'kuwo.cn', 'kuwo.com', '175.27.166.236'],\n};\nfunction hostOk(url, platform) {\nif (!url || !platform) return false;\nconst hosts = PLATFORM_HOSTS[platform];\nif (!hosts) return true;\nconst low = String(url).toLowerCase();\nfor (let i = 0; i < hosts.length; i++) if (low.indexOf(hosts[i]) >= 0) return true;\nreturn false;\n}\nfunction suffixOk(url, quality) {\nconst lowUrl = String(url).toLowerCase();\nif (lowUrl.indexOf('.mflac') >= 0 || lowUrl.indexOf('mgg') >= 0) {\nreturn false;\n}\nconst isLossless = STRICT_LEVELS.indexOf(quality) >= 0;\nif (!isLossless) return true;\nif (quality === 'atmos' || quality === 'atmos_plus') {\nif (lowUrl.indexOf('.mp3') >= 0) return false;\nreturn true;\n}\nif (lowUrl.indexOf('.mp3') >= 0 || lowUrl.indexOf('.m4a') >= 0 || lowUrl.indexOf('m800') >= 0) {\nreturn false;\n}\nreturn true;\n}\nfunction isTrialUrl(url) {\nconst low = String(url || '').toLowerCase();\nlet features = [];\nif (/music\\.163\\.com\\/song\\/media\\/outer\\/url/i.test(low)) features.push('网易云外链');\nif (/\\/outer\\/url/i.test(low) || /\\/song\\/media\\/outer/i.test(low)) features.push('外链跳转器');\nif (/fcg_pyq_play/i.test(low)) features.push('非音频网页');\nif (/\\/rs02[0-9a-z]+\\.mp3/i.test(low)) features.push('QQ铃声截断(RS02)');\nif (/trial|试听|audition|preview|free.?trial/i.test(low)) features.push('trial关键词');\nif (/_30\\.(mp3|flac|m4a|aac)|30s\\.(mp3|flac|m4a|aac)|short\\.(mp3|flac|m4a)/i.test(low)) features.push('30s文件');\nif (/cdn-img\\.gitcode\\.com/i.test(low)) features.push('gitcode假试听');\nreturn features.length > 0 ? features.join(', ') : null;\n}\nfunction log() {\nif (!LOG_SUBSOURCE) return;\ntry {\nconst a = Array.prototype.slice.call(arguments);\nconsole.log.apply(console, a);\n} catch (e) {}\n}\nfunction isValidUrl(u) { return typeof u === 'string' && /^https?:\\/\\//i.test(u); }\nfunction httpsToHttp(u) { return String(u || '').replace(/^https:\\/\\//i, 'http://'); }\nfunction b64Encode(str) {\ntry {\nconst lxBuf = globalThis.lx && globalThis.lx.utils && globalThis.lx.utils.buffer;\nif (lxBuf && lxBuf.from) return lxBuf.bufToString(lxBuf.from(str, 'utf-8'), 'base64');\n} catch (e) {}\ntry {\nif (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf-8').toString('base64');\n} catch (e) {}\ntry { return btoa(unescape(encodeURIComponent(str))); } catch (e) { return ''; }\n}\nfunction parseSize(s) {\nif (!s) return 0;\nif (typeof s === 'number') return s > 0 ? s : 0;\nconst m = String(s).trim().match(/^([\\d.]+)\\s*([KMGT]?)B?$/i);\nif (!m) return 0;\nconst n = parseFloat(m[1]);\nconst unit = (m[2] || '').toUpperCase();\nconst mul = { '': 1, K: 1024, M: 1048576, G: 1073741824, T: 1099511627776 }[unit] || 1;\nreturn n * mul;\n}\nfunction fmtMB(n) { return (n / 1048576).toFixed(1) + 'M'; }\nfunction expectedSize(mi, quality) {\nif (!mi) return 0;\nconst aliases = {\n'hires': ['hires', 'flac24bit'],\n'flac24bit': ['flac24bit', 'hires'],\n'master': ['master', 'flac24bit'],\n'atmos': ['atmos', 'flac24bit'],\n'atmos_plus': ['atmos_plus', 'flac24bit'],\n'sky': ['sky', 'flac24bit'],\n'jyeffect': ['jyeffect', 'flac24bit']\n};\nconst checkKeys = aliases[quality] || [quality];\nif (mi._types) {\nfor (let i = 0; i < checkKeys.length; i++) {\nconst k = checkKeys[i];\nif (mi._types[k] && mi._types[k].size) {\nreturn parseSize(mi._types[k].size);\n}\n}\n}\nif (Array.isArray(mi.types)) {\nfor (let i = 0; i < checkKeys.length; i++) {\nconst k = checkKeys[i];\nfor (let j = 0; j < mi.types.length; j++) {\nif (mi.types[j].type === k) return parseSize(mi.types[j].size);\n}\n}\n}\nreturn 0;\n}\nasync function probeUrl(url) {\ntry {\nconst finalRes = await httpRequest(url, {\nmethod: 'GET',\nheaders: { 'Range': 'bytes=0-0', 'User-Agent': 'Mozilla/5.0 (Linux; Android 13)' },\ntimeout: SIZE_PROBE_TIMEOUT,\n});\nconst h = (finalRes.headers || {});\nconst cr = String(h['content-range'] || '');\nconst m = cr.match(/\\/(\\d+)/);\nlet size = 0;\nif (m) size = parseInt(m[1], 10);\nelse if (h['content-length']) size = parseInt(h['content-length'], 10) || 0;\nreturn { size: size };\n} catch (e) {\nreturn { size: 0 };\n}\n}\nfunction httpRequest(url, options) {\noptions = options || { method: 'GET' };\nreturn new Promise(function (resolve, reject) {\nrequest(url, Object.assign({ timeout: 12000 }, options), function (err, res) {\nif (err) return reject(new Error('请求错误: ' + err.message));\nlet body = res && res.body;\nif (typeof body === 'string') {\nconst t = body.trim();\nif (t.charAt(0) === '{' || t.charAt(0) === '[') { try { body = JSON.parse(t); } catch (e) {} }\n}\nresolve({ statusCode: (res && res.statusCode) || 0, headers: (res && res.headers) || {}, body: body });\n});\n});\n}\nasync function httpGet(url, params, headers) {\nlet full = url;\nif (params) {\nconst qs = Object.keys(params).filter(function (k) { return params[k] !== undefined && params[k] !== null; })\n.map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');\nif (qs) full += (url.indexOf('?') >= 0 ? '&' : '?') + qs;\n}\nconst opts = { method: 'GET' };\nif (headers) opts.headers = headers;\nconst res = await httpRequest(full, opts);\nif (res.statusCode >= 400) throw new Error('HTTP ' + res.statusCode);\nreturn res.body;\n}\nasync function httpPost(url, body, headers) {\nconst opts = { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, headers || {}), body: JSON.stringify(body) };\nconst res = await httpRequest(url, opts);\nif (res.statusCode >= 400) throw new Error('HTTP ' + res.statusCode);\nreturn res.body;\n}\nfunction pickField(obj, paths) {\nfor (let i = 0; i < paths.length; i++) {\nconst ks = paths[i].split('.');\nlet v = obj;\nfor (let j = 0; j < ks.length; j++) {\nif (v == null) { v = undefined; break; }\nconst k = ks[j];\nconst m = k.match(/^([^\\[]+)\\[(\\d+)\\]$/);\nif (m) { const t = v[m[1]]; v = t == null ? undefined : t[parseInt(m[2], 10)]; }\nelse v = v[k];\n}\nif (isValidUrl(v)) return httpsToHttp(v);\n}\nreturn null;\n}\nfunction idOf(mi, platform) {\nif (!mi) return '';\nlet cand = '';\nif (platform === 'tx') cand = mi.songmid || mi.mid || mi.id || '';\nelse if (platform === 'kg') cand = mi.hash || mi.songmid || String(mi.id || '').replace(/^kg_/, '') || '';\nelse if (platform === 'mg') cand = mi.copyrightId || mi.songmid || mi.id || '';\nelse cand = mi.songmid || mi.id || '';\nreturn String(cand).replace(/^(kw_|qq_|wy_|kg_|mg_)/, '');\n}\nfunction miguCopyrightId(mi) {\nif (!mi) return '';\nif (mi.copyrightId) return String(mi.copyrightId);\nconst raw = String(mi.id || mi.songmid || '').replace(/^mg_/, '');\nif (raw && /[A-Za-z]/.test(raw)) return raw;\nreturn '';\n}\nasync function miguInternalId(mi) {\nconst cid = miguCopyrightId(mi);\nif (cid) {\ntry {\nconst info = await httpGet('http://101.200.224.166/musicfree/index.php',\n{ key: MIGU_KEY, action: 'musicInfo', copyright_id: cid });\nif (info && info.music && info.music.id) return String(info.music.id);\n} catch (e) {}\n}\nreturn idOf(mi, 'mg');\n}\nlet xhTk = '', xhTs = 0, xhPrm = null;\nasync function xhGetTk() {\nif (xhTk && Date.now() - xhTs < 240000) return xhTk;\nif (xhPrm) return xhPrm;\nxhPrm = (async () => {\nconst r = await httpGet('https://yy.zddyr.top/lx/api/token.php',\n{ device_id: 'lx-online-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4) },\n{ 'User-Agent': 'lx-music', 'X-Client': 'XingChenMusicSource/v3.2.17 (Android)' });\nif (!r?.data?.token) throw new Error('token.php 无 token');\nxhTk = r.data.token; xhTs = Date.now();\nreturn xhTk;\n})().finally(() => { xhPrm = null; });\nreturn xhPrm;\n}\nconst urlCache = new Map();\nconst sidMap = new Map();\nconst noSourceMap = new Map();\nconst inflight = {};\nconst pending = [];\nlet currentPlayingKey = null;\nconst stats = { play: {}, download: {} };\nfunction markNoSource(source, mid) {\nif (!mid) return;\nnoSourceMap.set(source + ':' + mid, Date.now() + NO_SOURCE_TTL);\n}\nfunction isNoSource(source, mid) {\nif (!mid) return false;\nconst key = source + ':' + mid;\nconst expire = noSourceMap.get(key);\nif (!expire) return false;\nif (Date.now() > expire) { noSourceMap.delete(key); return false; }\nreturn true;\n}\nfunction scoreKey(sid, quality) { return quality ? (sid + '@' + quality) : sid; }\nfunction recOk(action, key, ms) {\nconst s = stats[action];\nif (!s[key]) s[key] = { ok: 0, fail: 0, ms: 0, n: 0 };\nconst e = s[key];\nif (e.n >= STATS_LIMIT) { e.ok *= .5; e.fail *= .5; e.ms *= .5; e.n *= .5; }\ne.ok = e.ok * STATS_DECAY + 1;\ne.fail *= STATS_DECAY;\ne.ms = e.ms * STATS_DECAY + (ms || 0);\ne.n = e.n * STATS_DECAY + 1;\n}\nfunction recFail(action, key) {\nconst s = stats[action];\nif (!s[key]) s[key] = { ok: 0, fail: 0, ms: 0, n: 0 };\nconst e = s[key];\nif (e.n >= STATS_LIMIT) { e.ok *= .5; e.fail *= .5; e.ms *= .5; e.n *= .5; }\ne.fail = e.fail * STATS_DECAY + 1;\ne.ok *= STATS_DECAY;\ne.n = e.n * STATS_DECAY + 1;\n}\nfunction sortByScore(action, list, quality) {\nlist.sort(function (a, b) {\nconst sa = stats[action][scoreKey(a, quality)] || stats[action][a];\nconst sb = stats[action][scoreKey(b, quality)] || stats[action][b];\nif (!sa && !sb) return 0;\nif (!sa) return -1;\nif (!sb) return 1;\nconst ra = sa.ok / (sa.ok + sa.fail + 1);\nconst rb = sb.ok / (sb.ok + sb.fail + 1);\nif (Math.abs(ra - rb) > 0.1) return rb - ra;\nconst msA = sa.n > 0 ? sa.ms / sa.n : Infinity;\nconst msB = sb.n > 0 ? sb.ms / sb.n : Infinity;\nreturn msA - msB;\n});\nreturn list;\n}\nfunction buildCacheKey(source, mi, quality) {\nlet id = '';\nif (source === 'kg') id = (mi && (mi.hash || mi.songmid || String(mi.id || '').replace(/^kg_/, ''))) || '';\nelse if (source === 'mg') id = (mi && (mi.copyrightId || mi.songmid || mi.id)) || '';\nelse id = (mi && (mi.songmid || mi.id || mi.mid)) || '';\nconst title = (mi && (mi.title || mi.name)) || '';\nconst artist = (mi && (mi.artist || mi.singer)) || '';\nconst fb = title + '|' + artist;\nreturn source + ':' + (id || fb) + ':' + quality;\n}\nfunction getCachedUrl(key) {\nconst item = urlCache.get(key);\nif (!item) return null;\nif (Date.now() > item.expireAt) {\nurlCache.delete(key);\nsidMap.delete(String(item.url));\nreturn null;\n}\nreturn item.url;\n}\nfunction setCachedUrl(key, url) {\nif (!isValidUrl(url)) return false;\nconst isPhp = url.toLowerCase().indexOf('.php') >= 0;\nurlCache.set(key, { url: url, expireAt: Date.now() + Math.max(60 * 1000, isPhp ? CACHE_TTL - 15 * 60 * 1000 : CACHE_TTL), ts: Date.now() });\nif (urlCache.size > CACHE_MAX) {\nconst arr = [];\nurlCache.forEach(function (v, k) { arr.push([k, v]); });\narr.sort(function (a, b) { return a[1].ts - b[1].ts; });\nfor (let i = 0; i < arr.length - CACHE_MAX; i++) {\nconst evicted = urlCache.get(arr[i][0]);\nif (evicted) sidMap.delete(String(evicted.url));\nurlCache.delete(arr[i][0]);\n}\n}\nreturn true;\n}\nfunction cleanupCache() {\nconst now = Date.now();\nconst toDel = [];\nurlCache.forEach(function (v, k) { if (now > v.expireAt) toDel.push(k); });\nfor (let i = 0; i < toDel.length; i++) {\nconst v = urlCache.get(toDel[i]);\nif (v) sidMap.delete(String(v.url));\nurlCache.delete(toDel[i]);\n}\nnoSourceMap.forEach(function (expire, key) {\nif (now > expire) noSourceMap.delete(key);\n});\n}\nfunction isPendingExpired(e) { return Date.now() - e.pendingTs >= PENDING_MAX_AGE; }\nfunction cleanupExpiredPending() {\nfor (let i = pending.length - 1; i >= 0; i--) {\nif (isPendingExpired(pending[i])) {\nconst e = pending.splice(i, 1)[0];\nif (e.reject) e.reject(new Error('pending timeout'));\n}\n}\n}\nfunction pumpPendingToInflight() {\ncleanupExpiredPending();\nwhile (Object.keys(inflight).length < INFLIGHT_MAX && pending.length > 0) {\nconst e = pending.shift();\nif (isPendingExpired(e)) { if (e.reject) e.reject(new Error('pending timeout')); continue; }\nstartInflight(e);\n}\n}\nfunction startInflight(entry) {\nentry.ts = Date.now();\ninflight[entry.id] = entry;\n(async function () {\nlet url = null;\ntry { url = await fetchUrlBySource(entry.source, entry.musicInfo, entry.quality); }\ncatch (e) { log(' ⛔ 获取失败 | ' + entry.id + ' | ' + e.message); }\nif (isValidUrl(url)) {\nsetCachedUrl(entry.key, url);\nlog(' ✅ 获取成功 | ' + entry.id);\nif (entry.resolve) entry.resolve(url);\n} else {\nif (entry.reject) entry.reject(new Error('音源返回了无效的播放地址'));\n}\nif (inflight[entry.id] === entry) delete inflight[entry.id];\npumpPendingToInflight();\n})();\n}\nfunction evictOldestInflight(protectId) {\nwhile (Object.keys(inflight).length >= INFLIGHT_MAX) {\nlet oid = null, ots = Infinity;\nfor (const id in inflight) {\nif (id === protectId || id === currentPlayingKey) continue;\nif (inflight[id].ts < ots) { ots = inflight[id].ts; oid = id; }\n}\nif (!oid) break;\nconst e = inflight[oid]; e.pendingTs = Date.now(); delete inflight[oid];\nif (pending.length >= PENDING_MAX) { const d = pending.shift(); if (d.reject) d.reject(new Error('pending overflow')); }\npending.push(e);\n}\n}\nasync function getOrFetchUrl(source, mi, quality) {\nconst key = buildCacheKey(source, mi, quality);\ncurrentPlayingKey = key;\nconst c = getCachedUrl(key);\nif (c) {\nlog(' 💾 命中缓存 | ' + key);\nreturn Promise.resolve({ _url: c, _fromCache: true });\n}\nfor (const id in inflight) {\nif (inflight[id].key === key) {\nreturn inflight[id].promise.then(function (u) { return { _url: u, _fromCache: false }; });\n}\n}\nfor (let i = 0; i < pending.length; i++) {\nif (pending[i].key === key) {\nconst e = pending.splice(i, 1)[0];\nif (isPendingExpired(e)) { if (e.reject) e.reject(new Error('pending timeout')); break; }\nif (Object.keys(inflight).length >= INFLIGHT_MAX) evictOldestInflight(key);\nstartInflight(e);\nreturn e.promise.then(function (u) { return { _url: u, _fromCache: false }; });\n}\n}\ncleanupExpiredPending();\nlet rp, rf;\nconst promise = new Promise(function (res, rej) { rp = res; rf = rej; });\nconst entry = { id: key, key: key, source: source, musicInfo: mi, quality: quality, promise: promise, resolve: rp, reject: rf, ts: 0, pendingTs: 0 };\nif (Object.keys(inflight).length >= INFLIGHT_MAX) evictOldestInflight(key);\nstartInflight(entry);\nreturn promise.then(function (u) { return { _url: u, _fromCache: false }; });\n}\nasync function ikun_common(mi, source, q, useKey) {\nconst id = idOf(mi, source);\nconst headers = { 'User-Agent': 'lx-music-desktop/2.10.1' };\nif (useKey) headers['X-Api-Key'] = IKUN_KEY;\nconst r = await httpPost('https://c.wwwweb.top/music/url', { source: source, musicId: id, quality: q }, headers);\nif (!r || r.code !== 200) throw new Error('ikun获取URL失败');\nif (!isValidUrl(r.url)) throw new Error('ikun无URL');\nreturn httpsToHttp(r.url);\n}\nasync function tx_ikun(mi, q) { return ikun_common(mi, 'tx', q, true); }\nasync function wy_ikun(mi, q) { return ikun_common(mi, 'wy', q, false); }\nasync function wy_ikun_key(mi, q) { return ikun_common(mi, 'wy', q, true); }\nasync function kg_ikun(mi, q) { return ikun_common(mi, 'kg', q, true); }\nasync function kw_ikun(mi, q) { return ikun_common(mi, 'kw', q, true); }\nconst IKUN2_QUALITY = {\ntx: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],\nwy: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master', 'jymaster'],\nkg: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master'],\nkw: ['128k', '320k', 'flac', 'flac24bit', 'hires'],\n};\nasync function ikun2_common(mi, source, q) {\nconst supported = IKUN2_QUALITY[source];\nif (!supported || supported.indexOf(q) < 0) throw new Error('ikun2不支持 ' + q);\nconst id = idOf(mi, source);\nif (!id) throw new Error('ikun2缺ID');\nconst r = await httpPost('https://c.wwwweb.top/music/url',\n{ source: source, musicId: id, quality: q },\n{ 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': IKUN_KEY2 });\nif (!r || r.code !== 200) throw new Error('ikun2获取URL失败');\nif (!isValidUrl(r.url)) throw new Error('ikun2无URL');\nreturn httpsToHttp(r.url);\n}\nasync function tx_ikun2(mi, q) { return ikun2_common(mi, 'tx', q); }\nasync function wy_ikun2(mi, q) { return ikun2_common(mi, 'wy', q); }\nasync function kg_ikun2(mi, q) { return ikun2_common(mi, 'kg', q); }\nasync function kw_ikun2(mi, q) { return ikun2_common(mi, 'kw', q); }\nasync function tx_anime(mi, q) {\nconst mid = idOf(mi, 'tx');\nif (!mid) throw new Error('anime缺mid');\nconst map = { '128k': '128k', '320k': '192k', 'flac': 'flac', 'master': 'master', 'atmos': '320k' };\nconst r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'tx', musicId: mid, quality: map[q] || q }, { 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': '' });\nif (!r || r.code !== 200) throw new Error('anime获取URL失败');\nif (!isValidUrl(r.url)) throw new Error('anime无URL');\nreturn httpsToHttp(r.url);\n}\nasync function wy_anime(mi, q) {\nconst id = idOf(mi, 'wy');\nif (!id) throw new Error('anime缺id');\nconst map = { '128k': '128k' };\nconst r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'wy', musicId: id, quality: map[q] || q }, { 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': '' });\nif (!r || r.code !== 200) throw new Error('anime获取URL失败');\nif (!isValidUrl(r.url)) throw new Error('anime无URL');\nreturn httpsToHttp(r.url);\n}\nasync function kg_anime(mi, q) {\nconst hash = idOf(mi, 'kg');\nif (!hash) throw new Error('anime缺hash');\nconst map = { '128k': '128k', '320k': '320k', 'flac': 'flac', 'master': 'master' };\nconst r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'kg', musicId: hash, quality: map[q] || q }, { 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': '' });\nif (!r || r.code !== 200) throw new Error('anime获取URL失败');\nif (!isValidUrl(r.url)) throw new Error('anime无URL');\nreturn httpsToHttp(r.url);\n}\nasync function kw_anime(mi, q) {\nconst rid = idOf(mi, 'kw');\nif (!rid) throw new Error('anime缺rid');\nconst map = { '128k': '128k', '320k': '192k', 'flac': 'flac' };\nconst r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'kw', musicId: rid, quality: map[q] || q }, { 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': '' });\nif (!r || r.code !== 200) throw new Error('anime获取URL失败');\nif (!isValidUrl(r.url)) throw new Error('anime无URL');\nreturn httpsToHttp(r.url);\n}\nasync function qq_cy(mi, q) {\nconst mid = idOf(mi, 'tx');\nif (isNoSource('tx_cy', mid)) throw new Error('迟言已标记无源');\nconst map = { '128k': 'm4a', '320k': '320k', 'flac': 'flac', 'flac24bit': 'flac' };\nconst r = await httpGet('https://cyapi.top/API/qq_music.php', { apikey: XINGCHEN_KEY, type: 'json', mid: mid, quality: map[q] || '320k' });\nif (!r || !isValidUrl(r.url)) {\nmarkNoSource('tx_cy', mid);\nthrow new Error('迟言无URL');\n}\nif (!/stream\\.qqmusic\\.qq\\.com/i.test(r.url)) {\nmarkNoSource('tx_cy', mid);\nthrow new Error('迟言假链接');\n}\nreturn httpsToHttp(r.url);\n}\nasync function qq_xhs(mi) {\nconst mid = idOf(mi, 'tx');\nconst r = await httpGet('https://api.xunhuisi.store/API/QQMusic/Song.php', { id: mid, quality: 'high', type: 'json' });\nif (!r || !isValidUrl(r.music_url)) throw new Error('巡回寺无URL');\nreturn httpsToHttp(r.music_url);\n}\nasync function qq_hyw(mi, q) {\nconst mid = idOf(mi, 'tx');\nconst r = await httpGet('http://103.79.184.97/api/music/url', { source: 'tx', songId: mid, quality: q, key: HYW_KEY }, { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': HYW_KEY });\nconst u = pickField(r, ['url', 'data.url']);\nif (!u) throw new Error('HYW无URL');\nreturn u;\n}\nasync function qq_tang(mi, q) {\nconst mid = idOf(mi, 'tx');\nconst r = await httpGet('https://tang.api.s01s.cn/music_open_api.php', { mid: mid });\nif (!r || typeof r !== 'object') throw new Error('tang无响应');\nconst map = {\n'master': 'song_play_url_sq',\n'jymaster': 'song_play_url_sq',\n'atmos_plus': 'song_play_url_pq',\n'atmos': 'song_play_url_pq',\n'jyeffect': 'song_play_url_pq',\n'sky': 'song_play_url_pq',\n'flac24bit': 'song_play_url_sq',\n'hires': 'song_play_url_sq',\n'flac': 'song_play_url_sq',\n'320k': 'song_play_url_hq',\n'128k': 'song_play_url_standard'\n};\nconst field = map.hasOwnProperty(q) ? map[q] : 'song_play_url_sq';\nif (r[field] && typeof r[field] === 'string' && r[field].trim()) {\nreturn httpsToHttp(r[field].trim());\n}\nthrow new Error('tang无 ' + q + ' 链接');\n}\nasync function qq_ht(mi, q) {\nconst mid = idOf(mi, 'tx');\nconst map = { master: 'jymaster', atmos_plus: '2999', atmos: 'jyeffect', flac: 'lossless', flac24bit: 'lossless', '320k': 'exhigh', '128k': 'standard' };\nconst r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url', { source: 'tx', rid: mid, level: map[q] || 'exhigh' }, { 'User-Agent': 'Mozilla/5.0' });\nconst u = pickField(r, ['data.url']);\nif (!u) throw new Error('长青海棠无URL');\nreturn u;\n}\nasync function qq_nki(mi) {\nconst mid = idOf(mi, 'tx');\nconst kw = (mi && mi.title) || mid;\nconst r = await httpGet('https://api.nki.pw/API/music_open_api.php', { apikey: NKI_KEY, msg: kw, mid: mid, n: 1, json: 1 });\nconst u = pickField(r, ['song_play_url_sq','song_play_url_pq','song_play_url_hq','song_play_url_standard','song_play_url_fq']);\nif (!u) throw new Error('西瓜糖无URL');\nreturn u;\n}\nasync function qq_yx(mi, q) {\nconst title = (mi && (mi.title || mi.name)) || '';\nif (!title) throw new Error('云汐缺歌名');\nconst wantMid = idOf(mi, 'tx');\nconst singer = (mi && (mi.artist || mi.singer)) || '';\nconst mainSinger = singer.split(/[\\/&、,，]/)[0].trim();\nconst kw = mainSinger ? (title + ' ' + mainSinger) : title;\nconst map = {\n'128k': '1', '192k': '1', '320k': '1',\n'flac': '4', 'flac24bit': '4',\n'master': '5', 'jymaster': '5', 'hires': '5',\n'atmos_plus': '7', 'atmos': '1'\n};\nconst type = map[q] || '1';\nlog(' [yx] ▶ 云汐双路并发 | 目标 mid=' + wantMid + ' | kw=\"' + kw + '\" | type=' + type);\nconst pFast = httpGet('https://a.aa.cab/qq.music', {\nmsg: kw, num: 1, n: 1, type: type, html: 'true'\n}).catch(e => { throw new Error('极速失败: ' + e.message); });\nconst pList = httpGet('https://a.aa.cab/qq.music', {\nmsg: kw, num: 10, type: type, html: 'true'\n}).catch(e => { throw new Error('列表失败: ' + e.message); });\nfunction isMatch(item) {\nif (!item) return false;\nconst rTitle = String(item.song || '').trim().toLowerCase();\nconst rSinger = String(item.singer || '').trim().toLowerCase();\nconst wTitle = title.trim().toLowerCase();\nconst wSinger = mainSinger.toLowerCase();\nconst titleMatch = (rTitle === wTitle);\nconst singerMatch = !wSinger || rSinger.indexOf(wSinger) >= 0 || wSinger.indexOf(rSinger) >= 0;\nreturn titleMatch && singerMatch;\n}\nlet fallbackUrl = null;\ntry {\nconst r1 = await pFast;\nconst item = r1 && r1.data && (Array.isArray(r1.data) ? r1.data[0] : r1.data);\nif (item) {\nconst u = pickField(r1, ['data.music', 'data.data.music', 'music', 'playUrl', 'url', 'data.url']);\nif (u) fallbackUrl = u;\nif (isMatch(item)) {\nlog(' [yx] 🎯 极速命中 | ' + item.song + ' - ' + item.singer);\nif (fallbackUrl) return fallbackUrl;\n}\n}\n} catch (e) { log(' [yx] ⚠️ 极速错误: ' + e.message); }\nlet list = [];\ntry {\nconst r2 = await pList;\nif (r2 && Array.isArray(r2.data)) list = r2.data;\nelse if (r2 && r2.data && r2.data.mid) list = [r2.data];\nelse if (r2 && Array.isArray(r2.data.list)) list = r2.data.list;\n} catch (e) { log(' [yx] ⚠️ 列表错误: ' + e.message); }\nlet hit = null;\nif (list.length > 0) {\nif (wantMid) {\nfor (let i = 0; i < list.length; i++) {\nif (String(list[i].mid) === String(wantMid)) {\nhit = list[i];\nlog(' [yx] 🎯 列表命中 MID | n=' + hit.num);\nbreak;\n}\n}\n}\nif (!hit) {\nfor (let i = 0; i < list.length; i++) {\nif (isMatch(list[i])) {\nhit = list[i];\nlog(' [yx] 🎯 列表模糊命中 | ' + hit.song + ' | n=' + hit.num);\nbreak;\n}\n}\n}\nif (!hit) {\nhit = list[0];\nlog(' [yx] ⚠️ 强行兜底取第 1 首 | ' + hit.song + ' | n=' + hit.num);\n}\n}\nif (hit) {\ntry {\nconst targetNum = hit.num;\nconst r3 = await httpGet('https://a.aa.cab/qq.music', {\nmsg: kw, num: targetNum, n: targetNum, type: type, html: 'true'\n});\nconst u = pickField(r3, ['data.music', 'data.data.music', 'music', 'playUrl', 'url', 'data.url']);\nif (u) {\nlog(' [yx] ✅ 列表取链成功 (num=' + targetNum + ', n=' + targetNum + ')');\nreturn u;\n}\n} catch (e) { log(' [yx] ⚠️ 列表取链失败: ' + e.message); }\n}\nif (fallbackUrl) {\nlog(' [yx] 🚑 兜底使用极速备用链接');\nreturn fallbackUrl;\n}\nthrow new Error('云汐彻底无源');\n}\nasync function qq_zddyr(mi, q) {\nconst mid = idOf(mi, 'tx');\nconst map = { master: 'master', hires: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };\nconst quality = map[q] || '320k';\nconst token = await xhGetTk();\nconst r = await httpGet('https://yy.zddyr.top/lx/api/',\n{ source: 'tx', songmid: mid, quality: quality },\n{ 'X-Token': token, 'X-Client': 'XingChenMusicSource/v3.2.17 (Android)', 'User-Agent': 'lx-music' });\nconst u = pickField(r, ['url', 'data.url']);\nif (!u) throw new Error('星尘(tx)无URL: ' + ((r && r.msg) || ''));\nreturn u;\n}\nasync function tx_ly(mi, q) {\nconst mid = idOf(mi, 'tx');\nconst map = { '128k': '4', '320k': '8', flac: '10', flac24bit: '16', hires: '16', atmos: '12', master: '16' };\nconst quality = map[q] || '8';\nconst url = `https://api.vkeys.cn/v2/music/tencent/geturl?mid=${mid}&quality=${quality}`;\nconst r = await httpGet(url);\nif (!r || r.code !== 200 || !r.data || !r.data.url) {\nthrow new Error('落月无URL');\n}\nconst qualityStr = r.data.quality || '';\nif (qualityStr.indexOf('试听') >= 0) {\nthrow new Error('落月返回了试听片段');\n}\nreturn httpsToHttp(r.data.url);\n}\nasync function wy_cy(mi, q) {\nconst id = idOf(mi, 'wy');\nconst map = {\nmaster: 'jymaster',\njymaster: 'jymaster',\natmos: 'hires',\natmos_plus: 'lossless',\nsky: 'lossless',\njyeffect: 'lossless',\nhires: 'hires',\nflac24bit: 'hires',\nflac: 'lossless',\n'320k': 'exhigh',\n'128k': 'standard'\n};\nconst r = await httpGet('https://www.cunyuapi.top/163music_play', { id: id, quality: map[q] || 'exhigh', api_token: CUNYU_TOKEN });\nconst u = r && r.song_file_url;\nif (!isValidUrl(u)) throw new Error('存雨无URL');\nreturn httpsToHttp(u);\n}\nasync function wy_xt(mi, q) {\nconst id = idOf(mi, 'wy');\nif (!id || !/^\\d+$/.test(id)) throw new Error('xt: 缺少有效数字 ID');\nconst map = {\n'128k': 1,\n'320k': 2,\n'flac': 3,\n'flac24bit': 4,\n'hires': 4,\n'atmos': 5,\n'atmos_plus': 5,\n'master': 7,\n'jymaster': 7\n};\nconst yz = map[q] || 7;\nconst url = `https://api.s0o1.com/API/wyy_music/?id=${id}&yz=${yz}`;\nconst res = await httpGet(url);\nif (!res || !res.data || !res.data.url) {\nthrow new Error('xt 接口未返回 URL');\n}\nreturn res.data.url.replace(/^https:\\/\\//i, 'http://');\n}\nasync function wy_xtv2(mi, q) {\nconst id = idOf(mi, 'wy');\nif (!id || !/^\\d+$/.test(id)) throw new Error('xtv2: 缺少有效数字 ID');\nconst map = {\n'128k': 'standard',\n'320k': 'exhigh',\n'flac': 'lossless',\n'flac24bit': 'hires',\n'hires': 'hires',\n'atmos': 'jyeffect',\n'atmos_plus': 'jyeffect',\n'master': 'jymaster',\n'jymaster': 'jymaster'\n};\nconst level = map[q] || 'lossless';\nconst url = `https://api.s0o1.com/API/wyy_v2/?action=song&url=${id}&level=${level}&type=json`;\nconst res = await httpGet(url);\nif (!res || res.status !== 200 || !res.data || !res.data.url) {\nthrow new Error('xtv2 接口未返回 URL');\n}\nreturn res.data.url.replace(/^https:\\/\\//i, 'http://');\n}\nasync function wy_nx(mi, q) {\nconst id = idOf(mi, 'wy');\nconst map = {\nmaster: 'jymaster',\njymaster: 'jymaster',\natmos: 'jyeffect',\natmos_plus: 'lossless',\nsky: 'lossless',\njyeffect: 'lossless',\nhires: 'hires',\nflac24bit: 'hires',\nflac: 'lossless',\n'320k': 'exhigh',\n'128k': 'standard'\n};\nconst r = await httpGet('https://mcp.nianxinxz.com/share/ceshi/wy.php', { id: id, level: map[q] || 'exhigh' });\nif (!r || r.code !== 200) throw new Error('念心无数据');\nif (!isValidUrl(r.url)) throw new Error('念心无URL');\nreturn httpsToHttp(r.url);\n}\nasync function wy_cy2(mi, q) {\nconst id = idOf(mi, 'wy');\nif (!id) throw new Error('迟言缺ID');\nconst songName = (mi && (mi.title || mi.name)) || '';\nconst singerName = (mi && (mi.artist || mi.singer)) || '';\nconst msg = `${songName} ${singerName}`.trim();\nif (!msg) throw new Error('迟言缺搜索词');\nconst searchData = await httpGet('https://cyapi.top/API/netease.php', {\napikey: XINGCHEN_KEY, msg: msg, type: 'json'\n});\nconst list = searchData && searchData.list ? searchData.list : [];\nif (!list.length) throw new Error('迟言搜索无结果');\nlet targetN = 1;\nlet idIndex = list.findIndex(item => String(item.id) === String(id));\nif (idIndex !== -1) {\ntargetN = idIndex + 1;\n} else {\nfor (let i = 0; i < list.length; i++) {\nif ((list[i].name || '').includes(songName) && (list[i].artists || '').includes(singerName)) {\ntargetN = i + 1; break;\n}\n}\n}\nconst data = await httpGet('https://cyapi.top/API/netease.php', {\napikey: XINGCHEN_KEY, msg: msg, n: String(targetN), type: 'json'\n});\nif (!data || !isValidUrl(data.url)) {\nthrow new Error('迟言无URL');\n}\nreturn httpsToHttp(data.url);\n}\nasync function wy_ht(mi, q) {\nconst id = idOf(mi, 'wy');\nconst map = {\nmaster: 'jymaster',\njymaster: 'jymaster',\natmos: 'jyeffect',\natmos_plus: 'lossless',\nsky: 'lossless',\njyeffect: 'lossless',\nhires: 'hires',\nflac24bit: 'hires',\nflac: 'lossless',\n'320k': 'exhigh',\n'128k': 'standard'\n};\nconst r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url', { source: 'wy', rid: id, level: map[q] || 'exhigh' }, { 'User-Agent': 'Mozilla/5.0' });\nconst u = pickField(r, ['data.url']);\nif (!u) throw new Error('长青海棠无URL');\nreturn u;\n}\nasync function wy_ht2(mi, q) {\nconst id = idOf(mi, 'wy');\nconst map = {\n'master': 'jymaster',\n'jymaster': 'jymaster',\n'atmos': 'sky',\n'atmos_plus': 'lossless',\n'sky': 'sky',\n'jyeffect': 'jyeffect',\n'hires': 'hires',\n'flac24bit': 'hires',\n'flac': 'lossless',\n'320k': 'exhigh',\n'128k': 'standard'\n};\nconst level = map[q];\nif (!level) throw new Error('海棠(net)不支持 ' + q);\nconst r = await httpGet('https://musicapi.haitangw.net/music/wy_song_kw.php',\n{ type: 'json', id: id, level: level });\nconst u = r?.data?.url;\nif (!isValidUrl(u)) throw new Error('海棠(net)无URL');\nreturn httpsToHttp(u);\n}\nasync function wy_ht3(mi, q) {\nconst id = idOf(mi, 'wy');\nconst map = {\n'master': 'jymaster',\n'jymaster': 'jymaster',\n'atmos': 'sky',\n'atmos_plus': 'lossless',\n'sky': 'sky',\n'jyeffect': 'jyeffect',\n'hires': 'hires',\n'flac24bit': 'hires',\n'flac': 'lossless',\n'320k': 'exhigh',\n'128k': 'standard'\n};\nconst level = map[q];\nif (!level) throw new Error('海棠(cc)不支持 ' + q);\nconst r = await httpGet('https://music.haitangw.cc/music/wy_song_kw.php',\n{ type: 'json', id: id, level: level });\nconst u = r?.data?.url;\nif (!isValidUrl(u)) throw new Error('海棠(cc)无URL');\nreturn httpsToHttp(u);\n}\nasync function wy_hyw(mi, q) {\nconst id = idOf(mi, 'wy');\nconst r = await httpGet('http://103.79.184.97/api/music/url', { platform: 'wy', songId: id, quality: q, key: HYW_KEY }, { 'User-Agent': 'lx-music-mobile/2.0.0', 'X-Card-Key': HYW_KEY });\nconst u = pickField(r, ['url', 'data.url', 'data']);\nif (!u) throw new Error('HYW无URL');\nreturn u;\n}\nasync function wy_zddyr(mi, q) {\nconst id = idOf(mi, 'wy');\nconst map = { hires: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };\nconst quality = map[q];\nif (!quality) throw new Error('星尘(wy)不支持 ' + q);\nconst token = await xhGetTk();\nconst r = await httpGet('https://yy.zddyr.top/lx/api/',\n{ source: 'wy', songmid: id, quality: quality },\n{ 'X-Token': token, 'X-Client': 'XingChenMusicSource/v3.2.17 (Android)', 'User-Agent': 'lx-music' });\nconst u = pickField(r, ['url', 'data.url']);\nif (!u) throw new Error('星尘(wy)无URL');\nreturn u;\n}\nasync function wy_qgg(mi, q) {\nconst id = idOf(mi, 'wy');\nconst map = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' };\nconst level = map[q];\nif (!level) throw new Error('芩鬼鬼不支持 ' + q);\nconst r = await httpGet('https://api.cenguigui.cn/api/netease/music_v1.php',\n{ id: id, type: 'json', level: level });\nconst u = pickField(r, ['data.url']);\nif (!u) throw new Error('芩鬼鬼无URL');\nreturn u;\n}\nasync function wy_nanorocky(mi, q) {\nconst id = idOf(mi, 'wy');\nconst map = {\n'128k': '128', '320k': '320', flac: '999', flac24bit: '999',\nhires: '1999', atmos: '2999', master: '9999'\n};\nconst br = map[q] || '320';\nconst url = `https://metingapi.nanorocky.top/?server=netease&type=url&br=${br}&id=${id}`;\nreturn new Promise((resolve, reject) => {\nhttpRequest(url, {\nmethod: 'GET', timeout: 8000,\nheaders: { 'Range': 'bytes=0-10', 'User-Agent': 'Mozilla/5.0' }\n}, (err, res) => {\nif (err) return resolve(url);\nif (res.statusCode === 200 || res.statusCode === 206) return resolve(url);\nreject(new Error('nanorocky状态码异常: ' + res.statusCode));\n});\n});\n}\nasync function wy_bugpk(mi, q) {\nconst id = idOf(mi, 'wy');\nconst map = {\nmaster: 'jymaster',\natmos: 'sky',\nhires: 'hires',\nflac24bit: 'lossless',\nflac: 'lossless',\n'320k': 'exhigh',\n'128k': 'standard'\n};\nconst level = map[q] || 'standard';\nconst res = await httpRequest(`https://api.bugpk.com/api/163_music?type=json&ids=${id}&level=${level}`, {\nmethod: 'GET',\ntimeout: 15000\n});\nif (res.body && res.body.status === 200 && res.body.url) {\nreturn httpsToHttp(res.body.url);\n}\nthrow new Error('BugPk无有效URL');\n}\nasync function wy_gdstudio(mi, q) {\nconst id = idOf(mi, 'wy');\nif (!id) throw new Error('gdstudio缺ID');\nconst map = {\n'128k': 128,\n'320k': 320,\nflac: 1411,\n};\nconst br = map[q] || 1411;\nconst base = {\nuse_xbridge3: 'true', loader_name: 'forest', need_sec_link: '1',\nsec_link_scene: 'im', theme: 'light',\ntypes: 'url', source: 'netease', id: id\n};\nconst API = 'https://music-api.gdstudio.xyz/api.php';\nasync function call(b) {\nconst r = await httpGet(API, Object.assign({ br: b }, base));\nif (!r || !isValidUrl(r.url)) throw new Error('gdstudio无URL');\nreturn r.url;\n}\ntry { return await call(br); } catch (e) {\nawait new Promise(function (res) { setTimeout(res, 1200); });\ntry { return await call(br); } catch (e2) {\nif (br !== 320) { try { return await call(320); } catch (e3) {} }\nif (br !== 128) { try { return await call(128); } catch (e4) {} }\nthrow new Error('gdstudio失败');\n}\n}\n}\nasync function kg_ht(mi, q) {\nconst hash = idOf(mi, 'kg');\nconst map = { master: 'master', jymaster: 'jymaster', hires: 'hires', atmos: 'atmos', flac24bit: 'flac24bit', flac: 'lossless', '320k': '320k', '128k': '128k' };\nconst level = map[q] || '320k';\nconst r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url',\n{ source: 'kg', rid: hash, level: level },\n{ 'User-Agent': 'Mozilla/5.0' });\nconst u = pickField(r, ['data.url']);\nif (!u) throw new Error('长青海棠无URL');\nreturn u;\n}\nasync function kg_zddyr(mi, q) {\nconst hash = idOf(mi, 'kg');\nconst map = { master: 'master', hires: 'hires', flac24bit: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };\nconst quality = map[q] || '320k';\nconst token = await xhGetTk();\nconst r = await httpGet('https://yy.zddyr.top/lx/api/',\n{ source: 'kg', mainHash: hash, quality: quality },\n{ 'X-Token': token, 'X-Client': 'XingChenMusicSource/v3.2.17 (Android)', 'User-Agent': 'lx-music' });\nif (!r || !isValidUrl(r.url)) throw new Error('星尘无URL');\nreturn httpsToHttp(r.url);\n}\nasync function kg_hyw(mi, q) {\nconst hash = idOf(mi, 'kg');\nconst map = { master: 'master', hires: 'hires', flac24bit: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };\nconst quality = map[q] || '320k';\nconst url = 'http://103.79.184.97/api/music/url?source=kg&songId=' + encodeURIComponent(hash) + '&quality=' + encodeURIComponent(quality) + '&key=' + encodeURIComponent(HYW_KEY);\nconst res = await httpRequest(url, { method: 'GET', headers: { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': HYW_KEY }, timeout: 3000 });\nconst u = pickField(res.body, ['url', 'data.url']);\nif (!u) throw new Error('HYW无URL');\nreturn u;\n}\nasync function sync_kw(mi, q) {\nif (mi.source === 'kw') throw new Error('同平台无需兜底');\nawait new Promise(resolve => setTimeout(resolve, KW_FALLBACK_DELAY));\nif (mi.__is_resolved) throw new Error('静默退出');\nlet expectedDuration = 0;\nif (mi.interval) {\nif (typeof mi.interval === 'string' && mi.interval.indexOf(':') > -1) {\nconst parts = mi.interval.split(':');\nif (parts.length === 2) expectedDuration = (parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10)) * 1000;\n} else {\nexpectedDuration = Number(mi.interval || 0);\nif (expectedDuration > 0 && expectedDuration < 10000) expectedDuration *= 1000;\n}\n}\nconst mainArtist = String(mi.artist || mi.singer || '').split(/[\\/&、,，]/)[0].trim();\nconst title = mi.title || mi.name || '';\nconst keywordArr = [];\nif (title && mainArtist) keywordArr.push(title + ' ' + mainArtist);\nif (title) keywordArr.push(title);\nlet list = [];\nfor (const keyword of keywordArr) {\nconst url = 'http://search.kuwo.cn/r.s?client=kt&all=' + encodeURIComponent(keyword) +\n'&pn=0&rn=30&uid=794762570&ver=kwplayer_ar_9.2.2.1&vipver=1' +\n'&show_copyright_off=1&newver=1&ft=music&cluster=0&strategy=2012' +\n'&encoding=utf8&rformat=json&vermerge=1&mobi=1&issubtitle=1&_=' + Date.now();\ntry {\nlet res = await httpGet(url, null, { 'User-Agent': 'Mozilla/5.0' });\nif (typeof res === 'string') {\nlet s = res.trim();\nif (s.charAt(0) === '(') s = s.slice(1);\nif (s.charAt(s.length - 1) === ')') s = s.slice(0, -1);\ntry { res = JSON.parse(s); } catch (e) { try { res = JSON.parse(s.replace(/'/g, '\"')); } catch (e2) {} } } if (res && res.abslist && res.abslist.length > 0) { list = res.abslist; break; } } catch(e) {} } if (!list.length) throw new Error('搜索无结果'); let rid = ''; const stripHtml = (s) => String(s || '').replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, '').trim(); const wT = stripHtml(mi.title || mi.name || '').toLowerCase(); const wA = stripHtml(mainArtist).toLowerCase(); const wTNoSp = wT.replace(/\\s+/g, ''); const wANoSp = wA.replace(/\\s+/g, ''); let exactMatch = null, durationMatch = null; let closestDurationItem = null; let minDiff = Infinity; for (const o of list) { const curRid = o.MUSICRID ? String(o.MUSICRID).replace(/^MUSIC_/, '') : (o.DC_TARGETID || o.rid || ''); if (!curRid) continue; const rTitle = stripHtml(o.SONGNAME || o.NAME || '').toLowerCase(); const rArtist = stripHtml(o.ARTIST || o.FARTIST || '').toLowerCase(); const rDuration = Number(o.DURATION || 0) * 1000; const rTitleNoSp = rTitle.replace(/\\s+/g, ''); const rArtistNoSp = rArtist.replace(/\\s+/g, ''); if (expectedDuration && rDuration) { const diff = Math.abs(rDuration - expectedDuration); if (diff < minDiff) { minDiff = diff; closestDurationItem = { rid: curRid, duration: rDuration }; } } let titleOk = false; if (rTitle === wT || rTitle.indexOf(wT) >= 0) { titleOk = true; } else if (rTitleNoSp === wTNoSp || rTitleNoSp.indexOf(wTNoSp) >= 0) { titleOk = true; } else if (wTNoSp.indexOf(rTitleNoSp) >= 0) { if (rTitleNoSp.length >= 2 && rTitleNoSp.length >= wTNoSp.length * 0.5) { titleOk = true; } } let artistOk = false; if (!wA || rArtist.indexOf(wA) >= 0 || wA.indexOf(rArtist) >= 0) { artistOk = true; } else if (wANoSp && (rArtistNoSp.indexOf(wANoSp) >= 0 || wANoSp.indexOf(rArtistNoSp) >= 0)) { artistOk = true; } if (titleOk && artistOk) { const item = { rid: curRid, duration: rDuration }; if (!exactMatch) exactMatch = item; if (expectedDuration && item.duration && Math.abs(item.duration - expectedDuration) < 5000) { durationMatch = item; break; } } } rid = (durationMatch || exactMatch)?.rid; const isLossless = STRICT_LEVELS.indexOf(q) >= 0; if (!rid && !isLossless) { if (closestDurationItem) { rid = closestDurationItem.rid; } else { const firstValid = list.find(o => o.MUSICRID || o.DC_TARGETID || o.rid); if (firstValid) { rid = firstValid.MUSICRID ? String(firstValid.MUSICRID).replace(/^MUSIC_/, '') : (firstValid.DC_TARGETID || firstValid.rid); } } } if (!rid) throw new Error('未匹配到合适音源'); if (mi.__is_resolved) throw new Error('静默退出'); const kwMi = Object.assign({}, mi, { rid: rid, songmid: rid, id: 'kw_' + rid }); return await kw_mobi(kwMi, q); } async function kw_mobi(mi, q) { const rid = idOf(mi, 'kw'); const map = { master: '20900kmflac', atmos_plus: '20501kmflac', atmos: '20201kmflac', hires: '2000kflac', flac24bit: '2000kflac', flac: '2000kflac', '320k': '320kmp3', '128k': '128kmp3' }; const r = await httpGet('http://nmobi.kuwo.cn/mobi.s', { f: 'web', user: 0, source: 'kwplayerhd_ar_6.6.6.6_tianbao_T1A_qirui.apk', type: 'convert_url_with_sign', rid: rid, br: map[q] || '320kmp3' }, { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' }); const u = pickField(r, ['data.url']); if (!u) throw new Error('酷我手机无URL'); return u; } async function kw_car(mi, q) { const rid = idOf(mi, 'kw'); const map = { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '2000kflac', hires: '2000kflac' }; const r = await httpGet('http://mobi.kuwo.cn/mobi.s', { f: 'web', user: 0, source: 'kwplayercar_ar_6.0.0.9_B_jiakong_vh.apk', type: 'convert_url_with_sign', br: map[q] || '320kmp3', sig: 0, rid: rid }, { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' }); const u = pickField(r, ['data.url']); if (!u) throw new Error('酷我车机无URL'); return u; } async function kw_zx(mi, q) { const rid = idOf(mi, 'kw'); const map = { master: 'master', atmos_plus: 'atmos_plus', atmos: 'atmos' }; const level = map[q]; if (!level) throw new Error('酷我专线不支持 ' + q); return 'http://175.27.166.236:8928/kwstream?id=' + encodeURIComponent(rid) + '&level=' + encodeURIComponent(level) + '&stream=1'; } async function kw_ht(mi, q) { const rid = idOf(mi, 'kw'); const map = { master: 'master', atmos_plus: 'atmos_plus', atmos: 'atmos' }; const level = map[q]; if (!level) throw new Error('长青海棠(kw)不支持 ' + q); const r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url', { source: 'kw', rid: rid, level: level }, { 'User-Agent': 'Mozilla/5.0' }); const u = pickField(r, ['data.url']); if (!u) throw new Error('长青海棠(kw)无URL'); return u; } async function mg_wen(mi, q) { const map = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'SQ', hires: 'SQ', master: 'SQ', atmos: 'SQ', atmos_plus: 'SQ' }; const quality = map[q] || 'HQ'; const realId = await miguInternalId(mi); const r = await httpGet('http://101.200.224.166/musicfree/index.php', { key: MIGU_KEY, action: 'musicSource', id: realId, quality: quality }); if (!r || !isValidUrl(r.url)) throw new Error('温部署无URL'); return httpsToHttp(r.url); } async function mg_sy(mi, q) { const rawTitle = (mi && (mi.title || mi.name)) || ''; const rawArtist = (mi && (mi.artist || mi.singer)) || ''; const title = String(rawTitle) .replace(/[（(][^）)]*[）)]/g, '') .replace(/[-—]\\s*/g, ' ') .replace(/\\s+/g, ' ') .trim(); const kw = [title, rawArtist].filter(Boolean).join(' ').trim(); const map = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'ZQ24', hires: 'ZQ24', master: 'ZQ32', atmos: 'ZQ24', atmos_plus: 'ZQ32', }; const br = map[q] || 'HQ'; if (!kw) throw new Error('星尘溯音缺关键词(' + br + ')'); const r = await httpGet('https://oiapi.net/api/MiGu_Music', { msg: kw, br: br, n: 1 }); if (!r || r.code !== 1 || !r.data || !r.data.url) { throw new Error('星尘溯音无URL(' + br + ') code=' + (r && r.code) + ' kw=\"' + kw + '\"'); } return r.data.url; } async function mg_zddyr(mi, q) { const map = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac', hires: 'flac' }; const quality = map[q] || '320k'; const realId = await miguInternalId(mi); const token = await xhGetTk(); const name = (mi && (mi.title || mi.name)) || ''; const singer = (mi && (mi.artist || mi.singer)) || ''; const url = 'https://yy.zddyr.top/lx/api/?source=migu' + '&name=' + encodeURIComponent(name) + '&singer=' + encodeURIComponent(singer) + '&songmid=' + encodeURIComponent(realId) + '&quality=' + encodeURIComponent(quality); const r = await httpGet(url, null, { 'X-Token': token, 'X-Client': 'XingChenMusicSource/v3.2.17 (Android)', 'User-Agent': 'lx-music', }); if (!r || !isValidUrl(r.url)) throw new Error('星尘无URL'); return httpsToHttp(r.url); } async function mg_zddyr2(mi, q) { const map = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac', hires: 'flac' }; const quality = map[q] || '320k'; const realId = await miguInternalId(mi); const url = 'https://yy.zddyr.top/lx/api/?source=migu' + '&songmid=' + encodeURIComponent(realId) + '&quality=' + encodeURIComponent(quality); const r = await httpGet(url); if (!r || !isValidUrl(r.url)) throw new Error('星尘2无URL'); return httpsToHttp(r.url); } async function serialTry(candidates, mi, q, platform, action, totalTimeoutMs) { if (candidates.length === 0) throw new Error('无候选源'); const startTs = Date.now(); const isLossless = STRICT_LEVELS.indexOf(q) >= 0; const expSize = isLossless ? expectedSize(mi, q) : 0; return new Promise(function (resolve, reject) { let done = false; let activeCount = 0; let firedCount = 0; const totalCount = candidates.length; const errors = []; const timers = []; timers.push(setTimeout(function () { if (done) return; done = true; clearTimers(); reject(new Error(platform + (action === 'download' ? '严格模式' : '播放') + '全部失败: ' + errors.join(' | '))); }, totalTimeoutMs)); function clearTimers() { for (let i = 0; i < timers.length; i++) clearTimeout(timers[i]); timers.length = 0; } function recordFail(cand, reason) { if (done) return; errors.push(cand.sid + ':' + reason); recFail(action, scoreKey(cand.sid, q)); } function checkAllFailed() { if (!done && firedCount === totalCount && activeCount === 0) { done = true; clearTimers(); reject(new Error(platform + (action === 'download' ? '严格模式' : '播放') + '全部失败: ' + errors.join(' | '))); } } function fireAll() { if (done) return; for (let i = 0; i < candidates.length; i++) { const cand = candidates[i]; timers.push(setTimeout(function () { if (done) { firedCount++; checkAllFailed(); return; } firedCount++; activeCount++; handleCandidate(cand).finally(() => { activeCount--; checkAllFailed(); }); }, i * SOURCE_STEP_GAP)); } } async function handleCandidate(cand) { const elapsed = Date.now() - startTs; const left = totalTimeoutMs - elapsed; if (left <= 800) { recordFail(cand, '总超时'); return; } const perTimeout = left; if (!done) log(' 🔄 [' + cand.sid + '] 尝试 | ' + q + ' | 剩余总超时 ' + perTimeout + 'ms'); const t0 = Date.now(); let url; try { url = await Promise.race([ cand.fn(mi, q), new Promise(function (_, rej) { setTimeout(function () { rej(new Error('总超时')); }, perTimeout); }), ]); } catch (e) { if (done) return; recordFail(cand, e.message); log(' ❌ [' + cand.sid + '] 失败 | ' + e.message); return; } if (done) return; if (!isValidUrl(url)) { recordFail(cand, '无效URL'); log(' ❌ [' + cand.sid + '] 无效URL'); return; } let isMiguFixed = false; if (platform === 'mg' && ENABLE_MIGU_MAGIC) { const rules = MIGU_REVERSE_RULES[q] || []; if (rules.length > 0) { let decoded = decodeURIComponent(url); for (let i = 0; i < rules.length; i++) { const rule = rules[i]; if (rule.re.test(decoded)) { decoded = decoded.replace(rule.re, rule.to); decoded = decoded.replace(/\\.(mp3|m4a|flac|wav)(?=\\?|$)/i, rule.ext); url = encodeURI(decoded); isMiguFixed = true; log(` 🔄 [${cand.sid}] 反推命中: ${q}`); break; } } } } if (STRICT_HOST && !hostOk(url, platform)) { recordFail(cand, '串台'); log(' ❌ [' + cand.sid + '] 串台 | ' + url.slice(0, 80)); return; } if (STRICT_SUFFIX && !suffixOk(url, q)) { recordFail(cand, '格式不符'); let suffix = 'unknown'; const lowUrl = url.toLowerCase(); if (lowUrl.includes('.mflac')) suffix = 'mflac'; else if (lowUrl.includes('mgg')) suffix = 'mgg'; else if (lowUrl.includes('.mp3')) suffix = 'mp3'; else if (lowUrl.includes('.m4a')) suffix = 'm4a'; else if (lowUrl.includes('m800')) suffix = 'm800'; else { const match = lowUrl.match(/\\.([a-z0-9]+)(?:\\?|$)/); if (match) suffix = match[1]; } log(' 🚫 [' + cand.sid + '] 格式不符 ' + q + ' → ' + suffix); return; } const trialFeature = isTrialUrl(url); if (trialFeature) { recordFail(cand, trialFeature); log(' 🚫 [' + cand.sid + '] 拦截: ' + trialFeature + ' → ' + url.slice(0, 80)); return; } if (ENABLE_SIZE_CHECK && isLossless) { let finalProbe = await probeUrl(url); if (finalProbe.size === 0) { recordFail(cand, '测不出体积'); if (LOG_SIZE_CHECK) log(' 📉 [' + cand.sid + '] 测不出体积 判定为假货/外链 直接踢掉'); return; } if (expSize > 0) { const actualMB = finalProbe.size / 1048576; const expMB = expSize / 1048576; const minRule1 = Math.max(0, expMB - 5); const maxRule1 = expMB + 5; const baseTen = Math.floor(expMB / 10) * 10; const minRule2 = baseTen === 0 ? 0 : baseTen; const maxRule2 = baseTen + 10; const minMB = Math.min(minRule1, minRule2); const maxMB = Math.max(maxRule1, maxRule2); if (actualMB < minMB || actualMB > maxMB) { recordFail(cand, '体积不符'); if (LOG_SIZE_CHECK) log(' 🚫 [' + cand.sid + '] 体积异常 | 实际: ' + actualMB.toFixed(1) + 'MB | 预期: ' + expMB.toFixed(1) + 'MB | 合法区间: ' + minMB.toFixed(1) + '~' + maxMB.toFixed(1) + 'MB | 直接踢掉'); return; } else { if (LOG_SIZE_CHECK) log(' 🎯 [' + cand.sid + '] 体积通过 | 实际: ' + actualMB.toFixed(1) + 'MB | 落在 ' + minMB.toFixed(1) + '~' + maxMB.toFixed(1) + 'MB'); } } else { const actualMB = finalProbe.size / 1048576; const lowUrl = url.toLowerCase(); let isInvalid = false; if (q === 'atmos' || q === 'atmos_plus') { if (lowUrl.includes('.mp3')) { recordFail(cand, '假全景声(MP3)'); if (LOG_SIZE_CHECK) log(' 🚫 [' + cand.sid + '] 体积校验失败: 请求全景声却返回了 MP3'); isInvalid = true; } else if (actualMB < 5) { recordFail(cand, '体积过小(盲测)'); if (LOG_SIZE_CHECK) log(' 🚫 [' + cand.sid + '] 未知预期体积 但实际只有 ' + actualMB.toFixed(1) + 'MB 直接踢掉'); isInvalid = true; } else if (actualMB > 250) { recordFail(cand, '体积过大(盲测)'); if (LOG_SIZE_CHECK) log(' 🚫 [' + cand.sid + '] 未知预期体积 但实际高达 ' + actualMB.toFixed(1) + 'MB 直接踢掉'); isInvalid = true; } } else { if (lowUrl.includes('.mp3') || lowUrl.includes('.m4a')) { recordFail(cand, '假无损(MP3/M4A)'); if (LOG_SIZE_CHECK) log(' 🚫 [' + cand.sid + '] 体积校验失败: 请求无损却返回了 MP3/M4A'); isInvalid = true; } else if (actualMB < 10) { recordFail(cand, '体积过小(盲测)'); if (LOG_SIZE_CHECK) log(' 🚫 [' + cand.sid + '] 未知预期体积 但实际只有 ' + actualMB.toFixed(1) + 'MB 直接踢掉'); isInvalid = true; } else if (actualMB > 600) { recordFail(cand, '体积过大(盲测)'); if (LOG_SIZE_CHECK) log(' 🚫 [' + cand.sid + '] 未知预期体积 但实际高达 ' + actualMB.toFixed(1) + 'MB 直接踢掉'); isInvalid = true; } } if (isInvalid) return; if (LOG_SIZE_CHECK) log(' 🎯 [' + cand.sid + '] 盲测通过 | 实际: ' + actualMB.toFixed(1) + 'MB (未知预期)'); } } if (done) return; const ms = Date.now() - t0; recOk(action, scoreKey(cand.sid, q), ms); log(' ✅ [' + cand.sid + '] 成功 | ' + q + ' | ' + ms + 'ms | ' + url.slice(0, 120)); sidMap.set(String(url), cand.sid); done = true; mi.__is_resolved = true; clearTimers(); resolve(url); } fireAll(); }); } async function txGetUrl(mi, quality) { const isStrict = STRICT_LEVELS.indexOf(quality) >= 0; const q = isStrict ? quality : PLAY_LEVEL; const action = isStrict ? 'download' : 'play'; const FN_MAP = { tx_cy: qq_cy, tx_xhs: qq_xhs, tx_hyw: qq_hyw, tx_tang: qq_tang, tx_ht: qq_ht, tx_nki: qq_nki, tx_yx: qq_yx, tx_zddyr: qq_zddyr, tx_ly: tx_ly, tx_ikun: tx_ikun, tx_ikun2: tx_ikun2, tx_anime: tx_anime, sync_kw: sync_kw }; xcCandidates('tx', q).forEach(function (_c) { FN_MAP[_c.sid] = _c.fn; }); let list = isStrict ? (DOWNLOAD_ORDER.tx[q] || DOWNLOAD_ORDER.tx.flac || []).slice() : PLAY_ORDER.tx.slice(); list = sortByScore(action, list, q); var _own = {}; for (var _i = 0; _i < list.length; _i++) _own[list[_i]] = 1; list = list.concat(xcCandidates('tx', q, _own).map(function (c) { return c.sid; })); if (KW_FALLBACK.tx) list.push('sync_kw'); const candidates = []; for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] }); const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT; return await serialTry(candidates, mi, q, 'tx', action, timeout); } async function wyGetUrl(mi, quality) { const isStrict = STRICT_LEVELS.indexOf(quality) >= 0; const q = isStrict ? quality : PLAY_LEVEL; const action = isStrict ? 'download' : 'play'; const FN_MAP = { wy_cy: wy_cy, wy_cy2: wy_cy2, wy_ikun: wy_ikun, wy_ikun_key: wy_ikun_key, wy_nx: wy_nx, wy_ht: wy_ht, wy_ht2: wy_ht2, wy_ht3: wy_ht3, wy_hyw: wy_hyw, wy_zddyr: wy_zddyr, wy_qgg: wy_qgg, wy_nanorocky: wy_nanorocky, wy_bugpk: wy_bugpk, wy_xt: wy_xt, wy_xtv2: wy_xtv2, wy_ikun2: wy_ikun2, wy_gdstudio: wy_gdstudio, wy_anime: wy_anime, sync_kw: sync_kw }; xcCandidates('wy', q).forEach(function (_c) { FN_MAP[_c.sid] = _c.fn; }); let list = isStrict ? (DOWNLOAD_ORDER.wy[q] || DOWNLOAD_ORDER.wy.flac || []).slice() : PLAY_ORDER.wy.slice(); list = sortByScore(action, list, q); var _own = {}; for (var _i = 0; _i < list.length; _i++) _own[list[_i]] = 1; list = list.concat(xcCandidates('wy', q, _own).map(function (c) { return c.sid; })); if (KW_FALLBACK.wy) list.push('sync_kw'); const candidates = []; for (let i = 0; i < list.length; i++) { if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] }); } const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT; return await serialTry(candidates, mi, q, 'wy', action, timeout); } async function kgGetUrl(mi, quality) { const isStrict = STRICT_LEVELS.indexOf(quality) >= 0; const q = isStrict ? quality : PLAY_LEVEL; const action = isStrict ? 'download' : 'play'; const FN_MAP = { kg_ht: kg_ht, kg_zddyr: kg_zddyr, kg_hyw: kg_hyw, kg_ikun: kg_ikun, kg_ikun2: kg_ikun2, kg_anime: kg_anime, sync_kw: sync_kw }; xcCandidates('kg', q).forEach(function (_c) { FN_MAP[_c.sid] = _c.fn; }); let list = isStrict ? (DOWNLOAD_ORDER.kg[q] || DOWNLOAD_ORDER.kg.flac || []).slice() : PLAY_ORDER.kg.slice(); list = sortByScore(action, list, q); var _own = {}; for (var _i = 0; _i < list.length; _i++) _own[list[_i]] = 1; list = list.concat(xcCandidates('kg', q, _own).map(function (c) { return c.sid; })); if (KW_FALLBACK.kg) list.push('sync_kw'); const candidates = []; for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] }); const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT; return await serialTry(candidates, mi, q, 'kg', action, timeout); } async function kwGetUrl(mi, quality) { const isStrict = STRICT_LEVELS.indexOf(quality) >= 0; const q = isStrict ? quality : PLAY_LEVEL; const action = isStrict ? 'download' : 'play'; const FN_MAP = { kw_mobi: kw_mobi, kw_car: kw_car, kw_zx: kw_zx, kw_ht: kw_ht, kw_ikun: kw_ikun, kw_ikun2: kw_ikun2, kw_anime: kw_anime }; xcCandidates('kw', q).forEach(function (_c) { FN_MAP[_c.sid] = _c.fn; }); let list = isStrict ? (DOWNLOAD_ORDER.kw[q] || DOWNLOAD_ORDER.kw.flac || []).slice() : PLAY_ORDER.kw.slice(); list = sortByScore(action, list, q); var _own = {}; for (var _i = 0; _i < list.length; _i++) _own[list[_i]] = 1; list = list.concat(xcCandidates('kw', q, _own).map(function (c) { return c.sid; })); const candidates = []; for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] }); const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT; return await serialTry(candidates, mi, q, 'kw', action, timeout); } async function mgGetUrl(mi, quality) { const isStrict = STRICT_LEVELS.indexOf(quality) >= 0; const q = isStrict ? quality : PLAY_LEVEL; const action = isStrict ? 'download' : 'play'; const FN_MAP = { mg_sy: mg_sy, mg_wen: mg_wen, mg_zddyr: mg_zddyr, mg_zddyr2: mg_zddyr2, sync_kw: sync_kw }; xcCandidates('mg', q).forEach(function (_c) { FN_MAP[_c.sid] = _c.fn; }); let list = isStrict ? (DOWNLOAD_ORDER.mg[q] || DOWNLOAD_ORDER.mg.flac || []).slice() : PLAY_ORDER.mg.slice(); list = sortByScore(action, list, q); var _own = {}; for (var _i = 0; _i < list.length; _i++) _own[list[_i]] = 1; list = list.concat(xcCandidates('mg', q, _own).map(function (c) { return c.sid; })); if (KW_FALLBACK.mg) list.push('sync_kw'); const candidates = []; for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] }); const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT; return await serialTry(candidates, mi, q, 'mg', action, timeout); } const SOURCE_GETTERS = { tx: txGetUrl, wy: wyGetUrl, kg: kgGetUrl, kw: kwGetUrl, mg: mgGetUrl, }; async function fetchUrlBySource(source, mi, quality) { const getter = SOURCE_GETTERS[source]; if (!getter) throw new Error('未知音源: ' + source); return await getter(mi, quality); } function cleanupCache() { const now = Date.now(); if (urlCache.size > CACHE_MAX) { const keys = Array.from(urlCache.keys()); for (let i = 0; i < keys.length && urlCache.size > CACHE_MAX; i++) { const v = urlCache.get(keys[i]); if (!v || (v.expire || 0) < now) urlCache.delete(keys[i]); } } const ks = Array.from(noSourceMap.keys()); for (let i = 0; i < ks.length; i++) { const v = noSourceMap.get(ks[i]); if (v && v.expire && v.expire < now) noSourceMap.delete(ks[i]); } } const XC_CONFIG = { kw: { name: '酷我音乐', apis: [ { api: 'https://musicserver.haitangw.cc/v1/music/resolve-url', idField: ['hash', 'rid', 'songId', 'songmid', 'id'], method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' }, body: { source: 'kw', rid: '{id}', level: '{quality}' }, urlField: ['data.url'], quality: { atmos: 'atmos', atmos_plus: 'atmos_plus', master: 'master' } }, { api: 'http://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_6.6.6.6_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid={id}&br={quality}', idField: ['rid', 'hash', 'songId', 'id', 'songmid'], urlField: ['data.url'], quality: { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac', hires: '4000kflac', atmos: '20201kmflac', atmos_plus: '20501kmflac', master: '20900kmflac' }, headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' } } ] }, kg: { name: '酷狗音乐', apis: [ { api: 'http://103.79.184.97/api/music/url?source=kg&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG', idField: ['hash', 'songmid', 'id', 'rid'], headers: { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': '6C1F-53W0-GRKI-EVFG' }, urlField: ['url', 'data.url'], quality: { '128k': '128k', '320k': '320k', flac: 'flac' } }, { api: 'https://yy.zddyr.top/lx/api/?source=kg&quality={quality}&mainHash={id}', idField: ['hash', 'songmid', 'id', 'rid'], urlField: ['url'], quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' } }, { api: 'https://musicserver.haitangw.cc/v1/music/resolve-url', idField: ['hash', 'songmid', 'id', 'rid'], method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' }, body: { source: 'kg', rid: '{id}', level: '{quality}' }, urlField: ['data.url'], quality: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', hires: 'hires', atmos: 'atmos', master: 'clear' } } ] }, tx: { name: 'QQ音乐', apis: [ { api: 'http://103.79.184.97/api/music/url?source=tx&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG', idField: ['songmid', 'id', 'hash'], headers: { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': '6C1F-53W0-GRKI-EVFG' }, urlField: ['url', 'data.url'], quality: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit' } }, { api: 'https://yy.zddyr.top/lx/api/?source=tx&songmid={id}&quality={quality}', idField: ['songmid', 'id', 'hash'], urlField: ['url'], quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' } }, { api: 'https://tang.api.s01s.cn/music_open_api.php?mid={id}', idField: ['songmid', 'id', 'hash'], urlField: ['song_play_url_pq', 'song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard', 'song_play_url', 'song_play_url_fq'], quality: { '128k': 'song_play_url_standard', '320k': 'song_play_url_hq', flac: 'song_play_url_sq', flac24bit: 'song_play_url_pq', atmos: 'song_play_url_pq' }, after: (data) => { if (!data) throw new Error('tang 无响应'); const fields = ['song_play_url_pq', 'song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard', 'song_play_url', 'song_play_url_fq']; for (const f of fields) { if (typeof data[f] === 'string' && data[f].trim()) return data[f].trim(); } throw new Error('tang 无链接'); } }, { api: 'https://musicserver.haitangw.cc/v1/music/resolve-url', idField: ['songmid', 'id', 'hash'], method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' }, body: { source: 'tx', rid: '{id}', level: '{quality}' }, urlField: ['data.url'], quality: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires', hires: 'hires', atmos: '1999', atmos_plus: '2999', master: 'jymaster' } }, { api: 'https://a.aa.cab/qq.music?msg={keyword}&n=1&type={quality}', idField: ['songmid', 'id', 'hash'], urlField: ['data.music', 'playUrl', 'url', 'data.url'], quality: { '128k': '0', '320k': '1', flac: '4', master: '5' } } ] }, wy: { name: '网易云音乐', apis: [ { api: 'https://c.wwwweb.top/music/url', idField: ['hash', 'songmid'], urlField: ['url'], method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'lx-music-desktop/2.10.1' }, body: { source: 'wy', musicId: '{id}', quality: '{quality}' }, quality: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', hires: 'hires', atmos: 'atmos', master: 'master' }, after: (data) => { if (data && data.code === 200 && data.url) return data.url; throw new Error((data && data.message) || '无数据'); } }, { api: 'https://musicserver.haitangw.cc/v1/music/resolve-url', idField: ['songmid', 'id', 'hash'], method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' }, body: { source: 'wy', rid: '{id}', level: '{quality}' }, urlField: ['data.url'], quality: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires', hires: 'hires', atmos: 'jyeffect', master: 'jymaster' } }, { api: 'https://yy.zddyr.top/lx/api/?source=wy&songmid={id}&quality={quality}', idField: ['hash', 'songmid', 'id'], urlField: ['url', 'data.url'], quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' } }, { api: 'https://mcp.nianxinxz.com/share/ceshi/wy.php?id={id}&level={quality}', idField: ['hash', 'songmid', 'id'], urlField: ['url'], quality: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires', hires: 'hires', master: 'jymaster', atmos: 'jyeffect' }, after: (data) => { if (data && data.code === 200 && data.url) return data.url; throw new Error((data && data.message) || 'mcp 无数据'); } }, { api: 'http://103.79.184.97/api/music/url?platform=wy&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG', idField: ['songmid', 'songId', 'id', 'hash'], urlField: ['url', 'data.url', 'data'], quality: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', hires: 'hires' }, headers: { 'User-Agent': 'lx-music-mobile/2.0.0', 'X-Card-Key': '6C1F-53W0-GRKI-EVFG' } } ] }, mg: { name: '咪咕音乐', apis: [ { api: 'https://yy.zddyr.top/lx/api/?source=migu&songmid={id}&quality={quality}', idField: ['songmid', 'id', 'hash'], urlField: ['url', 'data.url'], quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' } }, { api: 'https://oiapi.net/api/MiGu_Music?msg={keyword}&br={quality}&n=1', idField: ['songmid', 'id', 'hash'], urlField: ['data.url', 'url'], quality: { '128k': 'LQ', '320k': 'HQ', flac: 'SQ', hires: 'SQ' } } ] } }; const XC_CHAIN = { master: ['master', 'atmos_plus', 'atmos'], jymaster: ['master', 'atmos_plus', 'atmos', 'jymaster'], atmos_plus: ['atmos_plus', 'atmos'], atmos: ['atmos'], sky: ['atmos_plus', 'atmos'], jyeffect: ['atmos'], hires: ['hires', 'flac24bit', 'flac'], flac24bit: ['flac24bit', 'flac'], flac: ['flac'], '320k': ['320k'], '128k': ['128k'] }; const xcSubst = (val, map) => typeof val === 'string' ? val.replace(/\\{(id|quality|keyword)\\}/g, (_, k) => map[k] ?? '') : Array.isArray(val) ? val.map(v => xcSubst(v, map)) : (val && typeof val === 'object') ? Object.fromEntries(Object.entries(val).map(([k, v]) => [k, xcSubst(v, map)])) : val; const xcHas = (api, name) => [api.api, api.body, api.headers].some(v => v && JSON.stringify(v).includes('{' + name + '}')); function xcMakeFn(platform, api, levelMap) { return async function xcApi(mi, q) { const level = levelMap[q]; if (!level) throw new Error('不支持 ' + q); const needId = xcHas(api, 'id'); const needKw = xcHas(api, 'keyword'); const id = needId ? idOf(mi, platform) : ''; if (needId && !id) throw new Error('缺少ID'); const kw = needKw ? encodeURIComponent(mi.name || mi.title || mi.songname || '') : ''; if (needKw && !kw) throw new Error('缺少歌曲名'); const map = { id: id, keyword: kw, quality: api.quality[level] }; const url = xcSubst(api.api, map); const headers = api.headers ? xcSubst(api.headers, map) : { 'User-Agent': 'Mozilla/5.0' }; let data; if ((api.method || 'GET') === 'POST') { data = await httpPost(url, api.body ? xcSubst(api.body, map) : {}, headers); } else { data = await httpGet(url, null, headers); } let out = null; if (typeof api.after === 'function') { const parsed = api.after(data); out = typeof parsed === 'string' ? parsed : pickField(parsed, api.urlField || ['url']); } else { out = pickField(data, api.urlField || ['url', 'data.url']); } if (!out) throw new Error('无URL'); return httpsToHttp(out); }; } const XC_SOURCES = (function compile() { const out = {}; Object.keys(XC_CONFIG).forEach(function (p) { const byLevel = {}; XC_CONFIG[p].apis.forEach(function (api, i) { const sid = 'std_' + p + '_' + (api.method === 'POST' ? 'p' : 'g') + i; const declared = Object.keys(api.quality || {}); const levelMap = {}; Object.keys(XC_CHAIN).forEach(function (want) { for (let i = 0; i < XC_CHAIN[want].length; i++) { const lv = XC_CHAIN[want][i]; if (declared.indexOf(lv) >= 0) { levelMap[want] = lv; break; } } }); if (!Object.keys(levelMap).length) return; const fn = xcMakeFn(p, api, levelMap); Object.keys(levelMap).forEach(function (lv) { (byLevel[lv] = byLevel[lv] || []).push({ sid: sid, fn: fn }); }); }); out[p] = byLevel; }); return out; })(); function xcCandidates(platform, q, existingSids) { const arr = (XC_SOURCES[platform] || {})[q] || []; const seen = {}, list = []; for (let i = 0; i < arr.length; i++) { if (seen[arr[i].sid]) continue; if (existingSids && existingSids[arr[i].sid]) continue; seen[arr[i].sid] = 1; list.push(arr[i]); } return list; } function syncQualityTable() { const ORDER = ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master', 'jymaster', 'sky', 'jyeffect']; Object.keys(XC_SOURCES).forEach(function (p) { if (!sourceConfig[p]) return; const set = {}; sourceConfig[p].qualitys.forEach(function (q) { set[q] = 1; }); Object.keys(XC_SOURCES[p]).forEach(function (lv) { if ((XC_SOURCES[p][lv] || []).length) set[lv] = 1; }); sourceConfig[p].qualitys = ORDER.filter(function (q) { return set[q]; }); }); } const sourceConfig = { tx: { name: 'QQ音乐', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master', 'jyeffect', 'sky', 'jymaster'] }, wy: { name: '网易云', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master', 'jymaster', 'sky', 'jyeffect'] }, kg: { name: '酷狗', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master', 'jymaster', 'sky'] }, kw: { name: '酷我', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'] }, mg: { name: '咪咕', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'] }, }; syncQualityTable(); const handleGetMusicUrl = async (source, musicInfo, quality) => { const songId = musicInfo.hash ?? musicInfo.songmid ?? musicInfo.id; if (!songId) throw new Error('无法获取歌曲ID'); const title = musicInfo.title || musicInfo.name || '未知歌曲'; const singer = musicInfo.artist || musicInfo.singer || '未知歌手'; const t0 = Date.now(); const supported = sourceConfig[source] ? sourceConfig[source].qualitys : ['128k']; const targetQuality = supported.indexOf(quality) >= 0 ? quality : (supported[supported.length - 1] || '128k'); const hostSize = expectedSize(musicInfo, targetQuality); const expLog = hostSize > 0 ? (hostSize / 1048576).toFixed(2) + 'mb' : '未知'; log('--- 开始 | ' + source + ' | ' + targetQuality + ' | ' + title + ' - ' + singer + ' | id=' + songId + ' | ' + expLog); try { const pack = await getOrFetchUrl(source, musicInfo, targetQuality); const url = pack._url; const fromCache = pack._fromCache; const cost = Date.now() - t0; const sid = sidMap.get(String(url)) || (fromCache ? '缓存' : '未知'); log('--- 结束 | ' + (fromCache ? '命中缓存' : '成功') + ' | ' + cost + 'ms | 最终使用源: ' + sid + (fromCache ? ' | ' + String(url) : '')); return url; } catch (e) { log('--- 结束 | 失败 | ' + (Date.now() - t0) + 'ms | ' + (e && e.message ? e.message : String(e)).slice(0, 160)); throw e; } }; on(EVENT_NAMES.request, function (payload) { const action = payload.action, source = payload.source, info = payload.info; if (action !== 'musicUrl') return Promise.reject(new Error('action not support')); if (!info || !info.musicInfo) return Promise.reject(new Error('请求参数不完整'));\ncleanupCache();\nconst q = info.type || PLAY_LEVEL;\nreturn handleGetMusicUrl(source, info.musicInfo, q);\n});\nsend(EVENT_NAMES.inited, {\nopenDevTools: false,\nsources: sourceConfig,\n});\n";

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
            console.warn("[星尘音源-网易云音乐] LX 音源初始化失败:", e && e.message);
        });
    }
    return __lxBootPromise;
}

module.exports = {
    platform: "星尘音源-网易云音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/lx2musicfree/%E6%98%9F%E5%B0%98%E9%9F%B3%E6%BA%90/%E7%BD%91%E6%98%93%E4%BA%91%E9%9F%B3%E4%B9%90/index.js",
    description: "网易云音乐 · LX 音源「星尘音乐源」移植(搜索=官方接口,取源=LX脚本)",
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
