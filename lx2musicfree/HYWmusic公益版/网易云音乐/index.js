/**
 * HYWmusic公益版-网易云音乐 v0.0.1
 * 由 lx2musicfree 生成:2026-12-15
 * LX 音源:HYWmusic_公益版 vv1.3.2 作者:Ryn
 * 搜索:网易云音乐官方接口;取源:LX 脚本(HYWmusic公益版)
 */
"use strict";

var LX_SCRIPT = "/**\n * @name HYWmusic_公益版\n * @version v1.3.2\n * @author Ryn\n * @description qq群：1094095648；965503129\n * 版本类型: 公益版脚本（免费使用）\n * @homepage https://github.com/Macrohard0001/HYWmusic_source\n * @license MIT\n * @updateUrl https://23.254.145.153/api/releases?script=HYWmusic_%E5%85%AC%E7%9B%8A%E7%89%88&scriptType=gongyi&releaseType=lx&version=v1.3.2\n *\n * 支持平台: kw、tx、kg、wy、mg、xm、ytb、bili、qs\n * 支持音质: 128k、320k、flac、flac24bit\n * 生成时间: 2026-12-10T12:16:51.769Z\n *\n * 协议参考：ikun-music-source.js + lxmusic.toside.cn/desktop/custom-source\n *   - MUSIC_QUALITY 每平台独立音质（收敛到规范标准集，高音质可直接请求由服务端解析）\n *   - actions 固定 ['musicUrl']（官方桌面/移动规范：非 local 源仅支持 musicUrl）\n *   - on handler 纯 Promise 风格：({action, source, info}) => Promise\n *   - inited 发送 status:true + sources\n *   - API_BASE 必须注入，禁止回退 localhost\n */\n\n'use strict'\n\nconst DEV_ENABLE = false\nconst UPDATE_ENABLE = true\n\nconst { EVENT_NAMES, request, on, send, env, version: LX_VERSION } = globalThis.lx\n\n// ====== 每平台独立音质（参考 ikun） ======\nconst MUSIC_QUALITY = JSON.parse('{\"kw\":[\"128k\",\"320k\",\"flac\",\"flac24bit\"],\"tx\":[\"128k\",\"320k\",\"flac\",\"flac24bit\"],\"kg\":[\"128k\",\"320k\",\"flac\",\"flac24bit\"],\"wy\":[\"128k\",\"320k\",\"flac\",\"flac24bit\"],\"mg\":[\"128k\",\"320k\",\"flac\",\"flac24bit\"],\"xm\":[\"128k\",\"320k\"],\"ytb\":[\"128k\",\"320k\"],\"bili\":[\"128k\",\"320k\"],\"qs\":[\"128k\",\"320k\",\"flac\"]}')\nconst MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)\n\n// ====== 运行参数 ======\nconst API_BASE = 'https://23.254.145.153'\n// v1.8.0: 调度服务器白名单 —— API_SERVERS[0]=主调度(API_BASE)，其余为备用；主调度网络级失败自动切换\nconst API_SERVERS = JSON.parse('[\"https://23.254.145.153\",\"http://23.254.145.153\"]')\nconst CARD_KEY = '6C1F-53W0-GRKI-EVFG'\n\n// ====== 日志 ======\nconst log = {\n  info: (...args) => { try { console.log('[HYWmusic]', ...args) } catch(e) {} },\n  error: (...args) => { try { console.error('[HYWmusic ERROR]', ...args) } catch(e) {} },\n  warn: (...args) => { try { console.warn('[HYWmusic WARN]', ...args) } catch(e) {} },\n}\n\n// ====== API_BASE 检查：禁止回退 localhost ======\nif (!API_BASE || !/^https?:\\/\\//.test(API_BASE)) {\n  log.error('API_BASE 未配置或格式非法: \"' + API_BASE + '\"，所有请求都将失败')\n  log.error('请联系发行版管理员在创建发行版时设置 metadata.apiUrl')\n}\n\n// ====== HTTP 请求（严格对齐 ikun：仅 callback 风格 request） ======\nconst httpFetchOnce = (url, options = { method: 'GET' }) => {\n  return new Promise((resolve, reject) => {\n    if (!API_BASE || !/^https?:\\/\\//.test(API_BASE)) {\n      return reject(new Error('API_BASE 未配置或格式非法'))\n    }\n    const headers = {\n      ...(options.headers || {}),\n      'User-Agent': env ? `lx-music-${env}/${LX_VERSION}` : `lx-music-request/${LX_VERSION || '1.0.0'}`,\n    }\n    // Node http 拒绝非 Latin1 header 值：中文卡密直传会 ERR_INVALID_CHAR（请求未发出即失败）。\n    // v1.8.13: 非 ASCII 卡密以「utf8: 前缀 + encodeURIComponent」编码进头（服务端 decodeCardKeyHeader\n    // 解码），纯 ASCII 卡密原样附带；query 始终携带原始卡密（URL 解码天然支持任意字符）。\n    if (CARD_KEY) headers['X-Card-Key'] = /^[\\x20-\\x7E]*$/.test(CARD_KEY) ? CARD_KEY : 'utf8:' + encodeURIComponent(CARD_KEY)\n    const reqOptions = { ...options, headers }\n    if (!reqOptions.method) reqOptions.method = 'GET'\n    // 兼容 LX 沙箱 request 的两种 callback 签名：\n    //   2 参数: (err, resp)       — resp.body 包含响应体\n    //   3 参数: (err, resp, body) — body 是独立解析的响应体（needle 风格）\n    // 部分版本 resp.body 为 undefined，body 在第三个参数；两者都取以兜底\n    request(url, reqOptions, (err, resp, body) => {\n      if (err) return reject(err)\n      const respBody = (resp && resp.body !== undefined && resp.body !== null)\n        ? resp.body\n        : body\n      resolve({\n        statusCode: resp ? resp.statusCode : undefined,\n        headers: resp ? resp.headers : undefined,\n        body: respBody,\n      })\n    })\n  })\n}\n\n// ====== v1.8.0: 调度服务器故障切换 —— 仅网络级失败（请求未达/连接错误）切备用，业务错误不重试 ======\nlet _srvIdx = 0\nconst srvUrl = (u) => {\n  const cur = API_SERVERS[_srvIdx % API_SERVERS.length]\n  if (_srvIdx === 0 || !API_BASE || u.indexOf(API_BASE) !== 0) return u\n  return cur + u.slice(API_BASE.length)\n}\nconst httpFetch = (url, options) => {\n  if (!Array.isArray(API_SERVERS) || API_SERVERS.length <= 1) return httpFetchOnce(srvUrl(url), options)\n  return new Promise((resolve, reject) => {\n    let tried = 0\n    const attempt = () => {\n      httpFetchOnce(srvUrl(url), options).then((resp) => {\n        // v1.8.52: 业务级故障转移 —— 上游 5xx（节点本地资源缺失，如热票池无该歌曲）\n        // 时切换备用调度重试；4xx（鉴权/参数）不切，属客户端侧问题\n        const st = resp && resp.statusCode\n        if (st >= 500 && tried < API_SERVERS.length - 1) {\n          tried++\n          _srvIdx = (_srvIdx + 1) % API_SERVERS.length\n          log.warn('调度服务器返回 ' + st + '，切换到备用: ' + API_SERVERS[_srvIdx])\n          attempt()\n          return\n        }\n        resolve(resp)\n      }).catch((e) => {\n        tried++\n        if (tried >= API_SERVERS.length) { reject(e); return }\n        _srvIdx = (_srvIdx + 1) % API_SERVERS.length\n        log.warn('调度服务器网络失败，切换到备用: ' + API_SERVERS[_srvIdx])\n        attempt()\n      })\n    }\n    attempt()\n  })\n}\n\n// ====== 超时保护（保留但默认不使用，脚本内部调用） ======\n// const withTimeout = (promise, ms) => Promise.race([\n//   promise,\n//   new Promise((_, reject) => setTimeout(() => reject(new Error('请求超时(' + ms + 'ms)')), ms))\n// ])\n\n// ====== v1.7.38 内置直连接口（脚本内直连取链，成功后向服务端回报统计） ======\n// 与服务端内置接口同构：{name, platform, url(含{id}/{quality}占位), mode, field, weight, enabled}\n// 权重加权随机排序；全部直连失败自动回退服务端聚合链路（原流程语义不变）\nconst EMBED_APIS = JSON.parse('[]')\nconst SCRIPT_TAG = 'HYWmusic_公益版@v1.3.2'\n\nconst pickEmbedApis = (source) => {\n  if (!Array.isArray(EMBED_APIS) || EMBED_APIS.length === 0) return []\n  const pool = EMBED_APIS.filter((a) => a && a.enabled !== false && a.platform === source\n    && typeof a.url === 'string' && a.url.indexOf('http') === 0)\n  const wOf = (a) => { const n = Math.round(Number(a.weight)); return Number.isFinite(n) ? Math.min(999, Math.max(0, n)) : 100 }\n  const pos = pool.filter((a) => wOf(a) > 0).map((a) => ({ a, w: wOf(a) }))\n  const zero = pool.filter((a) => wOf(a) <= 0)\n  const out = []\n  while (pos.length > 0) {\n    const total = pos.reduce((s, x) => s + x.w, 0)\n    let r = Math.random() * total\n    let idx = pos.length - 1\n    for (let i = 0; i < pos.length; i++) { r -= pos[i].w; if (r <= 0) { idx = i; break } }\n    out.push(pos[idx].a)\n    pos.splice(idx, 1)\n  }\n  return out.concat(zero)\n}\n\nconst getEmbedField = (obj, path) => {\n  try {\n    return String(path || 'data.url').split('.').reduce((o, k) => (o == null ? o : o[k]), obj)\n  } catch (e) { return null }\n}\n\nconst tryEmbedApi = async (api, songId, quality, songName, singer) => {\n  // v1.7.45: 代码级接口 —— 管理员自定义 buildRequest/parseResponse 注入脚本客户端直连执行\n  if (api.mode === 'code' && api.code) {\n    let fnsC = null\n    try {\n      fnsC = new Function(api.code + '\\n;return { buildRequest: (typeof buildRequest === \"function\") ? buildRequest : null, parseResponse: (typeof parseResponse === \"function\") ? parseResponse : null }')()\n    } catch (e) { throw new Error('代码级接口加载失败: ' + ((e && e.message) || e)) }\n    if (!fnsC || !fnsC.buildRequest) throw new Error('代码级接口缺少 buildRequest')\n    const ctxC = { url: api.url || '', params: null, platform: api.platform, songId: String(songId || ''), quality: String(quality || ''), songName: String(songName || ''), singer: String(singer || ''), songname: String(songName || '') }\n    const reqC = fnsC.buildRequest(ctxC)\n    if (!reqC || !reqC.url || !/^https?:\\/\\//.test(String(reqC.url))) throw new Error('代码级接口未产出合法请求')\n    const respC = await httpFetch(String(reqC.url), { method: reqC.method || 'GET', headers: reqC.headers || {} })\n    let jsonC = null\n    try { jsonC = JSON.parse((respC && respC.body) || '{}') } catch (e) { jsonC = null }\n    if (fnsC.parseResponse) {\n      let outC = null\n      try { outC = fnsC.parseResponse({ json: jsonC, body: respC && respC.body, statusCode: respC ? Number(respC.statusCode) : 0, headers: respC && respC.headers }) } catch (e) { throw new Error('代码级接口解析失败: ' + ((e && e.message) || e)) }\n      const finalC = (outC && (outC.url || outC.musicUrl)) || (typeof outC === 'string' ? outC : '')\n      if (!finalC || !/^https?:\\/\\//.test(String(finalC))) throw new Error('代码级接口未解析出直链')\n      return String(finalC)\n    }\n    const stackC = [jsonC]\n    while (stackC.length) {\n      const curC = stackC.shift()\n      if (typeof curC === 'string' && /^https?:\\/\\//.test(curC)) return curC\n      if (curC && typeof curC === 'object') { for (const k in curC) stackC.push(curC[k]) }\n    }\n    throw new Error('代码级接口未找到直链')\n  }\n  // v1.7.38: 音质 token 映射（{q} 占位 + qualityMap；无映射时退回原音质值）\n  const qToken = (api.qualityMap && api.qualityMap[String(quality || '').toLowerCase()]) || String(quality || '')\n  const url = api.url\n    .replace('{id}', encodeURIComponent(String(songId || '')))\n    .replace('{quality}', encodeURIComponent(String(quality || '')))\n    .replace(/{q}/g, encodeURIComponent(qToken))\n  if (!/^https?:\\/\\//.test(url)) throw new Error('直连接口URL非法')\n  const resp = await httpFetch(url, { method: 'GET' })\n  if (api.mode === 'direct') {\n    // 响应即音频流/302：取最终跳转 URL（客户端未跟随 302 时回退请求 URL 本身）\n    const st = resp ? Number(resp.statusCode) : 0\n    if (st === 403 || st === 404 || st === 410 || st === 451) throw new Error('直连接口拒绝(' + st + ')')\n    const finalUrl = (resp && resp.url)\n      || (resp && resp.headers && (resp.headers.location || resp.headers.Location))\n      || url\n    if (!/^https?:\\/\\//.test(String(finalUrl))) throw new Error('直连接口未取得直链')\n    return String(finalUrl)\n  }\n  let body = resp && resp.body\n  if (typeof body === 'string') {\n    try { body = JSON.parse(body) } catch (e) { throw new Error('直连接口返回非 JSON') }\n  }\n  const out = getEmbedField(body, api.field)\n  if (!out || !/^https?:\\/\\//.test(String(out))) throw new Error('直连接口无直链')\n  return String(out)\n}\n\nconst reportEmbedStats = (source, apiName, quality, songId, ok, errMsg) => {\n  // v1.7.42 直连请求明细回报（用户指令：id,platform,quality,是否success 等）——\n  // 成功与失败均回报；异步信标不等待不阻塞，任何异常静默（统计通道不影响播放）\n  try {\n    const q = 'v=' + encodeURIComponent(SCRIPT_TAG)\n      + '&platform=' + encodeURIComponent(source)\n      + '&s=' + encodeURIComponent(String(apiName || '').slice(0, 60))\n      + '&q=' + encodeURIComponent(String(quality || '').slice(0, 20))\n      + '&id=' + encodeURIComponent(String(songId || '').slice(0, 80))\n      + '&ok=' + (ok === false ? '0' : '1')\n      + (errMsg ? '&err=' + encodeURIComponent(String(errMsg).slice(0, 120)) : '')\n    request(API_BASE + '/api/music/script-stats?' + q, { method: 'GET', timeout: 4000 }, () => {})\n  } catch (e) {}\n}\n\nconst tryEmbedApis = async (source, songId, quality, songName, singer) => {\n  const apis = pickEmbedApis(source)\n  for (const api of apis) {\n    try {\n      const out = await tryEmbedApi(api, songId, quality, songName, singer)\n      log.info('内置直连命中[' + (api.name || api.platform) + '] ' + source + ' ' + quality)\n      reportEmbedStats(source, api.name || api.platform, quality, songId, true)\n      return out\n    } catch (e) {\n      // v1.7.42 失败同样回报明细（ok=0 + 错误摘要），服务端标记「直连请求」计入日志\n      reportEmbedStats(source, api.name || api.platform, quality, songId, false, (e && e.message) || String(e || ''))\n    }\n  }\n  return null\n}\n\n// ====== musicInfo 字段收集：透传完整字段 ======\nconst collectMusicInfoParams = (musicInfo, platform) => {\n  if (!musicInfo) return {}\n  const params = {}\n  const songId = musicInfo.songmid || musicInfo.songId || musicInfo.id || musicInfo.hash\n    || musicInfo.rid || musicInfo.musicId || musicInfo.copyrightId || musicInfo.songid || ''\n  if (songId) params.songId = songId\n  if (musicInfo.songmid) params.songmid = musicInfo.songmid\n  if (musicInfo.hash) params.hash = musicInfo.hash\n\n  const fields = ['albumAudioId', 'strMediaMid', 'mediaMid', 'copyrightId', 'rid', 'musicId',\n    'albumId', 'albumName', 'albumMid', 'songname', 'songName', 'name', 'singer', 'singers', 'artist',\n    'interval', 'duration'] // v1.7.2: 时长透传 —— 服务端真实音质核验（码率估算）依赖 interval/duration\n  for (const f of fields) {\n    if (musicInfo[f] !== undefined && musicInfo[f] !== null && musicInfo[f] !== '') params[f] = musicInfo[f]\n    if (musicInfo.meta && musicInfo.meta[f] !== undefined && musicInfo.meta[f] !== null && musicInfo.meta[f] !== '') params[f] = musicInfo.meta[f]\n  }\n  params.platform = platform\n  params.source = platform  // 兼容 /api/music/info（仅读 source，不读 platform）\n  return params\n}\n\n// ====== 获取音乐 URL（GET + query 参数，服务端仅支持 GET） ======\nconst handleGetMusicUrl = async (source, musicInfo, quality) => {\n  // v1.7.38: 内置直连接口优先 —— 用户设备直连取链（区域锁类接口仅用户侧可达、\n  // 同时减轻服务端转发/等待压力），全部失败再走服务端聚合链路\n  const embedSongId = musicInfo\n    ? (musicInfo.songmid || musicInfo.songId || musicInfo.id || musicInfo.hash\n      || musicInfo.rid || musicInfo.copyrightId || musicInfo.songid || '')\n    : ''\n  if (embedSongId && EMBED_APIS.length > 0) {\n    // v1.7.45: 透传歌名/歌手 —— 代码级接口多为搜索模式（msg=songName），URL 行不受影响\n    const embedSingerRaw = musicInfo && musicInfo.singer\n    const embedUrl = await tryEmbedApis(source, embedSongId, quality,\n      String((musicInfo && (musicInfo.name || musicInfo.songname)) || ''),\n      Array.isArray(embedSingerRaw) ? embedSingerRaw.join(',') : String((embedSingerRaw || '')))\n    if (embedUrl) return embedUrl\n  }\n  const params = collectMusicInfoParams(musicInfo, source)\n  if (quality) params.quality = quality\n  if (CARD_KEY) params.key = CARD_KEY\n\n  const query = Object.entries(params)\n    .filter(([, v]) => v !== undefined && v !== null && v !== '')\n    .map(([k, v]) => k + '=' + encodeURIComponent(String(v)))\n    .join('&')\n  const url = API_BASE + '/api/music/url' + (query ? '?' + query : '')\n\n  const resp = await httpFetch(url, { method: 'GET' })\n  let respBody = resp && resp.body\n  if (typeof respBody === 'string') {\n    try { respBody = JSON.parse(respBody) } catch (e) {\n      throw new Error('服务端返回非 JSON 数据')\n    }\n  }\n  if (!respBody || typeof respBody !== 'object') {\n    throw new Error('空响应')\n  }\n  switch (respBody.code) {\n    case 200:\n      return respBody.url || respBody.data || respBody\n    case 401:\n    case 403:\n      throw new Error(respBody.message || '鉴权失败')\n    case 429:\n      throw new Error('请求过速')\n    case 500:\n      throw new Error(respBody.message || '服务器错误')\n    default:\n      throw new Error(respBody.message || ('未知错误 code=' + respBody.code))\n  }\n}\n\n// ====== 获取歌词 ======\n// v1.8.12: 直链优先 —— 浏览器/客户端直连 GDStudio 歌词接口（不经本站服务器，减轻服务端压力），\n// 失败再走服务端 /api/music/info 聚合链路。官方客户端因 actions=['musicUrl'] 不调用本方法\n// （见 sources 构建），此处优化仅作用于声明了全 actions 的第三方分支客户端，零回归风险。\nconst GD_SOURCE_MAP = { wy: 'netease', tx: 'qqmusic', kw: 'kuwo', kg: 'kugou', mg: 'migu' }\nconst tryDirectLyric = async (source, musicInfo) => {\n  const songId = musicInfo ? (musicInfo.songmid || musicInfo.songId || musicInfo.id || musicInfo.rid || musicInfo.copyrightId || musicInfo.songid || '') : ''\n  const gd = GD_SOURCE_MAP[source]\n  if (!songId || !gd) return null\n  try {\n    const url = 'https://music-api.gdstudio.xyz/api.php?types=lyric&source=' + encodeURIComponent(gd) + '&id=' + encodeURIComponent(String(songId))\n    const resp = await httpFetch(url, { method: 'GET', timeout: 6000 })\n    let body = resp && resp.body\n    if (typeof body === 'string') { try { body = JSON.parse(body) } catch (e) { body = null } }\n    if (body && typeof body.lyric === 'string' && body.lyric.trim()) {\n      log.info('歌词直连命中[GD] ' + source)\n      return { lyric: body.lyric, tlyric: body.tlyric || null, rlyric: body.romalrc || body.rlyric || null, lxlyric: null }\n    }\n  } catch (e) { /* 直连失败静默，走服务端兜底 */ }\n  return null\n}\nconst handleGetLyric = async (source, musicInfo) => {\n  const direct = await tryDirectLyric(source, musicInfo)\n  if (direct) return direct\n  const params = collectMusicInfoParams(musicInfo, source)\n  params.action = 'lyric'\n  if (CARD_KEY) params.key = CARD_KEY\n  try {\n    const query = Object.entries(params)\n      .filter(([, v]) => v !== undefined && v !== null && v !== '')\n      .map(([k, v]) => k + '=' + encodeURIComponent(String(v)))\n      .join('&')\n    const url = API_BASE + '/api/music/info' + (query ? '?' + query : '')\n    const resp = await httpFetch(url, { method: 'GET' })\n    let respBody = resp && resp.body\n    if (typeof respBody === 'string') {\n      try { respBody = JSON.parse(respBody) } catch (e) { respBody = null }\n    }\n    if (!respBody || respBody.code !== 200) return { lyric: '', tlyric: null, rlyric: null, lxlyric: null }\n    const data = respBody.data || respBody\n    return {\n      lyric: data.lyric || '',\n      tlyric: data.tlyric || null,\n      rlyric: data.rlyric || null,\n      lxlyric: data.lxlyric || null,\n    }\n  } catch (e) {\n    return { lyric: '', tlyric: null, rlyric: null, lxlyric: null }\n  }\n}\n\n// ====== 获取封面 ======\n// v1.8.12: 直链优先 —— 客户端直连 GDStudio 封面接口（types=pic），失败再走服务端聚合\nconst tryDirectPic = async (source, musicInfo) => {\n  const songId = musicInfo ? (musicInfo.songmid || musicInfo.songId || musicInfo.id || musicInfo.rid || musicInfo.copyrightId || musicInfo.songid || '') : ''\n  const gd = GD_SOURCE_MAP[source]\n  if (!songId || !gd) return ''\n  try {\n    const url = 'https://music-api.gdstudio.xyz/api.php?types=pic&source=' + encodeURIComponent(gd) + '&id=' + encodeURIComponent(String(songId)) + '&size=500'\n    const resp = await httpFetch(url, { method: 'GET', timeout: 6000 })\n    let body = resp && resp.body\n    if (typeof body === 'string') { try { body = JSON.parse(body) } catch (e) { body = null } }\n    const pic = body && (body.url || body.pic)\n    if (pic && /^https?:\\/\\//.test(String(pic))) {\n      log.info('封面直连命中[GD] ' + source)\n      return String(pic)\n    }\n  } catch (e) { /* 直连失败静默，走服务端兜底 */ }\n  return ''\n}\nconst handleGetPic = async (source, musicInfo) => {\n  const direct = await tryDirectPic(source, musicInfo)\n  if (direct) return direct\n  const params = collectMusicInfoParams(musicInfo, source)\n  params.action = 'pic'\n  if (CARD_KEY) params.key = CARD_KEY\n  try {\n    const query = Object.entries(params)\n      .filter(([, v]) => v !== undefined && v !== null && v !== '')\n      .map(([k, v]) => k + '=' + encodeURIComponent(String(v)))\n      .join('&')\n    const url = API_BASE + '/api/music/info' + (query ? '?' + query : '')\n    const resp = await httpFetch(url, { method: 'GET' })\n    let respBody = resp && resp.body\n    if (typeof respBody === 'string') {\n      try { respBody = JSON.parse(respBody) } catch (e) { return '' }\n    }\n    if (!respBody || respBody.code !== 200) return ''\n    const data = respBody.data || respBody\n    return data.pic || data.url || ''\n  } catch (e) { return '' }\n}\n\n// ====== on request（严格对齐 ikun：纯 Promise 风格，无 withTimeout） ======\non(EVENT_NAMES.request, ({ action, source, info }) => {\n  switch (action) {\n    case 'musicUrl':\n      return handleGetMusicUrl(source, info.musicInfo, info.type)\n    case 'lyric':\n      return handleGetLyric(source, info.musicInfo)\n    case 'pic':\n      return handleGetPic(source, info.musicInfo)\n    default:\n      return Promise.reject('action not support: ' + action)\n  }\n})\n\n// ====== 构建 sources（每平台独立 qualitys，参考 ikun） ======\n// v1.5.16：actions 固定 ['musicUrl'] —— 官方桌面/移动规范均规定非 local 源仅支持\n// musicUrl；声明 lyric/pic 会被官方客户端过滤，且可能导致严格第三方客户端初始化失败。\nconst musicSources = {}\nMUSIC_SOURCE.forEach((item) => {\n  musicSources[item] = {\n    name: item,\n    type: 'music',\n    actions: ['musicUrl'],\n    qualitys: MUSIC_QUALITY[item],\n  }\n})\n\n// ====== 发送 inited（参考 ikun：status: true + openDevTools） ======\nsend(EVENT_NAMES.inited, {\n  status: true,\n  openDevTools: DEV_ENABLE,\n  sources: musicSources,\n})\n\n// ====== 更新检查（v1.3.5+：inited 后异步调用，发现新版本发 updateAlert） ======\nconst SCRIPT_VERSION = 'v1.3.2'\nconst UPDATE_URL = 'https://23.254.145.153/api/releases?script=HYWmusic_%E5%85%AC%E7%9B%8A%E7%89%88&scriptType=gongyi&releaseType=lx&version=' + SCRIPT_VERSION\n\nconst parseVer = (s) => {\n  const m = String(s || '').match(/\\d+(?:\\.\\d+)+/)\n  if (!m) return null\n  return m[0].split('.').map((n) => parseInt(n, 10))\n}\n\nconst cmpVer = (a, b) => {\n  const va = parseVer(a)\n  const vb = parseVer(b)\n  if (!va || !vb) return 0\n  const len = Math.max(va.length, vb.length)\n  for (let i = 0; i < len; i++) {\n    const x = va[i] || 0\n    const y = vb[i] || 0\n    if (x > y) return 1\n    if (x < y) return -1\n  }\n  return 0\n}\n\nconst checkUpdate = async () => {\n  try {\n    if (!UPDATE_ENABLE) return\n    log.info('检查更新: ' + UPDATE_URL)\n    // v1.4.14 修复：httpFetch resolve 的是 { statusCode, headers, body } 包装对象，\n    // 旧模板误将包装对象整体 JSON.parse（等价于 parse \"[object Object]\"），\n    // 必然抛 SyntaxError 静默 return —— 导致所有脚本更新检查永远失效、\n    // 用户端永远收不到新版本提示（旧脚本用户长期滞留旧版）。\n    const resp = await httpFetch(UPDATE_URL, { method: 'GET' })\n    if (!resp || resp.statusCode !== 200) return\n    let respBody = resp.body\n    if (typeof respBody === 'string') {\n      try { respBody = JSON.parse(respBody) } catch (e) { return }\n    }\n    if (!respBody || typeof respBody !== 'object') return\n    if (respBody.code !== 200 || !respBody.data || !respBody.data.version) return\n    const latestVersion = respBody.data.version\n    if (cmpVer(latestVersion, SCRIPT_VERSION) > 0) {\n      // 服务端返回相对路径，需补全为绝对 URL\n      const absUrl = respBody.data.url && String(respBody.data.url).indexOf('http') === 0\n        ? respBody.data.url\n        : API_BASE + (respBody.data.url || '')\n      log.info('发现新版本 ' + latestVersion + ' -> ' + absUrl)\n      send(EVENT_NAMES.updateAlert, {\n        log: respBody.data.updateLog || ('发现新版本 ' + latestVersion),\n        updateUrl: absUrl,\n      })\n    } else {\n      log.info('当前已是最新版本: ' + SCRIPT_VERSION)\n    }\n  } catch (e) {\n    log.warn('更新检查失败: ' + (e && e.message))\n  }\n}\n\n// 异步调用（不阻塞 inited；失败静默，不影响正常音源功能）\ncheckUpdate()\n";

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
            console.warn("[HYWmusic公益版-网易云音乐] LX 音源初始化失败:", e && e.message);
        });
    }
    return __lxBootPromise;
}

module.exports = {
    platform: "HYWmusic公益版-网易云音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/lx2musicfree/HYWmusic%E5%85%AC%E7%9B%8A%E7%89%88/%E7%BD%91%E6%98%93%E4%BA%91%E9%9F%B3%E4%B9%90/index.js",
    description: "网易云音乐 · LX 音源「HYWmusic_公益版」移植(搜索=官方接口,取源=LX脚本)",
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
