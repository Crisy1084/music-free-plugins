/**
 * HelloWorld-网易云音乐 v0.0.1
 * 由 lx2musicfree 生成:2026-12-15
 * LX 音源:𝖧౿ᥣᥣ𝗈 Ԝ𝗈𝗋ᥣᑯ v260925 作者:hello world
 * 搜索:网易云音乐官方接口;取源:LX 脚本(HelloWorld)
 */
"use strict";

var LX_SCRIPT = "/*!\n * @name 𝖧౿ᥣᥣ𝗈 Ԝ𝗈𝗋ᥣᑯ\n * @author hello world\n * @version 260925\n * @description 每天都要开心哦,无论如何...\n * 1004342496←有bug就说(应该没有🤓)或者催更\n */\n\nconst ENABLE_CACHE = true;\nconst CACHE_TTL = 20 * 60 * 1000;\nconst TIMEOUT = 10000;\nconst RACE_APIS = false;\nconst CONFIG = {\n  kw: {\n    name: '酷我音乐',\n    apis: [\n      {\n        api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',\n        idField: ['hash', 'songmid', 'rid', 'id'],\n        method: 'POST',\n        headers: {\n          'Content-Type': 'application/json',\n          'User-Agent': 'Mozilla/5.0'\n        },\n        body: { source: 'kw', rid: '{id}', level: '{quality}' },\n        urlField: ['data.url'],\n        quality: {\n          atmos: 'atmos',\n          atmos_plus: 'atmos_plus',\n          master: 'master'\n        }\n      },\n{\n  api: 'http://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_1.1.4.5_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid={id}&br={quality}',\n  idField: ['rid', 'hash', 'songId', 'id', 'songmid'],\n  urlField: ['data.url'],\n  quality: {\n    '128k': '128kmp3',\n    '320k': '320kmp3',\n    flac: '2000kflac',\n    flac24bit: '4000kflac',\n    hires: '4000kflac',\n    atmos: '20201kmflac',\n    atmos_plus: '20501kmflac',\n    master: '20900kmflac'\n  },\n  headers: {\n    'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36'\n        }\n      }\n    ]\n  },\n  kg: {\n    name: '酷狗音乐',\n    apis: [\n      {\n        api: 'http://103.79.184.97/api/music/url?source=kg&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG',\n        idField: ['hash', 'songmid', 'id', 'rid'],\n        headers: {\n          'User-Agent': 'Mozilla/5.0',\n          'X-Card-Key': '6C1F-53W0-GRKI-EVFG'\n        },\n        urlField: ['url', 'data.url'],\n        quality: {\n          '128k': '128k',\n          '320k': '320k',\n          flac: 'flac'\n        }\n      },\n      {\n        api: 'https://yy.zddyr.top/lx/api/?source=kg&quality={quality}&mainHash={id}',\n        idField: ['hash', 'songmid', 'id', 'rid'],\n        urlField: ['url'],\n        quality: {\n          '128k': '128k',\n          '320k': '320k',\n          flac: 'flac',\n          hires: 'hires'\n        },\n        before: (() => {\n          let deviceId = '', token = '', tokenTs = 0;\n          const SCRIPT = 'YYMusicSource', VER = 'v1.0.0';\n          return (params) => {\n            if (!deviceId) deviceId = 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);\n            if (!token || Date.now() - tokenTs > 5 * 60 * 1000) {\n              const payload = { device_id: deviceId, ip: '0.0.0.0', timestamp: Math.floor(Date.now() / 1000), random: Math.random().toString(36).substring(2, 12) };\n              try {\n                if (globalThis.lx?.utils?.buffer?.from) {\n                  const buf = globalThis.lx.utils.buffer.from(JSON.stringify(payload), 'utf-8');\n                  token = globalThis.lx.utils.buffer.bufToString(buf, 'base64');\n                } else { token = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))); }\n              } catch (e) { token = ''; }\n              tokenTs = Date.now();\n            }\n            params.headers = params.headers || {};\n            params.headers['X-Token'] = token;\n            params.headers['X-Client'] = `${SCRIPT}/${VER} (Android)`;\n            return params;\n          };\n        })()\n      },\n      {\n        api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',\n        idField: ['hash', 'songmid', 'id', 'rid'],\n        method: 'POST',\n        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },\n        body: { source: 'kg', rid: '{id}', level: '{quality}' },\n        urlField: ['data.url'],\n        quality: {\n          '128k': 'standard',\n          '320k': 'exhigh',\n          flac: 'lossless',\n          hires: 'hires',\n          atmos: 'atmos',\n          master: 'clear'\n        }\n      }\n    ]\n  },\n  tx: {\n    name: 'QQ音乐',\n    apis: [\n      {\n        api: 'http://103.79.184.97/api/music/url?source=tx&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG',\n        idField: ['songmid', 'id', 'hash'],\n        headers: { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': '6C1F-53W0-GRKI-EVFG' },\n        urlField: ['url', 'data.url'],\n        quality: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit' }\n      },\n      {\n        api: 'https://yy.zddyr.top/lx/api/?source=tx&songmid={id}&quality={quality}',\n        idField: ['songmid', 'id', 'hash'],\n        urlField: ['url'],\n        quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' },\n        before: (() => {\n          let deviceId = '', token = '', tokenTs = 0;\n          const SCRIPT = 'YYMusicSource', VER = 'v1.0.0';\n          return (params) => {\n            if (!deviceId) deviceId = 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);\n            if (!token || Date.now() - tokenTs > 5 * 60 * 1000) {\n              const payload = { device_id: deviceId, ip: '0.0.0.0', timestamp: Math.floor(Date.now() / 1000), random: Math.random().toString(36).substring(2, 12) };\n              try {\n                if (globalThis.lx?.utils?.buffer?.from) {\n                  const buf = globalThis.lx.utils.buffer.from(JSON.stringify(payload), 'utf-8');\n                  token = globalThis.lx.utils.buffer.bufToString(buf, 'base64');\n                } else { token = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))); }\n              } catch (e) { token = ''; }\n              tokenTs = Date.now();\n            }\n            params.headers = params.headers || {};\n            params.headers['X-Token'] = token;\n            params.headers['X-Client'] = `${SCRIPT}/${VER} (Android)`;\n            return params;\n          };\n        })()\n      },\n{\n  api: 'https://tang.api.s01s.cn/music_open_api.php?mid={id}',\n  idField: ['songmid', 'id', 'hash'],\n  urlField: ['song_play_url_pq', 'song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard', 'song_play_url', 'song_play_url_fq'],\n  quality: {\n    '128k': 'song_play_url_standard',\n    '320k': 'song_play_url_hq',\n    flac: 'song_play_url_sq',\n    flac24bit: 'song_play_url_pq',\n    atmos: 'song_play_url_pq'\n  },\n  after: (data) => {\n    if (!data) throw new Error('tang 无响应');\n    const fields = ['song_play_url_pq', 'song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard', 'song_play_url', 'song_play_url_fq'];\n    for (const f of fields) {\n      if (typeof data[f] === 'string' && data[f].trim()) return data[f].trim();\n    }\n    throw new Error('tang 无链接');\n  }\n},\n      {\n        api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',\n        idField: ['songmid', 'id', 'hash'],\n        method: 'POST',\n        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },\n        body: { source: 'tx', rid: '{id}', level: '{quality}' },\n        urlField: ['data.url'],\n        quality: {\n          '128k': 'standard',\n          '320k': 'exhigh',\n          flac: 'lossless',\n          flac24bit: 'hires',\n          hires: 'hires',\n          atmos: '1999',\n          atmos_plus: '2999',\n          master: 'jymaster'\n          }\n        },\n      {\n        api: 'https://a.aa.cab/qq.music?msg={keyword}&n=1&type={quality}',\n        idField: ['songmid', 'id', 'hash'],\n        urlField: ['data.music', 'playUrl', 'url', 'data.url'],\n        quality: { '128k': '0', '320k': '1', flac: '4', master: '5' }\n      }\n    ]\n  },\nwy: {\n  name: '网易云音乐',\n  apis: [\n    {\n      api: 'https://c.wwwweb.top/music/url',\n      idField: ['hash', 'songmid'],\n      urlField: ['url'],\n      method: 'POST',\n      headers: {\n        'Content-Type': 'application/json',\n        'User-Agent': 'lx-music-desktop/2.10.1'\n      },\n      body: { source: 'wy', musicId: '{id}', quality: '{quality}' },\n      quality: {\n        '128k': '128k',\n        '320k': '320k',\n        flac: 'flac',\n        flac24bit: 'flac24bit',\n        hires: 'hires',\n        atmos: 'atmos',\n        master: 'master'\n      },\n      after: (data) => {\n        if (data.code === 200 && data.url) return data.url;\n        throw new Error(data.message || '无数据');\n        }\n      },\n    {\n  api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',\n  idField: ['songmid', 'id', 'hash'],\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },\n  body: { source: 'wy', rid: '{id}', level: '{quality}' },\n  urlField: ['data.url'],\n  quality: {\n    '128k': 'standard',\n    '320k': 'exhigh',\n    flac: 'lossless',\n    flac24bit: 'hires',\n    hires: 'hires',\n    atmos: 'jyeffect',\n    master: 'jymaster'\n        }\n      },\n    {\n      api: 'https://yy.zddyr.top/lx/api/?source=wy&songmid={id}&quality={quality}',\n      idField: ['hash', 'songmid', 'id'],\n      urlField: ['url', 'data.url'],\n      quality: {\n        '128k': '128k',\n        '320k': '320k',\n        flac: 'flac',\n        hires: 'hires'\n      },\n      before: (() => {\n        let deviceId = '', token = '', tokenTs = 0;\n        const SCRIPT = 'YYMusicSource', VER = 'v1.0.0';\n        return (params) => {\n          if (!deviceId) deviceId = 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);\n          if (!token || Date.now() - tokenTs > 5 * 60 * 1000) {\n            const payload = { device_id: deviceId, ip: '0.0.0.0', timestamp: Math.floor(Date.now() / 1000), random: Math.random().toString(36).substring(2, 12) };\n            try {\n              if (globalThis.lx?.utils?.buffer?.from) {\n                const buf = globalThis.lx.utils.buffer.from(JSON.stringify(payload), 'utf-8');\n                token = globalThis.lx.utils.buffer.bufToString(buf, 'base64');\n              } else { token = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))); }\n            } catch (e) { token = ''; }\n            tokenTs = Date.now();\n          }\n          params.headers = params.headers || {};\n          params.headers['X-Token'] = token;\n          params.headers['X-Client'] = `${SCRIPT}/${VER} (Android)`;\n          return params;\n        };\n      })()\n    },\n    {\n      api: 'https://mcp.nianxinxz.com/share/ceshi/wy.php?id={id}&level={quality}',\n      idField: ['hash', 'songmid', 'id'],\n      urlField: ['url'],\n      quality: {\n        '128k': 'standard',\n        '320k': 'exhigh',\n        flac: 'lossless',\n        flac24bit: 'hires',\n        hires: 'hires',\n        master: 'jymaster',\n        atmos: 'jyeffect'\n      },\n      after: (data) => {\n        if (data.code === 200 && data.url) return data.url;\n        throw new Error(data.message || 'mcp 无数据');\n      }\n    },\n   {\n  api: 'http://103.79.184.97/api/music/url?platform=wy&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG',\n  idField: ['songmid', 'songId', 'id', 'hash'],\n  urlField: ['url', 'data.url', 'data'],\n  quality: {\n    '128k': '128k',\n    '320k': '320k',\n    flac: 'flac',\n    flac24bit: 'flac24bit',\n    hires: 'hires'\n  },\n  headers: {\n    'User-Agent': 'lx-music-mobile/2.0.0',\n    'X-Card-Key': '6C1F-53W0-GRKI-EVFG'\n  }\n}\n  ]\n},\n  mg: {\n    name: '咪咕音乐',\n    apis: [\n      {\n        api: 'https://yy.zddyr.top/lx/api/?source=migu&songmid={id}&quality={quality}',\n        idField: ['songmid', 'id', 'hash'],\n        urlField: ['url', 'data.url'],\n        quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' },\n        before: (() => {\n          let deviceId = '', token = '', tokenTs = 0;\n          const SCRIPT = 'YYMusicSource', VER = 'v1.0.0';\n          return (params) => {\n            if (!deviceId) deviceId = 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);\n            if (!token || Date.now() - tokenTs > 5 * 60 * 1000) {\n              const payload = { device_id: deviceId, ip: '0.0.0.0', timestamp: Math.floor(Date.now() / 1000), random: Math.random().toString(36).substring(2, 12) };\n              try {\n                if (globalThis.lx?.utils?.buffer?.from) {\n                  const buf = globalThis.lx.utils.buffer.from(JSON.stringify(payload), 'utf-8');\n                  token = globalThis.lx.utils.buffer.bufToString(buf, 'base64');\n                } else { token = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))); }\n              } catch (e) { token = ''; }\n              tokenTs = Date.now();\n            }\n            params.headers = params.headers || {};\n            params.headers['X-Token'] = token;\n            params.headers['X-Client'] = `${SCRIPT}/${VER} (Android)`;\n            return params;\n          };\n        })()\n      },\n      {\n        api: 'https://oiapi.net/api/MiGu_Music?msg={keyword}&br={quality}&n=1',\n        idField: ['songmid', 'id', 'hash'],\n        urlField: ['data.url', 'url'],\n        quality: { '128k': 'LQ', '320k': 'HQ', flac: 'SQ', hires: 'SQ' }\n      }\n    ]\n  }\n}\nconst { EVENT_NAMES, request, on, send } = globalThis.lx;\nconst cache = Object.create(null);\nconst sourceKeys = Object.keys(CONFIG);\n\nconst getCache = k => ENABLE_CACHE && cache[k]?.expire > Date.now() ? cache[k].data : (delete cache[k], null);\nconst setCache = (k, d) => ENABLE_CACHE && (cache[k] = { data: d, expire: Date.now() + CACHE_TTL });\n\nconst httpRequest = (url, options = {}) => new Promise((resolve, reject) => {\n  const timer = setTimeout(() => reject(new Error('请求超时')), options.timeout || TIMEOUT);\n  request(url, {\n    method: options.method || 'GET',\n    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36', ...options.headers },\n    ...(options.body !== undefined ? { body: options.body } : {})\n  }, (err, resp) => {\n    clearTimeout(timer);\n    if (err) return reject(err instanceof Error ? err : new Error(String(err)));\n    if (!resp) return reject(new Error('空响应'));\n    resolve({ body: resp.body, statusCode: resp.statusCode || resp.status || 200, url: resp.url });\n  });\n});\n\nconst getField = (obj, path) => path.split('.').reduce((val, p) => val == null ? undefined\n  : Array.isArray(val) ? (/^\\d+$/.test(p) ? val[+p] : val.map(v => v?.[p]).find(v => v != null && v !== ''))\n  : val[p], obj);\n\nconst asUrl = v => typeof v === 'string' && /^(https?:)?\\/\\//.test(v.trim())\n  ? (v.trim().startsWith('//') ? 'https:' + v.trim() : v.trim())\n  : null;\n\nconst findUrl = (data, fields) => data == null ? null : asUrl(data) || fields.map(f => asUrl(getField(data, f))).find(Boolean) || null;\n\nconst getSongId = (info, fields) => fields.map(f => getField(info, f)).find(v => v !== undefined && v !== null && v !== '')?.toString() ?? '';\n\nconst qualitys = Object.create(null);\nconst sources = Object.create(null);\nconst idFieldsBySource = Object.create(null);\nsourceKeys.forEach(s => {\n  const apiList = CONFIG[s].apis || [];\n  const qs = [...new Set(apiList.flatMap(a => Object.keys(a.quality || {})))];\n  qualitys[s] = qs.reduce((acc, q) => (acc[q] = q, acc), {});\n  sources[s] = { name: CONFIG[s].name, type: 'music', actions: ['musicUrl'], qualitys: qs };\n  idFieldsBySource[s] = [...new Set(apiList.flatMap(a => a.idField || []))];\n});\nqualitys.local = {};\nsources.local = { name: '本地音乐', type: 'music', actions: ['musicUrl', 'lyric', 'pic'], qualitys: [] };\n\nconst FALLBACK = {\n  master: ['master', 'atmos_plus', 'atmos', 'hires', 'flac24bit', 'flac', '320k', '128k'],\n  atmos_plus: ['atmos_plus', 'atmos', 'hires', 'flac24bit', 'flac', '320k', '128k'],\n  atmos: ['atmos', 'hires', 'flac24bit', 'flac', '320k', '128k'],\n  hires: ['hires', 'flac24bit', 'flac', '320k', '128k'],\n  flac24bit: ['flac24bit', 'flac', '320k', '128k'],\n  flac: ['flac', '320k', '128k'],\n  '320k': ['320k', '128k'],\n  '128k': ['128k'],\n};\n\nconst substitute = (val, map) => typeof val === 'string'\n  ? val.replace(/\\{(id|quality|keyword)\\}/g, (_, k) => map[k] ?? '')\n  : Array.isArray(val) ? val.map(v => substitute(v, map))\n  : val && typeof val === 'object' ? Object.fromEntries(Object.entries(val).map(([k, v]) => [k, substitute(v, map)]))\n  : val;\n\nconst hasPlaceholder = (api, name) => [api.api, api.body, api.headers].some(v => v && JSON.stringify(v).includes(`{${name}}`));\n\nconst resolveRedirectUrl = (resp, baseUrl) => resp.url\n  ? asUrl(resp.url) || (() => { try { return new URL(resp.url, baseUrl).href; } catch { return null; } })()\n  : null;\n\nconst buildParams = (api, info, quality, keyword) => {\n  const needsId = hasPlaceholder(api, 'id');\n  const needsKeyword = hasPlaceholder(api, 'keyword');\n  const id = needsId ? getSongId(info, api.idField) : '';\n  if (needsId && !id) throw new Error('缺少id字段');\n  if (needsKeyword && !keyword) throw new Error('缺少歌曲名');\n\n  const map = { id, keyword, quality: api.quality ? api.quality[quality] : quality };\n  let params = {\n    url: substitute(api.api, map),\n    headers: api.headers ? substitute(api.headers, map) : undefined,\n    body: api.body ? substitute(api.body, map) : undefined\n  };\n  if (typeof api.before === 'function') params = api.before(params) || params;\n  if (!params.url || /\\{[^}]*\\}/.test(params.url)) throw new Error('URL模板未配置');\n  return params;\n};\n\nconst runRaw = async (api, params) => {\n  if (api.followRedirect === false) return params.url;\n  const tryMethod = async method => {\n    const r = await httpRequest(params.url, { method, headers: params.headers, timeout: api.timeout });\n    if (r.statusCode >= 400) { const err = new Error(`状态码${r.statusCode}`); err.statusCode = r.statusCode; throw err; }\n    return r;\n  };\n  const firstMethod = api.method || 'HEAD';\n  let resp;\n  try { resp = await tryMethod(firstMethod); }\n  catch (e) { if (firstMethod === 'GET' || e.statusCode !== 405) throw e; resp = await tryMethod('GET'); }\n  if ([301, 302, 303, 307, 308].includes(resp.statusCode)) {\n    const abs = resolveRedirectUrl(resp, params.url);\n    if (abs) return abs;\n  }\n  return params.url;\n};\n\nconst runStandard = async (api, params) => {\n  const resp = await httpRequest(params.url, {\n    method: api.method || 'GET',\n    headers: params.headers,\n    body: params.body,\n    timeout: api.timeout\n  });\n  if (api.followRedirect !== false && [301, 302, 303, 307, 308].includes(resp.statusCode)) {\n    const abs = resolveRedirectUrl(resp, params.url);\n    if (abs) return abs;\n  }\n  const direct = asUrl(resp.body);\n  if (direct) return direct;\n  const data = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body;\n  const parsed = typeof api.after === 'function' ? api.after(data) : data;\n  if (typeof parsed === 'string') { const u = asUrl(parsed); if (u) return u; }\n  const result = findUrl(parsed, api.urlField || ['url', 'data.url', 'playUrl']);\n  if (result) return result;\n  throw new Error('响应中未找到有效链接');\n};\n\nconst tryApi = async (s, info, quality) => {\n  const apiList = CONFIG[s].apis;\n  if (!apiList?.length) throw new Error('无API配置');\n  const keyword = encodeURIComponent(info.name || info.songname || '');\n\n  const run = async api => {\n    const tag = api.api.split('?')[0].split('/').pop() || 'api';\n    if (api.quality && !api.quality[quality]) throw new Error(`${tag}:不支持${quality}`);\n    try {\n      const params = buildParams(api, info, quality, keyword);\n      return await (api.raw ? runRaw(api, params) : runStandard(api, params));\n    } catch (e) {\n      throw new Error(`${tag}:${e.message}`);\n    }\n  };\n\n  if (RACE_APIS) {\n    try { return await Promise.any(apiList.map(run)); }\n    catch (agg) { throw new Error(`所有API均失败(${quality}) [${(agg.errors || [agg]).map(e => e.message || String(e)).join(' | ')}]`); }\n  }\n\n  const fails = [];\n  for (const api of apiList) {\n    try { return await run(api); } catch (e) { fails.push(e.message || String(e)); }\n  }\n  throw new Error(`所有API均失败(${quality}) [${fails.join(' | ')}]`);\n};\n\nconst inflight = Object.create(null);\n\nconst apis = sourceKeys.reduce((acc, s) => {\n  acc[s] = {\n    async musicUrl(info, quality) {\n      if (!info) throw new Error('缺少musicInfo');\n      const identity = getSongId(info, idFieldsBySource[s]) || [info.name, info.singer || info.artist].filter(Boolean).join('-');\n      const key = `${s}_${identity || `anon${Math.random().toString(36).slice(2)}`}_${quality}`;\n      const cached = getCache(key);\n      if (cached) return cached;\n      if (inflight[key]) return inflight[key];\n\n      const run = (async () => {\n        const fails = [];\n        for (const q of FALLBACK[quality] || [quality]) {\n          if (!qualitys[s].hasOwnProperty(q)) continue;\n          try {\n            const result = await tryApi(s, info, q);\n            if (result) { setCache(key, result); return result; }\n          } catch (e) { fails.push(e.message || String(e)); }\n        }\n        throw new Error(fails.length ? fails.join(' || ') : '所有音质均失败');\n      })();\n\n      inflight[key] = run;\n      try { return await run; } finally { delete inflight[key]; }\n    }\n  };\n  return acc;\n}, {});\n\non(EVENT_NAMES.request, ({ source, action, info } = {}) => {\n  if (!apis[source] || action !== 'musicUrl') return Promise.reject('不支持');\n  if (!qualitys[source]?.[info?.type]) return Promise.reject(`不支持的音质: ${info?.type}`);\n  return apis[source].musicUrl(info.musicInfo, info.type).catch(e => Promise.reject(e.message));\n});\n\nsend(EVENT_NAMES.inited, { openDevTools: false, sources });";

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
            console.warn("[HelloWorld-网易云音乐] LX 音源初始化失败:", e && e.message);
        });
    }
    return __lxBootPromise;
}

module.exports = {
    platform: "HelloWorld-网易云音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/lx2musicfree/HelloWorld/%E7%BD%91%E6%98%93%E4%BA%91%E9%9F%B3%E4%B9%90/index.js",
    description: "网易云音乐 · LX 音源「𝖧౿ᥣᥣ𝗈 Ԝ𝗈𝗋ᥣᑯ」移植(搜索=官方接口,取源=LX脚本)",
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
