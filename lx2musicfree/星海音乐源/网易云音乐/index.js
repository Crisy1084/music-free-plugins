/**
 * 星海音乐源-网易云音乐 v0.0.1
 * 由 lx2musicfree 生成:2026-12-15
 * LX 音源:星海音乐源 vv3.2.23 作者:万去了了 / 科学大魔王
 * 搜索:网易云音乐官方接口;取源:LX 脚本(星海音乐源)
 */
"use strict";

var LX_SCRIPT = "/*!\n * @name         星海音乐源\n * @description  GDAPI | 聚合 | ChKSz API | 全平台支持 24bit FLAC；QQ 音源部分时段不可用（会尽量维持）｜建议与反馈：https://yy.kxwa.top/survey.php?k=192ee708d4721bc9077f8f1738296c1b\n * @version      v3.2.23\n * @author       万去了了 / 科学大魔王\n * @homepage     https://zddyr.top/\n * @see          http://gc.kxwa.top/\n * @lastUpdate   2026-12-07\n * @update       旧域名已被注册局封禁（原因不详，暂未收到邮件通知），必须更新到本版才能继续使用；如仍失败请加 QQ 群 1137764231\n * @qqgroup      1137764231（星海音乐 & 科网技术交流群）\n * @license      仅供学习交流，请支持正版\n */\n\nconst { EVENT_NAMES, request, on, send, env } = globalThis.lx;\n\n// ==================== 用户配置区域 ====================\nconst KW_DECRYPT_PROXY = {\n    url: '',\n    allowEncryptedLossless: false,\n    urlParamName: 'url',\n    ekeyParamName: 'ekey',\n};\n\nconst CHKSZ_CONFIG = {\n    apikey: '',\n    enableNetease: true,\n    enableQQ: true,\n};\n\n// 卡密：预留（暂不启用）\nconst LICENSE_CONFIG = {\n    code: '',\n};\n// ====================================================\n\nconst URL_CONFIG = {\n    domains: {\n        primary: 'yy.kxwa.top',         // 主 API（旧域名被注册局封禁，统一走这个）\n        middle:  'yy.kxwa.top',         // 兼容字段：与主域名一致（不再使用旧域名）\n        backup:  'yy.kxwa.top',         // 备用：与主一致\n        gdStudio: 'music-api.gdstudio.xyz',\n        chkszNew: 'api.chksz.com'\n    },\n    paths: {\n        backend: '/lx/api/',\n        version: '/lx/versionh2.php',\n        update: '/lx/vers.php',\n        ip: '/ip.php',\n        gdApi: '/api.php',\n        chkszNetease: '/api/163_music',\n        chkszQQ: '/api/qq_music'\n    },\n    gdParams: 'use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light'\n};\n\nconst buildUrl = (domainKey, pathKey, extraQuery = '') => {\n    const domain = URL_CONFIG.domains[domainKey];\n    const path = URL_CONFIG.paths[pathKey];\n    if (!domain || !path) throw new Error(`URL配置错误: ${domainKey} / ${pathKey}`);\n    let url = `https://${domain}${path}`;\n    if (extraQuery) {\n        if (extraQuery.startsWith('&') && !path.includes('?')) {\n            url += '?' + extraQuery.substring(1);\n        } else {\n            url += extraQuery;\n        }\n    }\n    return url;\n};\n\n// 主域名在部分地区会被 DNS 污染/拦截：网络失败或 5xx 时自动切到备用域名重试一次。\n// 只作用于主 API 域名的请求，第三方接口（GD / ChkSz）不受影响。\n// 自有 API 域名：统一走 yy.kxwa.top（旧域名已被注册局封禁，回退列表自动去重）\n// 触发条件：网络错误 / 无响应 / 5xx；第三方接口（GD / ChkSz）不参与。\nconst API_HOSTS = Array.from(new Set([\n    URL_CONFIG.domains.primary,\n    URL_CONFIG.domains.middle,\n    URL_CONFIG.domains.backup,\n]));\n\n/** 按 URL 当前所在级别，生成「本级 + 后面所有兜底级别」的尝试序列 */\nconst fallbackChain = (url) => {\n    const idx = API_HOSTS.findIndex((h) => h && url.includes(h));\n    if (idx < 0) return [url];\n    const host = API_HOSTS[idx];\n    return API_HOSTS.slice(idx).map((h) => url.replace(host, h));\n};\n\nconst requestWithFallback = (url, options, callback) => {\n    const chain = [...new Set(fallbackChain(url))].filter(Boolean);\n    if (chain.length <= 1) return request(url, options, callback);\n    const tryAt = (i) => {\n        request(chain[i], options, (err, resp) => {\n            const failed = !!err || !resp ||\n                (typeof resp.statusCode === 'number' && resp.statusCode >= 500);\n            if (!failed || i + 1 >= chain.length) return callback(err, resp);\n            tryAt(i + 1);\n        });\n    };\n    tryAt(0);\n};\n\nconst SCRIPT_VERSION = 'v3.2.23';\nconst SCRIPT_NAME = 'XingHaiMusicSource';\nconst SOURCE_MAP = { tx: 'qq', mg: 'migu', kw: 'kw', kg: 'kg', qs: 'qs' };\nconst PLATFORM_NAMES = { wy: '网易云音乐', tx: 'QQ音乐', kw: '酷我音乐', kg: '酷狗音乐', mg: '咪咕音乐', qs: '汽水音乐' };\nconst MUSIC_QUALITIES = {\n    wy: ['128k','320k','flac','hires','atmos','master'],\n    tx: ['128k','192k','320k','flac','hires','atmos','atmos_plus','master'],\n    // 上游没有真母带：master / hires 与 flac 拿到的是同一个文件（16bit/44.1kHz），\n    // 有全景声资源的曲子还会给 4 声道有损 Ogg，兼容性反而更差。最高只留无损。\n    kw: ['128k','320k','flac'],\n    kg: ['128k','320k','flac','hires','atmos','master'],\n    mg: ['128k','320k','flac'],\n    qs: ['128k','320k','flac','spatial','hires']\n};\n\nconst CHKSZ_NETEASE_LEVEL_MAP = {\n    '128k': 'standard', '320k': 'exhigh', 'flac': 'lossless',\n    'hires': 'hires', 'atmos': 'jymaster', 'master': 'jymaster'\n};\n\nconst CHKSZ_QQ_SIZE_MAP = {\n    '128k': '128k', '192k': '320k', '320k': '320k',\n    'flac': 'flac', 'hires': 'hires',\n    'atmos': 'master', 'atmos_plus': 'master', 'master': 'master'\n};\n\nconst GD_BR_MAP = { '128k':'128', '320k':'320', 'flac':'740', 'hires':'999' };\nconst GD_SUPPORTED_QUALITIES = new Set(['128k','320k','flac','hires']);\n\nconst TOKEN_TTL = 4 * 60 * 1000;   // 服务端有效期 5 分钟，本地提前 1 分钟换新，避开边界过期\n\nlet userIp = null;\nlet userToken = '';\nlet tokenTimestamp = 0;\nlet clientHeader = '';\nlet deviceId = '';\nlet availablePlatforms = [];\nconst extraCache = new Map();\n\n// -------------------- 工具函数 --------------------\nfunction isBuffer(obj) {\n    return obj && typeof obj === 'object' &&\n        ((typeof Buffer !== 'undefined' && Buffer.isBuffer(obj)) ||\n        (typeof obj.constructor === 'function' && obj.constructor.name === 'Buffer'));\n}\n\nfunction safeParseBody(body) {\n    if (typeof body === 'string') {\n        const trimmed = body.trim();\n        if (/^[{[\"]/.test(trimmed)) { try { return JSON.parse(trimmed); } catch (e) {} }\n        return body;\n    }\n    if (typeof body === 'object' && body !== null) {\n        try { if (typeof body.toString === 'function' && body.toString() !== '[object Object]') body = body.toString('utf-8'); } catch (e) {}\n        if (typeof body === 'object' && !isBuffer(body)) return body;\n    }\n    try {\n        if (isBuffer(body)) {\n            if (globalThis.lx?.utils?.buffer?.bufToString) body = globalThis.lx.utils.buffer.bufToString(body, 'utf-8');\n            else if (typeof Buffer !== 'undefined') body = Buffer.from(body).toString('utf-8');\n            else body = String(body);\n        }\n    } catch (e) {}\n    if (typeof body === 'string') {\n        const trimmed = body.trim();\n        if (/^[{[\"]/.test(trimmed)) { try { return JSON.parse(trimmed); } catch (e) {} }\n    }\n    return body;\n}\n\nfunction safeBase64Encode(str) {\n    try {\n        if (globalThis.lx?.utils?.buffer?.from) {\n            const buf = globalThis.lx.utils.buffer.from(str, 'utf-8');\n            return globalThis.lx.utils.buffer.bufToString(buf, 'base64');\n        }\n        if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf-8').toString('base64');\n        return btoa(unescape(encodeURIComponent(str)));\n    } catch (e) {\n        return str;\n    }\n}\n\nfunction simpleGetQueryParam(url, key) {\n    if (typeof url !== 'string' || !url) return null;\n    const qIdx = url.indexOf('?');\n    if (qIdx < 0) return null;\n    let query = url.substring(qIdx + 1);\n    const hashIdx = query.indexOf('#');\n    if (hashIdx >= 0) query = query.substring(0, hashIdx);\n    const pairs = query.split('&');\n    for (const p of pairs) {\n        const eq = p.indexOf('=');\n        if (eq < 0) continue;\n        if (p.substring(0, eq) === key) {\n            try { return decodeURIComponent(p.substring(eq + 1)); } catch (e) { return p.substring(eq + 1); }\n        }\n    }\n    return null;\n}\n\nfunction generateDeviceId() {\n    return 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);\n}\n\nfunction buildClientHeader() {\n    let deviceType = 'unknown';\n    try {\n        const p = (env?.platform || '').toLowerCase();\n        if (p.includes('android')) deviceType = 'Android';\n        else if (p.includes('ios')) deviceType = 'iOS';\n        else if (p.includes('win')) deviceType = 'Windows';\n        else if (p.includes('mac')) deviceType = 'macOS';\n        else if (p.includes('linux')) deviceType = 'Linux';\n    } catch (e) {}\n    return `${SCRIPT_NAME}/${SCRIPT_VERSION} (${deviceType})`;\n}\n\n// 令牌只能由服务器签发（/lx/api/token.php）。\n// 以前是本地拼一段 base64 就当令牌，服务端从 2026-11 起不再承认这种自签令牌，\n// 必须拿服务器用私有密钥签出的 xh3. 令牌，否则一律 403。\nlet tokenPromise = null;\n\nfunction fetchServerToken() {\n    if (!deviceId) deviceId = generateDeviceId();\n    const url = `${buildUrl('primary', 'backend')}token.php?device_id=${encodeURIComponent(deviceId)}`;\n    return new Promise((resolve) => {\n        requestWithFallback(url, {\n            method: 'GET',\n            timeout: 6000,\n            headers: { 'User-Agent': 'lx-music', 'X-Client': clientHeader || 'LX-Music-Mobile' }\n        }, (err, resp) => {\n            if (err) return resolve('');\n            try {\n                const b = safeParseBody(resp.body);\n                const tk = b && b.data && b.data.token;\n                resolve(typeof tk === 'string' ? tk : '');\n            } catch (e) { resolve(''); }\n        });\n    });\n}\n\nasync function ensureTokenFresh(force = false) {\n    if (!force && userToken && (Date.now() - tokenTimestamp) <= TOKEN_TTL) return;\n    if (!tokenPromise) tokenPromise = fetchServerToken();\n    let tk = '';\n    try { tk = await tokenPromise; } catch (e) { tk = ''; }\n    tokenPromise = null;\n    if (tk) {\n        userToken = tk;\n        tokenTimestamp = Date.now();\n    }\n}\n\n// 服务端判定令牌不可用（过期 / 换网导致 IP 不符 / 非服务器签发）时刷新一次重试\nfunction needRefreshToken(resp) {\n    const a = resp && resp.body && resp.body.auth;\n    if (!a) return false;\n    if (a.tk_mismatch === true) return true;\n    if (a.device_id === 'untrusted-token' || a.tk_error) return true;\n    return false;\n}\n\n// 所有请求都必须带服务器签发的令牌。\n// 拿不到令牌就不发请求 —— 没有令牌的请求服务端一律按未授权处理，\n// 与其发出去被拒，不如把原因直接抛给上层。\nconst httpFetch = async (url, options = {}, retried = false) => {\n    await ensureTokenFresh();\n    if (!userToken) throw new Error('获取服务器令牌失败，请检查网络后重试');\n    const headers = { ...(options.headers || {}) };\n    headers['X-Token'] = userToken;\n    if (clientHeader) headers['X-Client'] = clientHeader;\n    const code = (LICENSE_CONFIG.code || '').trim();\n    if (code) headers['X-License'] = code;\n    if (!headers['User-Agent']) headers['User-Agent'] = 'lx-music';\n    const out = await new Promise((resolve, reject) => {\n        requestWithFallback(url, { ...options, headers }, (err, resp) => {\n            if (err) return reject(err);\n            resolve({ body: safeParseBody(resp.body), statusCode: resp.statusCode, headers: resp.headers || {} });\n        });\n    });\n    if (!retried && needRefreshToken(out)) {\n        userToken = '';\n        tokenTimestamp = 0;\n        tokenPromise = null;\n        await ensureTokenFresh(true);\n        return httpFetch(url, options, true);\n    }\n    return out;\n};\n\nfunction mapQuality(target, avail) {\n    const pm = {\n        '臻品母带': 'jymaster', '臻品音质2.0': 'sky', '臻品音质AI': 'jyeffect',\n        '臻品音质': 'jyeffect', 'Hires 无损24-Bit': 'hires', 'Hi-Res': 'hires',\n        'FLAC': 'flac', '320k': '320k', '192k': '192k', '128k': '128k',\n        '空间音频': 'spatial', 'Spatial': 'spatial'\n    };\n    if (avail.includes(target)) return target;\n    const m = pm[target]; if (m && avail.includes(m)) return m;\n    const order = ['jymaster', 'sky', 'jyeffect', 'hires', 'flac24bit', 'spatial', 'master', 'flac', '320k', '192k', '128k'];\n    for (const q of order) if (avail.includes(q)) return q;\n    return avail[0] || '128k';\n}\n\n// -------------------- 酷我加密链接处理 --------------------\nfunction processKwEncryptedUrl(data, source) {\n    if (source !== 'kw' || !KW_DECRYPT_PROXY.allowEncryptedLossless) {\n        return data?.url || '';\n    }\n    let ekey = null;\n    if (data?.ekey) {\n        ekey = typeof data.ekey === 'string' ? data.ekey.trim() : String(data.ekey).trim();\n    }\n    if (!ekey && data?.url && typeof data.url === 'string') {\n        ekey = simpleGetQueryParam(data.url, 'ekey');\n    }\n    if (!ekey || !KW_DECRYPT_PROXY.url) {\n        return data?.url || '';\n    }\n    const rawUrl = typeof data.url === 'string' ? data.url : String(data.url);\n    try {\n        return `${KW_DECRYPT_PROXY.url}?${KW_DECRYPT_PROXY.urlParamName}=${encodeURIComponent(rawUrl)}&${KW_DECRYPT_PROXY.ekeyParamName}=${encodeURIComponent(ekey)}`;\n    } catch (e) {\n        return rawUrl;\n    }\n}\n\n// -------------------- 网络接口 --------------------\nasync function fetchIp() {\n    try {\n        const r = await httpFetch(buildUrl('primary', 'ip'), { timeout: 3000 });\n        if (r.body?.ip) {\n            userIp = r.body.ip;\n        }\n    } catch (e) {}\n}\n\nasync function getWyChkszUrl(id, quality) {\n    const level = CHKSZ_NETEASE_LEVEL_MAP[quality];\n    if (!level) throw new Error('chksz不支持该品质');\n    const url = `https://${URL_CONFIG.domains.chkszNew}${URL_CONFIG.paths.chkszNetease}?id=${id}&level=${level}&apikey=${encodeURIComponent(CHKSZ_CONFIG.apikey)}`;\n    const resp = await httpFetch(url, { headers: { 'User-Agent': 'LX-Music-Mobile' }, timeout: 8000 });\n    if (resp.statusCode !== 200 || resp.body.code !== 200 || !resp.body.data?.url) {\n        throw new Error(`chksz网易失败(${resp.statusCode}): ${resp.body?.msg || '未返回url'}`);\n    }\n    return { url: resp.body.data.url, lyric: null, cover: resp.body.data.picUrl || null };\n}\n\nasync function getTxChkszUrl(musicInfo, quality) {\n    const size = CHKSZ_QQ_SIZE_MAP[quality];\n    if (!size) throw new Error('chksz不支持该品质');\n    const mid = musicInfo.songmid || musicInfo.id;\n    if (!mid) throw new Error('缺少QQ mid');\n    const url = `https://${URL_CONFIG.domains.chkszNew}${URL_CONFIG.paths.chkszQQ}?mid=${mid}&size=${size}&type=json&apikey=${encodeURIComponent(CHKSZ_CONFIG.apikey)}`;\n    const resp = await httpFetch(url, { headers: { 'User-Agent': 'LX-Music-Mobile' }, timeout: 8000 });\n    if (resp.statusCode !== 200 || resp.body.code !== 200 || !resp.body.url) {\n        throw new Error(`chksz QQ失败(${resp.statusCode}): ${resp.body?.msg || '未返回url'}`);\n    }\n    return { url: resp.body.url, lyric: resp.body.lrc || null, cover: resp.body.cover || null };\n}\n\nasync function getWyGDUrl(id, q) {\n    const br = GD_BR_MAP[q] || '320';\n    const url = buildUrl('gdStudio', 'gdApi', `&${URL_CONFIG.gdParams}&types=url&source=netease&id=${id}&br=${br}`);\n    let resp = await httpFetch(url, { headers: { 'User-Agent': 'LX-Music-Mobile' }, timeout: 8000 });\n    if (q === 'hires' && (resp.statusCode !== 200 || !resp.body.url)) {\n        const fallbackUrl = buildUrl('gdStudio', 'gdApi', `&${URL_CONFIG.gdParams}&types=url&source=netease&id=${id}&br=740`);\n        resp = await httpFetch(fallbackUrl, { headers: { 'User-Agent': 'LX-Music-Mobile' }, timeout: 8000 });\n    }\n    if (resp.statusCode !== 200 || !resp.body.url) {\n        throw new Error(`GD接口状态${resp.statusCode}，未返回音频`);\n    }\n    return { url: resp.body.url, lyric: null, cover: null };\n}\n\n// 自建后端接口（通用）\nasync function getUrlFromBackend(source, musicInfo, quality) {\n    const backendSource = SOURCE_MAP[source] || source;\n    const baseUrl = buildUrl('primary', 'backend');\n    const params = {};\n    if (backendSource === 'kg') {\n        const types = musicInfo._types || {};\n        params.source = 'kg';\n        params.quality = quality || '';\n        params.songmid = musicInfo.songmid || musicInfo.id || '';\n        params.albumId = musicInfo.albumId || '';\n        params.mainHash = musicInfo.hash || '';\n        if (types[quality]?.hash) params.hash = types[quality].hash;\n    } else {\n        params.source = backendSource;\n        params.name = musicInfo.name || '';\n        params.singer = musicInfo.singer || '';\n        params.songmid = musicInfo.songmid || musicInfo.id || '';\n        params.interval = musicInfo.interval || '';\n        params.albumName = musicInfo.albumName || musicInfo.album || '';\n        params.quality = quality || '';\n    }\n    const query = Object.keys(params).map(k => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`).join('&');\n    const url = `${baseUrl}?${query}`;\n    const resp = await httpFetch(url, { method: 'GET', timeout: 8000 });\n\n    if (resp.statusCode !== 200) throw new Error(`后端接口状态${resp.statusCode}`);\n\n    const data = resp.body;\n    if (data.code !== 200) throw new Error(data.msg || '后端无可用链接');\n\n    // 汽水音乐专用分支 —— 抖音加密流\n    if (backendSource === 'qs') {\n        const d = data.data || {};\n        let streamUrl = d.url || '';\n\n        if (streamUrl && d.key && !/[?&]key=/.test(streamUrl)) {\n            streamUrl += (streamUrl.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(d.key);\n        }\n\n        if (!streamUrl) streamUrl = d.source_url || '';\n        if (!streamUrl) throw new Error('汽水后端未返回流媒体链接');\n\n        return {\n            url: streamUrl,\n            lyric: d.lyric || d.lrc || null,\n            cover: d.cover || d.picture || d.album_pic || null,\n        };\n    }\n\n    if (!data.url) throw new Error(data.msg || '后端无可用链接');\n    const finalUrl = processKwEncryptedUrl(data, backendSource);\n    return { url: finalUrl, lyric: data.lrc || null, cover: data.picture || null };\n}\n\n// -------------------- 核心：获取音乐URL --------------------\nasync function fetchMusicUrl(source, musicInfo, quality) {\n    const id = musicInfo.hash ?? musicInfo.songmid ?? musicInfo.id;\n    if (!id) throw new Error('缺少 songId');\n    let actualQuality = mapQuality(quality, MUSIC_QUALITIES[source] || ['128k','320k','flac']);\n\n    if (source === 'kw' && !KW_DECRYPT_PROXY.allowEncryptedLossless) {\n        actualQuality = mapQuality(quality, ['128k','320k','flac']);\n    }\n\n    let result = { url: '', lyric: null, cover: null };\n    let lastError = '';\n    const chkszEnabled = !!(CHKSZ_CONFIG.apikey && CHKSZ_CONFIG.apikey.trim());\n\n    // --- 酷我音乐 ---\n    if (source === 'kw') {\n        // 统一走本站取链：音质兜底、短链签名、加密解密都在服务端完成，\n        // 插件里不再直连酷我，避免本地链路失效时整首放不出来。\n        try {\n            result = await getUrlFromBackend('kw', musicInfo, actualQuality);\n        } catch (e) {\n            lastError = `酷我取链失败: ${e.message}`;\n        }\n    }\n    // --- 网易云音乐 ---\n    else if (source === 'wy') {\n        if (chkszEnabled && CHKSZ_CONFIG.enableNetease) {\n            try {\n                result = await getWyChkszUrl(id, actualQuality);\n            } catch (e) {\n                lastError = `chksz网易失败: ${e.message}`;\n            }\n        }\n\n        if (!result.url) {\n            try {\n                result = await getUrlFromBackend('wy', musicInfo, actualQuality);\n            } catch (e) {\n                lastError = `后端聚合失败: ${e.message}`;\n            }\n        }\n\n        if (!result.url && GD_SUPPORTED_QUALITIES.has(actualQuality)) {\n            try {\n                result = await getWyGDUrl(id, actualQuality);\n            } catch (e) {\n                lastError = `GD接口失败: ${e.message}`;\n            }\n        }\n    }\n    // --- QQ 音乐 ---\n    else if (source === 'tx') {\n        if (chkszEnabled && CHKSZ_CONFIG.enableQQ) {\n            try {\n                result = await getTxChkszUrl(musicInfo, actualQuality);\n            } catch (e) { lastError = `chksz QQ失败: ${e.message}`; }\n        }\n\n        if (!result.url) {\n            try {\n                result = await getUrlFromBackend(source, musicInfo, actualQuality);\n            } catch (e) { lastError = `后端失败: ${e.message}`; }\n        }\n\n        if (!result.url) {\n            lastError = 'QQ 音乐音源部分时段不可用（上游接口收紧），会尽量维持；'\n                + '建议优先使用网易云 / 酷狗 / 酷我 / 咪咕'\n                + (lastError ? `｜${lastError}` : '');\n        }\n    }\n    // --- 汽水音乐 ---\n    else if (source === 'qs') {\n        try {\n            result = await getUrlFromBackend('qs', musicInfo, actualQuality);\n        } catch (e) {\n            lastError = `汽水后端失败: ${e.message}`;\n        }\n    }\n    // --- 其他平台 ---\n    else {\n        try {\n            result = await getUrlFromBackend(source, musicInfo, actualQuality);\n        } catch (e) { lastError = `后端失败: ${e.message}`; }\n    }\n\n    extraCache.set(id, { lyric: result.lyric, cover: result.cover });\n\n    const trimmedUrl = typeof result.url === 'string' ? result.url.trim() : '';\n    if (typeof result.url !== 'string' || trimmedUrl.length < 1 || !trimmedUrl.match(/^https?:\\/\\//i)) {\n        throw new Error(lastError || '获取播放链接失败');\n    }\n\n    return trimmedUrl;\n}\n\n// -------------------- 更新检查 --------------------\nasync function checkUpdate() {\n    // 连不上更新服务时给用户一个明确提示，避免静默失败让人误以为已是最新。\n    const manualUpdateUrl = 'https://' + URL_CONFIG.domains.primary + URL_CONFIG.paths.update;\n    const alertManual = () => {\n        try {\n            send(EVENT_NAMES.updateAlert, {\n                log: '无法连接到服务器，请手动查看更新',\n                updateUrl: manualUpdateUrl\n            });\n        } catch (_) {}\n    };\n    try {\n        const resp = await httpFetch(\n            buildUrl('primary', 'version') + '?ver=' + encodeURIComponent(SCRIPT_VERSION),\n            { timeout: 5000 }\n        );\n        if (resp.statusCode === 200 && resp.body && resp.body.update_url) {\n            send(EVENT_NAMES.updateAlert, {\n                log: resp.body.changelog || resp.body.message || `发现新版本 ${resp.body.version || ''}`,\n                updateUrl: resp.body.update_url\n            });\n        } else if (resp.statusCode !== 200) {\n            // 服务返回异常状态（5xx 等），同样视为更新服务不可用\n            alertManual();\n        }\n    } catch (e) {\n        // 网络层连不上（DNS / 超时 / 拿不到令牌）时提示手动查看更新\n        alertManual();\n    }\n}\n\n// -------------------- 启动连通性自检 --------------------\n// 启动时并行探测配置里的所有域名，把状态/耗时直接打到日志，方便排查 DNS 与网络问题。\n// 用裸 request（不带令牌），只测连通性；成功失败都不影响插件初始化。\nasync function probeDomains() {\n    const entries = Object.keys(URL_CONFIG.domains).map((key) => [key, URL_CONFIG.domains[key]]);\n    const tasks = entries.map(([key, host]) => new Promise((resolve) => {\n        const url = `https://${host}/`;\n        const t0 = Date.now();\n        let done = false;\n        let timer = null;\n        const finish = (line) => {\n            if (done) return;\n            done = true;\n            if (timer) { try { clearTimeout(timer); } catch (e) {} }\n            try { console.log(line); } catch (e) {}\n            resolve(line);\n        };\n        try { timer = setTimeout(() => finish(`[星海连通性] ${key}(${host}): 超时(>3.5s)`), 3500); } catch (e) {}\n        request(url, { method: 'GET', timeout: 3000, headers: { 'User-Agent': 'lx-music' } }, (err, resp) => {\n            const ms = Date.now() - t0;\n            if (err) return finish(`[星海连通性] ${key}(${host}): 失败 - ${err.message || err} (${ms}ms)`);\n            finish(`[星海连通性] ${key}(${host}): HTTP ${resp && resp.statusCode} (${ms}ms)`);\n        });\n    }));\n    try { await Promise.all(tasks); } catch (e) {}\n}\n\n// -------------------- 事件处理 --------------------\non(EVENT_NAMES.request, async ({ action, source, info }) => {\n    if (!source || !MUSIC_QUALITIES[source]) throw new Error(`不支持的音乐源: ${source}`);\n\n    if (action === 'musicUrl') {\n        if (!info?.musicInfo || !info.type) throw new Error('参数不完整');\n        return fetchMusicUrl(source, info.musicInfo, info.type);\n    }\n\n    const id = info?.musicInfo?.hash ?? info?.musicInfo?.songmid ?? info?.musicInfo?.id;\n    const cached = extraCache.get(id);\n    if (action === 'lyric') return cached?.lyric ? { lyric: cached.lyric, tlyric: '' } : null;\n    if (action === 'pic') return cached?.cover || null;\n    throw new Error(`不支持的操作: ${action}`);\n});\n\n// -------------------- 启动 --------------------\n(async () => {\n    deviceId = generateDeviceId();\n    clientHeader = buildClientHeader();\n    ensureTokenFresh();\n    availablePlatforms = ['wy', 'tx', 'kg', 'kw', 'mg', 'qs'];\n    const sources = {};\n    availablePlatforms.forEach(p => { sources[p] = { name: PLATFORM_NAMES[p], type: 'music', actions: ['musicUrl', 'lyric', 'pic'], qualitys: MUSIC_QUALITIES[p] }; });\n    send(EVENT_NAMES.inited, { openDevMode: false, status: true, sources });\n    probeDomains();\n    fetchIp();\n    checkUpdate();\n})();";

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
            console.warn("[星海音乐源-网易云音乐] LX 音源初始化失败:", e && e.message);
        });
    }
    return __lxBootPromise;
}

module.exports = {
    platform: "星海音乐源-网易云音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/lx2musicfree/%E6%98%9F%E6%B5%B7%E9%9F%B3%E4%B9%90%E6%BA%90/%E7%BD%91%E6%98%93%E4%BA%91%E9%9F%B3%E4%B9%90/index.js",
    description: "网易云音乐 · LX 音源「星海音乐源」移植(搜索=官方接口,取源=LX脚本)",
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
