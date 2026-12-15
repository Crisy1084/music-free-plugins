/**
 * 轻量音源-网易云音乐 v0.0.1
 * 由 lx2musicfree 生成:2026-12-15
 * LX 音源:轻量音源（四平台多源并行） v2.1.0 作者:本地定制
 * 搜索:网易云音乐官方接口;取源:LX 脚本(轻量音源)
 */
"use strict";

var LX_SCRIPT = "/**\n * @name 轻量音源（四平台多源并行）\n * @description QQ/网易/酷狗/酷我多线路并发取链，谁先通过音频头校验用谁；含超时取消与冷却。\n * @version 2.1.0\n * @author 本地定制\n * @license MIT\n */\n(function () {\n  'use strict';\n  var lx = globalThis.lx;\n  if (!lx || !lx.request || !lx.on || !lx.send) throw new Error('播放器未提供 LX 音源接口');\n\n  // 当前默认只显示 QQ/网易，并关闭跨平台换歌。\n  // 需要旧版的五平台同曲兜底时，可将下面两项分别改为 false / true。\n  var DEFAULTS = {\n    focusQQWY: false,\n    allowSameSongFallback: true,\n    requestTimeoutMs: 3000,\n    headTimeoutMs: 1500,\n    totalTimeoutMs: 6000,\n    hedgeDelayMs: 0,\n    cooldownMs: 45000,\n    cacheTtlMs: 75000,\n    cacheRecheckMs: 20000,\n    maxCacheEntries: 96,\n    maxHttpRequests: 5,\n    maxResolverJobs: 3,\n    disabledProviders: [],\n    // wy-ffapi 与 wy-bileizhen 已适配，但本次有超时样本，默认不排入队列。\n    extraProviders: ['qq-lzm', 'wy-yutang', 'wy-kangqi', 'wy-qjqq', 'wy-lzm']\n  };\n  // 可选的宿主配置，仅覆盖已知键；不使用浏览器或 Node API。\n  var CONFIG = Object.assign({}, DEFAULTS);\n  var override = globalThis.__QINGLIU_CONFIG__;\n  if (override) Object.keys(DEFAULTS).forEach(function (key) {\n    if (override[key] !== undefined) CONFIG[key] = override[key];\n  });\n\n  var UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36';\n  var aliases = { qq: 'tx', tencent: 'tx', netease: 'wy', kuwo: 'kw', kugou: 'kg', migu: 'mg' };\n  var names = { tx: 'QQ音乐', wy: '网易云音乐', kw: '酷我音乐', kg: '酷狗音乐', mg: '咪咕音乐' };\n  var cache = new Map(), pending = new Map(), health = new Map();\n  var httpActive = 0, httpQueue = [], gdTimes = [];\n\n  function fail(message, kind) {\n    var error = new Error(message);\n    error.kind = kind || 'network';\n    return error;\n  }\n  function first(info, fields) {\n    for (var i = 0; i < fields.length; i++) {\n      var value = info[fields[i]];\n      if ((typeof value === 'string' || typeof value === 'number') && String(value).trim()) return String(value).trim();\n      if (info.meta) {\n        value = info.meta[fields[i]];\n        if ((typeof value === 'string' || typeof value === 'number') && String(value).trim()) return String(value).trim();\n      }\n    }\n    return '';\n  }\n  function getId(source, info) {\n    var fields = source === 'kg' ? ['hash', 'songmid', 'id'] :\n      source === 'mg' ? ['copyrightId', 'songmid', 'id'] :\n      source === 'kw' ? ['rid', 'songmid', 'id', 'hash'] : ['songmid', 'mid', 'id', 'hash'];\n    return first(info, fields).replace(source === 'kw' ? /^MUSIC_/ : /$^/, '');\n  }\n  function duration(info) {\n    var value = info.interval || info.duration || info.DURATION || 0;\n    if (typeof value === 'string' && value.indexOf(':') >= 0) {\n      return value.split(':').reduce(function (a, b) { return a * 60 + Number(b); }, 0) || 0;\n    }\n    value = Number(value) || 0;\n    return value > 10000 ? value / 1000 : value;\n  }\n  function normalized(value) {\n    return String(value || '').toLowerCase().replace(/&nbsp;/gi, '').replace(/（/g, '(').replace(/）/g, ')').replace(/\\s+/g, '');\n  }\n  function singerKey(value) {\n    return String(value || '').split(/\\s*[、/&＆;,，]\\s*/).map(normalized).filter(Boolean).sort().join('|');\n  }\n  function query(values) {\n    return Object.keys(values).map(function (key) { return encodeURIComponent(key) + '=' + encodeURIComponent(values[key]); }).join('&');\n  }\n  function json(value) {\n    if (typeof value === 'string') {\n      try { return JSON.parse(value); } catch (_) { throw fail('接口未返回 JSON', 'business'); }\n    }\n    return value;\n  }\n  function searchJson(text) {\n    if (typeof text !== 'string') return text;\n    try { return JSON.parse(text); } catch (_) {}\n    // 旧搜索 API 使用单引号字符串；逐字符转义为 JSON，绝不 eval。\n    var out = '', i = 0;\n    while (i < text.length) {\n      var ch = text[i++];\n      if (ch === \"'\" || ch === '\"') {\n        var quote = ch, value = '', closed = false;\n        while (i < text.length) {\n          ch = text[i++];\n          if (ch === quote) { closed = true; break; }\n          if (ch !== '\\\\') { value += ch; continue; }\n          ch = text[i++];\n          var simple = { n: '\\n', r: '\\r', t: '\\t', b: '\\b', f: '\\f', '\\\\': '\\\\', \"'\": \"'\", '\"': '\"', '/': '/' };\n          if (Object.prototype.hasOwnProperty.call(simple, ch)) value += simple[ch];\n          else if ((ch === 'u' && /^[0-9a-f]{4}$/i.test(text.slice(i, i + 4))) || (ch === 'x' && /^[0-9a-f]{2}$/i.test(text.slice(i, i + 2)))) {\n            var length = ch === 'u' ? 4 : 2;\n            value += String.fromCharCode(parseInt(text.slice(i, i + length), 16));\n            i += length;\n          } else value += '\\\\' + ch;\n        }\n        if (!closed) throw fail('备用搜索返回不完整', 'business');\n        out += JSON.stringify(value);\n      } else if (/[A-Za-z_]/.test(ch)) {\n        var word = ch;\n        while (i < text.length && /[A-Za-z_]/.test(text[i])) word += text[i++];\n        out += ({ True: 'true', False: 'false', None: 'null' })[word] || word;\n      } else out += ch;\n    }\n    try { return JSON.parse(out); } catch (_) { throw fail('备用搜索格式无法解析', 'business'); }\n  }\n  function urlFrom(data) {\n    data = json(data);\n    if (!data || typeof data !== 'object') throw fail('接口返回空数据', 'business');\n    if (data.code === 429 || data.code === 401 || data.code === 403 || data.code === 'APP_UPGRADE_REQUIRED') {\n      throw fail('接口限流或需要授权', 'limited');\n    }\n    var url = data.url || (data.data && data.data.url);\n    if (typeof url !== 'string' || !/^https?:\\/\\/[^\\s]+$/i.test(url.trim())) throw fail('该接口无可用歌曲', 'business');\n    return url.trim();\n  }\n  function makeContext() {\n    var listeners = [];\n    return {\n      stopped: false,\n      deadline: Date.now() + CONFIG.totalTimeoutMs,\n      add: function (fn) { listeners.push(fn); return fn; },\n      remove: function (fn) { var i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); },\n      stop: function () {\n        if (this.stopped) return;\n        this.stopped = true;\n        listeners.slice().forEach(function (fn) { fn(); });\n        listeners = [];\n      }\n    };\n  }\n  function drain() {\n    while (httpActive < CONFIG.maxHttpRequests && httpQueue.length) {\n      var item = httpQueue.shift();\n      if (!item.done()) item.start();\n    }\n  }\n  function http(ctx, url, options, timeout) {\n    return new Promise(function (resolve, reject) {\n      var settled = false, started = false, abort = null;\n      var remaining = ctx.deadline - Date.now();\n      var wanted = timeout || CONFIG.requestTimeoutMs;\n      var wait = Math.min(wanted, remaining);\n      var deadlineLimited = remaining <= wanted;\n      var timer;\n      function finish(error, response, cancel) {\n        if (settled) return;\n        settled = true;\n        clearTimeout(timer);\n        ctx.remove(onCancel);\n        if (cancel && typeof abort === 'function') { try { abort(); } catch (_) {} }\n        if (started) httpActive--;\n        if (error) reject(error); else resolve(response);\n        drain();\n      }\n      function onCancel() { finish(fail('请求已取消', 'cancel'), null, true); }\n      var item = {\n        done: function () { return settled || ctx.stopped; },\n        start: function () {\n          started = true;\n          httpActive++;\n          try {\n            abort = lx.request(url, Object.assign({ method: 'GET', headers: { 'User-Agent': UA }, timeout: wait }, options || {}), function (error, response, body) {\n              if (error) return finish(fail('网络请求失败', 'network'));\n              response = response || {};\n              if (response.body === undefined) response.body = body;\n              if (Number(response.statusCode) === 429) return finish(fail('接口限流', 'limited'));\n              if (Number(response.statusCode) >= 400) return finish(fail('HTTP ' + response.statusCode, Number(response.statusCode) >= 500 ? 'network' : 'business'));\n              finish(null, response);\n            });\n          } catch (_) { finish(fail('宿主请求异常', 'network')); }\n          // 兼容同步 callback 以及宿主随后才返回取消句柄的情况。\n          if (settled && ctx.stopped && typeof abort === 'function') { try { abort(); } catch (_) {} }\n        }\n      };\n      if (ctx.stopped || wait <= 0) return reject(fail('总等待时间已用完', 'cancel'));\n      ctx.add(onCancel);\n      timer = setTimeout(function () {\n        if (deadlineLimited) ctx.stop();\n        else finish(fail('接口超时', started ? 'network' : 'cancel'), null, true);\n      }, wait);\n      httpQueue.push(item);\n      drain();\n    });\n  }\n  function header(headers, name) {\n    headers = headers || {};\n    var keys = Object.keys(headers);\n    for (var i = 0; i < keys.length; i++) if (keys[i].toLowerCase() === name) return String(headers[keys[i]]);\n    return '';\n  }\n  function verify(ctx, url, info) {\n    return http(ctx, url, { method: 'HEAD', headers: { 'User-Agent': UA } }, CONFIG.headTimeoutMs).then(function (response) {\n      if (![200, 206].includes(Number(response.statusCode))) throw fail('音频链接状态异常', 'media');\n      var type = header(response.headers, 'content-type').toLowerCase();\n      if (!/audio|octet-stream|application\\/ogg/.test(type) || /html|json|text\\//.test(type)) throw fail('返回的不是音频', 'media');\n      var size = Number(header(response.headers, 'content-length')) || 0;\n      var seconds = duration(info);\n      // 阻止错误提示音及明显短于目标曲目的试听片段；这不是完整音轨/编码校验。\n      var minimum = Math.max(128000, seconds * 3000);\n      if (size > 0 && size < minimum) throw fail('返回的是短片段或提示音', 'media');\n      return url;\n    }).catch(function (error) {\n      if (error.kind === 'business' && /HTTP 40[13]/.test(error.message)) error.kind = 'media';\n      throw error;\n    });\n  }\n  function post(ctx, url, body) {\n    return http(ctx, url, { method: 'POST', headers: { 'User-Agent': 'lx-music-mobile/2.0.0', 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return urlFrom(r.body); });\n  }\n  function wwwweb(ctx, source, info, quality) {\n    return post(ctx, 'https://c.wwwweb.top/music/url', { source: source, musicId: getId(source, info), quality: quality });\n  }\n  function qqResolve(ctx, info) {\n    return http(ctx, 'https://api.xunhuisi.store/API/QQMusic/Song.php?' + query({ mid: getId('tx', info), type: 'json' })).then(function (r) {\n      var data = json(r.body);\n      if (!data || Number(data.code) !== 200 || typeof data.music_url !== 'string') throw fail('QQ 专用接口没有可播音频', 'business');\n      var url = data.music_url.trim();\n      if (!/^https?:\\/\\/[^\\s]+$/i.test(url)) throw fail('QQ 音频地址无效', 'business');\n      return url;\n    });\n  }\n  function pathValue(data, path) {\n    var keys = path.split('.');\n    for (var i = 0; i < keys.length; i++) {\n      if (data === null || data === undefined) return undefined;\n      data = data[keys[i]];\n    }\n    return data;\n  }\n  function apiUrl(response, paths) {\n    var data = json(response.body);\n    if (!data || typeof data !== 'object') throw fail('备用接口无歌曲数据', 'business');\n    var code = data.code === undefined ? data.status : data.code;\n    if ([401, 403, 429].indexOf(Number(code)) >= 0) throw fail('备用接口需要授权或被限流', 'limited');\n    for (var i = 0; i < paths.length; i++) {\n      var value = pathValue(data, paths[i]);\n      if (typeof value === 'string' && /^https?:\\/\\/[^\\s]+$/i.test(value.trim())) return value.trim();\n    }\n    throw fail('备用接口没有音频地址', 'business');\n  }\n  function formRequest(ctx, url, values, referer) {\n    var headers = { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' };\n    if (referer) headers.Referer = referer;\n    return http(ctx, url, { method: 'POST', headers: headers, body: query(values) });\n  }\n  // 不使用共享账号卡密；每个接口只读取明确的音频字段。\n  var EXTRA = {\n    'qq-lzm': { source: 'tx', qualities: ['128k', '320k'], run: function (ctx, info) {\n      return formRequest(ctx, 'https://music.lzmhhh.com/api/music/url', { id: getId('tx', info), type: 'qq' }, 'https://music.lzmhhh.com/').then(function (r) { return apiUrl(r, ['data', 'data.url']); });\n    } },\n    'wy-yutang': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {\n      return http(ctx, 'https://api.yutangxiaowu.cn/api/music/Song_V1?' + query({ url: getId('wy', info), level: level(quality), type: 'json' })).then(function (r) { return apiUrl(r, ['url', 'data.url']); });\n    } },\n    'wy-kangqi': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {\n      return formRequest(ctx, 'https://ncm.kangqiovo.com/Song_V1', { url: getId('wy', info), level: level(quality), type: 'json' }, 'https://ncm.kangqiovo.com/').then(function (r) { return apiUrl(r, ['data.url', 'url']); });\n    } },\n    'wy-qjqq': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {\n      return formRequest(ctx, 'https://metings.qjqq.cn/Song_V1', { url: getId('wy', info), level: level(quality), type: 'json' }).then(function (r) { return apiUrl(r, ['data.url', 'url']); });\n    } },\n    'wy-ffapi': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {\n      return http(ctx, 'https://ffapi.cn/int/v1/netease_url?' + query({ id: getId('wy', info), quality: level(quality) })).then(function (r) { return apiUrl(r, ['url', 'data.url']); });\n    } },\n    'wy-bileizhen': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {\n      // 这是音频流型接口；直接交给统一 HEAD 校验，不能先下载整首再当 JSON 解析。\n      return Promise.resolve('https://api.bileizhen.top/api/netease?' + query({ id: getId('wy', info), level: level(quality) }));\n    } },\n    'wy-lzm': { source: 'wy', qualities: ['320k'], run: function (ctx, info) {\n      // 该接口固定返回其服务端音质，不把它当作 FLAC 或低码率专线。\n      return formRequest(ctx, 'https://music.lzmhhh.com/api/music/url', { id: getId('wy', info), type: 'wy' }, 'https://music.lzmhhh.com/').then(function (r) { return apiUrl(r, ['data', 'data.url']); });\n    } }\n  };\n  function level(quality) { return { '128k': 'standard', '320k': 'exhigh', flac: 'lossless' }[quality]; }\n\n  // ==== 酷狗（kg）直连通道 ====\n  function kugouMobile(ctx, info) {\n    var hash = getId('kg', info);\n    if (!hash) return Promise.reject(fail('酷狗歌曲缺少 hash', 'business'));\n    return http(ctx, 'https://m.kugou.com/app/i/getSongInfo.php?' + query({ cmd: 'playInfo', hash: hash }), {\n      headers: { 'User-Agent': UA, 'Referer': 'https://m.kugou.com/' }\n    }).then(function (r) {\n      var data = json(r.body);\n      var url = data && (data.url || (data.data && data.data.url));\n      if (typeof url !== 'string' || !/^https?:\\/\\//i.test(url)) throw fail('酷狗 playInfo 没有返回播放地址', 'business');\n      return url;\n    });\n  }\n  function kugouWebApi(ctx, info) {\n    var hash = getId('kg', info);\n    if (!hash) return Promise.reject(fail('酷狗歌曲缺少 hash', 'business'));\n    var mid = ''; for (var i = 0; i < 32; i++) mid += '0123456789abcdef'[Math.floor(Math.random() * 16)];\n    var dfid = '1' + Math.random().toString(16).slice(2, 10) + '9';\n    var albumId = first(info, ['albumId', 'album_id', 'albumid']);\n    return http(ctx, 'https://wwwapi.kugou.com/yy/index.php?' + query({ r: 'play/getdata', hash: hash, album_id: albumId, dfid: dfid, mid: mid, platid: '4' }), {\n      headers: { 'User-Agent': UA, 'Referer': 'https://www.kugou.com/', 'Cookie': 'kg_mid=' + mid + '; kg_dfid=' + dfid + ';' }\n    }).then(function (r) {\n      var data = json(r.body);\n      var url = data && data.data && (data.data.play_url || data.data.play_backup_url);\n      if (typeof url !== 'string' || !/^https?:\\/\\//i.test(url)) throw fail('酷狗接口没有返回播放地址', 'business');\n      return url;\n    });\n  }\n  function kuwoDirect(ctx, info, quality) {\n    var br = { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac' }[quality];\n    return http(ctx, 'http://nmobi.kuwo.cn/mobi.s?' + query({ f: 'web', user: 0, source: 'kwplayerhd_ar_1.1.4.5_tianbao_T1A_qirui.apk', type: 'convert_url_with_sign', rid: getId('kw', info), br: br })).then(function (r) { return urlFrom(r.body); });\n  }\n  function gd(ctx, info, quality) {\n    var now = Date.now();\n    gdTimes = gdTimes.filter(function (t) { return now - t < 300000; });\n    if (gdTimes.length >= 40) return Promise.reject(fail('GD 公共接口暂缓请求', 'limited'));\n    gdTimes.push(now);\n    return http(ctx, 'https://music-api.gdstudio.xyz/api.php?' + query({ types: 'url', source: 'netease', id: getId('wy', info), br: { '128k': 128, '320k': 320, flac: 740 }[quality] })).then(function (r) { return urlFrom(r.body); });\n  }\n  function sameSong(info, candidate) {\n    var title = normalized(info.name || info.songname || info.songName);\n    var artist = singerKey(info.singer || info.artist);\n    // 使用 SONGNAME 保留伴奏/现场/片段标记，不能只看接口的通用 NAME 字段。\n    if (!title || !artist || title !== normalized(candidate.SONGNAME || candidate.NAME) || artist !== singerKey(candidate.ARTIST)) return false;\n    var targetDuration = duration(info), candidateDuration = duration(candidate);\n    if (targetDuration && candidateDuration && Math.abs(targetDuration - candidateDuration) > 4) return false;\n    var album = normalized(info.albumName || info.album);\n    var candidateAlbum = normalized(candidate.ALBUM);\n    if (album && candidateAlbum && album !== candidateAlbum) return false;\n    // 没有时长可交叉核对时，必须有相同专辑。\n    if (!(targetDuration && candidateDuration) && !(album && candidateAlbum && album === candidateAlbum)) return false;\n    return true;\n  }\n  function matchKuwo(ctx, info) {\n    var title = info.name || info.songname || info.songName;\n    var artist = info.singer || info.artist;\n    if (!title || !artist) return Promise.reject(fail('缺少歌名或歌手，未启用同曲换源', 'business'));\n    return http(ctx, 'https://search.kuwo.cn/r.s?' + query({ all: title + ' ' + artist, ft: 'music', itemset: 'web_2013', client: 'kt', pn: 0, rn: 8, rformat: 'json', encoding: 'utf8' })).then(function (r) {\n      var data = searchJson(r.body);\n      var candidates = data && data.abslist || [];\n      var found = candidates.filter(function (item) { return sameSong(info, item); })[0];\n      if (!found) throw fail('没有找到歌名、歌手和版本一致的备用歌曲', 'business');\n      return Object.assign({}, info, { rid: String(found.MUSICRID).replace(/^MUSIC_/, ''), hash: '', songmid: '', id: '' });\n    });\n  }\n  function state(key) {\n    if (!health.has(key)) health.set(key, { failures: 0, until: 0 });\n    return health.get(key);\n  }\n  function note(key, error) {\n    var s = state(key);\n    if (!error) { s.failures = 0; s.until = 0; return; }\n    if (error.kind === 'cancel' || error.kind === 'business') return;\n    s.failures++;\n    if (error.kind === 'limited' || s.failures >= 2) s.until = Date.now() + CONFIG.cooldownMs;\n  }\n  function jobs(ctx, source, info, quality) {\n    var result = [], gdAdded = false;\n    function add(key, run) {\n      var disabled = Array.isArray(CONFIG.disabledProviders) && CONFIG.disabledProviders.some(function (id) { return key === id || key.indexOf(id + ':') === 0; });\n      if (disabled) return;\n      if (state(key).until <= Date.now()) result.push({ key: key, run: run });\n    }\n    if (source === 'tx' && quality === '128k') add('qq-dedicated', function () { return qqResolve(ctx, info); });\n    if (source !== 'mg' && source !== 'tx') add('wwwweb:' + source + ':' + quality, function () { return wwwweb(ctx, source, info, quality); });\n    // 快速候选排在旧的公共备用之前。这里只是候选队列，不会同时请求全部接口。\n    (Array.isArray(CONFIG.extraProviders) ? CONFIG.extraProviders : []).forEach(function (id) {\n      var provider = EXTRA[id];\n      if (provider && provider.source === source && provider.qualities.indexOf(quality) >= 0) {\n        add(id + ':' + quality, function () { return provider.run(ctx, info, quality); });\n        if (source === 'wy' && !gdAdded) {\n          add('gd:' + quality, function () { return gd(ctx, info, quality); });\n          gdAdded = true;\n        }\n      }\n    });\n    if (source === 'tx') add('wwwweb:' + source + ':' + quality, function () { return wwwweb(ctx, source, info, quality); });\n    if (source === 'kw') add('kuwo-direct:' + quality, function () { return kuwoDirect(ctx, info, quality); });\n    if (source === 'kg') {\n      add('kg-mobile:' + quality, function () { return kugouMobile(ctx, info); });\n      add('kg-webapi:' + quality, function () { return kugouWebApi(ctx, info); });\n    }\n    if (source === 'wy') {\n      if (!gdAdded) add('gd:' + quality, function () { return gd(ctx, info, quality); });\n      if (quality === '128k') add('netease-free', function () { return Promise.resolve('https://music.163.com/song/media/outer/url?id=' + encodeURIComponent(getId('wy', info)) + '.mp3'); });\n    }\n    if (source !== 'kw' && CONFIG.allowSameSongFallback) {\n      var match;\n      function matched() { if (!match) match = matchKuwo(ctx, info); return match; }\n      add('same-song:wwwweb:' + quality, function () { return matched().then(function (candidate) { return wwwweb(ctx, 'kw', candidate, quality); }); });\n      add('same-song:kuwo-direct:' + quality, function () { return matched().then(function (candidate) { return kuwoDirect(ctx, candidate, quality); }); });\n    }\n    return result;\n  }\n  function race(ctx, candidates, info) {\n    return new Promise(function (resolve, reject) {\n      var count = candidates.length, complete = false, errors = [], timers = [];\n      var next = 0, active = 0, hedged = false;\n      if (!count) return reject(fail('没有可用候选：接口已停用或冷却中', 'business'));\n      function finish(error, url) {\n        if (complete) return;\n        complete = true;\n        timers.forEach(clearTimeout);\n        ctx.stop();\n        if (error) reject(error); else resolve(url);\n      }\n      timers.push(setTimeout(function () { finish(fail('取链超过 ' + (CONFIG.totalTimeoutMs / 1000) + ' 秒，已停止等待')); }, Math.max(1, ctx.deadline - Date.now())));\n      function pump() {\n        if (complete) return;\n        var limit = hedged ? Math.max(1, Math.min(2, CONFIG.maxResolverJobs)) : 1;\n        while (active < limit && next < candidates.length) launch(candidates[next++]);\n      }\n      function launch(candidate) {\n          if (complete) return;\n          active++;\n          Promise.resolve().then(candidate.run).then(function (url) { return verify(ctx, url, info); }).then(function (url) {\n            if (complete) return;\n            note(candidate.key, null);\n            finish(null, url);\n          }, function (error) {\n            if (complete) return;\n            if (ctx.stopped) return finish(fail('取链超过 ' + (CONFIG.totalTimeoutMs / 1000) + ' 秒，已停止等待'));\n            active--;\n            note(candidate.key, error);\n            errors.push(candidate.key + ': ' + error.message);\n            if (--count === 0) finish(fail('当前歌曲未找到可播链接：' + errors.join('；'), 'business'));\n            else pump();\n          });\n      }\n      // 解析任务包括取链和 HEAD 校验。最多两条任务占位，避免大量 API 请求把已拿到的音频校验堵在队尾。\n      timers.push(setTimeout(function () { hedged = true; pump(); }, CONFIG.hedgeDelayMs));\n      pump();\n    });\n  }\n  function store(key, url) {\n    cache.delete(key);\n    cache.set(key, { url: url, at: Date.now() });\n    while (cache.size > CONFIG.maxCacheEntries) cache.delete(cache.keys().next().value);\n  }\n  function resolveMusic(source, info, quality) {\n    source = aliases[source] || source;\n    if (!names[source] || (CONFIG.focusQQWY && source !== 'tx' && source !== 'wy')) return Promise.reject(fail('本版重点支持 QQ 和网易云', 'business'));\n    if (['128k', '320k', 'flac'].indexOf(quality) < 0) return Promise.reject(fail('请使用标准、320k 或 FLAC 音质', 'business'));\n    var id = getId(source, info);\n    if (!id) return Promise.reject(fail('歌曲缺少平台 ID，请重新搜索', 'business'));\n    var key = [source, id, quality, info.name || '', info.singer || ''].join('|');\n    if (pending.has(key)) return pending.get(key);\n    var ctx = makeContext(), cached = cache.get(key);\n    var work, fresh = false;\n    if (cached && Date.now() - cached.at < CONFIG.cacheTtlMs) {\n      work = Date.now() - cached.at < CONFIG.cacheRecheckMs ? Promise.resolve(cached.url) : verify(ctx, cached.url, info).then(function (url) { fresh = true; return url; });\n      work = work.catch(function () { cache.delete(key); return race(ctx, jobs(ctx, source, info, quality), info).then(function (url) { fresh = true; return url; }); });\n    } else work = race(ctx, jobs(ctx, source, info, quality), info).then(function (url) { fresh = true; return url; });\n    work = work.then(function (url) { ctx.stop(); if (fresh) store(key, url); pending.delete(key); return url; }, function (error) { ctx.stop(); pending.delete(key); cache.delete(key); throw error; });\n    pending.set(key, work);\n    return work;\n  }\n  lx.on(lx.EVENT_NAMES.request, function (event) {\n    if (!event || event.action !== 'musicUrl') return Promise.reject(fail('仅支持歌曲播放取链', 'business'));\n    return resolveMusic(event.source, event.info && event.info.musicInfo || {}, event.info && event.info.type || '128k');\n  });\n  var sources = {};\n  (CONFIG.focusQQWY ? ['tx', 'wy'] : ['tx', 'wy', 'kw', 'kg']).forEach(function (source) {\n    sources[source] = { name: names[source], type: 'music', actions: ['musicUrl'], qualitys: source === 'tx' ? ['128k'] : ['128k', '320k', 'flac'] };\n  });\n  lx.send(lx.EVENT_NAMES.inited, { status: true, sources: sources });\n})();\n";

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
            console.warn("[轻量音源-网易云音乐] LX 音源初始化失败:", e && e.message);
        });
    }
    return __lxBootPromise;
}

module.exports = {
    platform: "轻量音源-网易云音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/lx2musicfree/%E8%BD%BB%E9%87%8F%E9%9F%B3%E6%BA%90/%E7%BD%91%E6%98%93%E4%BA%91%E9%9F%B3%E4%B9%90/index.js",
    description: "网易云音乐 · LX 音源「轻量音源（四平台多源并行）」移植(搜索=官方接口,取源=LX脚本)",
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
