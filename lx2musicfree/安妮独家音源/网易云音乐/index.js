/**
 * 安妮独家音源-网易云音乐 v0.0.1
 * 由 lx2musicfree 生成:2026-12-15
 * LX 音源:安妮独家音源 v7 洛雪版（QQ 修复） v7.0.1 作者:电狗（原音源）/ 移植：风宝 / QQ 修复：-
 * 搜索:网易云音乐官方接口;取源:LX 脚本(安妮独家音源)
 */
"use strict";

var LX_SCRIPT = "/**\n * @name 安妮独家音源 v7 洛雪版（QQ 修复）\n * @description 安妮独家音源 V7 移植到洛雪的音乐源\n * @version 7.0.1\n * @author 电狗（原音源）/ 移植：风宝 / QQ 修复：-\n *\n * 7.0.1 变更：\n *   - 修复 QQ 音乐取链必定失败：tx 的 rid 改为 songmid 优先（原来错传 strMediaMid）\n *   - 业务性失败不再反复重试，报错从 ~13.6s 缩短到 ~1s\n */\n\n// ============================================================\n// 说明：本文件由「安妮独家音源 v7.js」转换而来。\n//\n// V7 原版把业务逻辑封在安妮专属的宿主握手锁后面：\n//   必须存在 lx.__annieHs（端口 + key），并向 /heartbeat 心跳成功才肯注册。\n// 剥掉那层握手后，V7 的真实业务其实就是一个标准洛雪(lx)自定义源：\n//   - kg / tx / wy 走海棠网关 https://musicserver.haitangw.cc/v1\n//   - kw 直连酷我 nmobi 接口\n// 本移植版保留上述全部上游与签名算法，只补齐洛雪官方自定义源的接口契约。\n// ============================================================\n\nconst { EVENT_NAMES, request, on, send, env, version } = globalThis.lx;\nconst cryptoApi = globalThis.lx.utils && globalThis.lx.utils.crypto;\n\n// 洛雪只提供 4 档音质，原版多余档位（atmos/master/hires 等）统一折叠\nconst QUALS = ['128k', '320k', 'flac', 'flac24bit'];\n\n// 海棠网关：kg/tx/wy 的取链上游\nconst GW = {\n  appId: 'qingmusic-android',\n  appVersion: '1.4.0',\n  key: 'qm-gw-7c1f4e9a2b8d5360e1a7c4f9b2d8036c',\n  base: 'https://musicserver.haitangw.cc/v1',\n  ticketPath: '/gateway/ticket',\n  resolvePath: '/music/resolve-url',\n};\n\n// 海棠网关 level 档位映射（与 V7 原版 q70nx 一致）\nconst GW_LEVEL = {\n  kg: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' },\n  tx: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'lossless' },\n  wy: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'lossless' },\n};\n\n// 酷我直连档位映射（与 V7 原版 q70nV 一致）\nconst KW_BR = { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' };\n\n// ---------------- 基础工具 ----------------\n\n// 生成十六进制随机串；宿主 randomBytes 返回 Buffer，需要转 hex\nconst randomHex = (len) => {\n  if (cryptoApi && typeof cryptoApi.randomBytes === 'function') {\n    try {\n      const raw = cryptoApi.randomBytes(Math.ceil(len / 2));\n      if (typeof raw === 'string') {\n        // 少数实现直接返回字符串，过滤非 hex 字符\n        const s = raw.replace(/[^0-9a-f]/gi, '').toLowerCase();\n        if (s.length >= len) return s.slice(0, len);\n      } else if (raw && typeof raw.length === 'number') {\n        let out = '';\n        for (let i = 0; i < raw.length && out.length < len; i++) {\n          out += (raw[i] & 0xff).toString(16).padStart(2, '0');\n        }\n        if (out.length >= len) return out.slice(0, len);\n      }\n    } catch (e) {}\n  }\n  let out = '';\n  const chars = '0123456789abcdef';\n  for (let i = 0; i < len; i++) out += chars.charAt(Math.floor(Math.random() * 16));\n  return out;\n};\n\n// 32 位右旋（SHA-256 标准使用的 ROTR）\nconst rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;\n\n// 字符串转 UTF-8 字节\nconst utf8Bytes = (str) => {\n  const bytes = [];\n  for (let i = 0; i < str.length; i++) {\n    const c = str.charCodeAt(i);\n    if (c < 0x80) bytes.push(c);\n    else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63));\n    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {\n      const d = str.charCodeAt(++i);\n      if (d >= 0xdc00 && d <= 0xdfff) {\n        const cp = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00);\n        bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));\n      } else {\n        bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));\n        i--;\n      }\n    } else bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));\n  }\n  return bytes;\n};\n\n// SHA-256（字节输入，纯 JS 实现，避免依赖宿主 crypto）\nconst sha256Bytes = (inputBytes) => {\n  const K = [\n    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,\n    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,\n    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,\n    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,\n    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,\n    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,\n    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,\n    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,\n  ];\n  // 入参已是 UTF-8 字节数组\n  let bytes = inputBytes.slice();\n  const bitLen = bytes.length * 8;\n  bytes.push(0x80);\n  while (bytes.length % 64 !== 56) bytes.push(0);\n  // 64 位长度（高 32 位在本场景为 0）\n  bytes.push(0, 0, 0, 0, (bitLen >>> 24) & 255, (bitLen >>> 16) & 255, (bitLen >>> 8) & 255, bitLen & 255);\n\n  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;\n  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;\n  const w = new Array(64);\n\n  for (let off = 0; off < bytes.length; off += 64) {\n    for (let t = 0; t < 16; t++) {\n      const i = off + t * 4;\n      w[t] = ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0;\n    }\n    for (let t = 16; t < 64; t++) {\n      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);\n      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);\n      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;\n    }\n    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;\n    for (let t = 0; t < 64; t++) {\n      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);\n      const ch = (e & f) ^ (~e & g);\n      const t1 = (h + S1 + ch + K[t] + w[t]) >>> 0;\n      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);\n      const maj = (a & b) ^ (a & c) ^ (b & c);\n      const t2 = (S0 + maj) >>> 0;\n      h = g; g = f; f = e; e = (d + t1) >>> 0;\n      d = c; c = b; b = a; a = (t1 + t2) >>> 0;\n    }\n    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;\n    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;\n  }\n  return [h0, h1, h2, h3, h4, h5, h6, h7]\n    .map((x) => x.toString(16).padStart(8, '0'))\n    .join('');\n};\n\n// sha256Bytes 返回 64 位 hex 字符串\nconst sha256Hex = (str) => sha256Bytes(utf8Bytes(str));\n\n// HMAC-SHA256，按 RFC 2104 用字节级实现，返回 hex\nconst hmac = (key, data) => {\n  let keyBytes = utf8Bytes(key);\n  if (keyBytes.length > 64) {\n    const kh = sha256Bytes(keyBytes);\n    keyBytes = [];\n    for (let i = 0; i < kh.length; i += 2) keyBytes.push(parseInt(kh.substr(i, 2), 16));\n  }\n  const k = new Array(64).fill(0);\n  for (let i = 0; i < keyBytes.length; i++) k[i] = keyBytes[i];\n\n  const inner = [];\n  const outer = [];\n  for (let i = 0; i < 64; i++) {\n    inner.push(k[i] ^ 0x36);\n    outer.push(k[i] ^ 0x5c);\n  }\n  const innerHex = sha256Bytes(inner.concat(utf8Bytes(data)));\n  const innerBytes = [];\n  for (let i = 0; i < innerHex.length; i += 2) innerBytes.push(parseInt(innerHex.substr(i, 2), 16));\n  return sha256Bytes(outer.concat(innerBytes));\n};\n\n// 提取 URL 路径（与原版 q70l0 行为一致）\nconst urlPath = (u) => {\n  let n = String(u);\n  const i = n.indexOf('://');\n  if (i !== -1) n = n.slice(i + 3);\n  const s = n.indexOf('/');\n  if (s === -1) return '/';\n  let p = n.slice(s);\n  const h = p.indexOf('#');\n  if (h !== -1) p = p.slice(0, h);\n  const q = p.indexOf('?');\n  if (q !== -1) p = p.slice(0, q);\n  return p || '/';\n};\n\n// ---------------- HTTP 封装 ----------------\n//\n// 各宿主对 response 的解析方式不一致：\n//   洛雪桌面端会尝试 JSON.parse 后把对象交给回调；安妮播放器（AnhePlayer）\n//   的 Rust 端固定返回 resp.text()，即原始字符串。\n// 因此这里统一收成「文本」，由调用方自己解析，避免对象被 JSON.parse 抛错。\n\nconst toText = (value) => {\n  if (value == null) return '';\n  if (typeof value === 'string') return value;\n  if (typeof value === 'object') {\n    try {\n      return JSON.stringify(value);\n    } catch (e) {\n      return '';\n    }\n  }\n  return String(value);\n};\n\n// 统一解析：字符串走 JSON.parse，对象原样返回；失败给出可读原因\nconst parseJson = (raw, label) => {\n  if (raw && typeof raw === 'object') return raw;\n  const text = toText(raw);\n  try {\n    return JSON.parse(text);\n  } catch (e) {\n    throw new Error(label + '响应不是合法 JSON: ' + text.slice(0, 120));\n  }\n};\n\nconst httpRequest = (url, options) =>\n  new Promise((resolve, reject) => {\n    // HTTP 方法必须大写：AnhePlayer 的 Rust 端会把小写方法当作扩展方法原样发送，\n    // 酷我服务器对「get」直接返回 400（实测小写 400 / 大写 200）。\n    const opts = Object.assign({}, options);\n    if (opts.method) opts.method = String(opts.method).toUpperCase();\n    request(url, opts, (err, resp, body) => {\n      if (err) {\n        reject(err);\n        return;\n      }\n      const payload = body !== undefined && body !== null ? body : resp && resp.body;\n      const status = resp && (resp.statusCode || resp.status);\n      // 空响应视为失败，避免下游拿到 '' 后 JSON.parse 报错\n      if (payload == null || payload === '') {\n        reject(new Error('empty response' + (status ? ' (HTTP ' + status + ')' : '')));\n        return;\n      }\n      resolve(toText(payload));\n    });\n  });\n\n// ---------------- 海棠网关 ----------------\n\nconst deviceId = (() => {\n  try {\n    return 'qingmusic-android-' + randomHex(32);\n  } catch (e) {\n    return 'qingmusic-android-' + Date.now().toString(16);\n  }\n})();\n\nlet ticketCache = { ticket: '', expiresAt: 0 };\n\nconst gwHeaders = (method, url, bodyStr) => {\n  const ts = String(Date.now());\n  const nonce = randomHex(32);\n  const canonical = [\n    GW.appId, ts, nonce, String(method || 'GET').toUpperCase(),\n    urlPath(url), sha256Hex(bodyStr == null ? '' : bodyStr),\n  ].join('\\n');\n  return {\n    'X-Request-Id': 'qm-' + Date.now().toString(36) + '-' + randomHex(10),\n    'X-Qing-App-Id': GW.appId,\n    'X-Qing-App-Version': GW.appVersion,\n    'X-Qing-Device-Id': deviceId,\n    'X-Qing-Ts': ts,\n    'X-Qing-Nonce': nonce,\n    'X-Qing-Sign': hmac(GW.key, canonical),\n    'Content-Type': 'application/json',\n    Accept: 'application/json',\n    'User-Agent': 'lx-music-' + (env || 'desktop') + '/' + (version || '2.0.0'),\n  };\n};\n\n// 票据请求合并：并发调用时只领一次，避免重复打网关\nlet ticketPending = null;\n\nconst getTicket = async () => {\n  const now = Date.now();\n  if (ticketCache.ticket && now < ticketCache.expiresAt) return ticketCache.ticket;\n  if (ticketPending) return ticketPending;\n\n  ticketPending = (async () => {\n    const body = { deviceId, appVersion: GW.appVersion, platform: 'android' };\n    const data = JSON.stringify(body);\n    const url = GW.base + GW.ticketPath;\n    const headers = gwHeaders('POST', url, data);\n    // 5s 足够，且给后续取链留出预算（宿主检测总预算 30s）\n    const respBody = await httpRequest(url, { method: 'POST', headers, body: data, timeout: 5000 });\n    const dataObj = parseJson(respBody, '网关票据');\n    if (!dataObj || !dataObj.ticket) {\n      throw new Error('领取网关票据失败: ' + ((dataObj && (dataObj.message || dataObj.code)) || 'empty'));\n    }\n    const ttl = Number(dataObj.expiresAt);\n    ticketCache = {\n      ticket: dataObj.ticket,\n      expiresAt: Number.isFinite(ttl) && ttl > 0\n        ? Math.max(ttl - 1800000, now + 1800000)\n        : now + 1800000,\n    };\n    return ticketCache.ticket;\n  })();\n\n  try {\n    return await ticketPending;\n  } finally {\n    ticketPending = null;\n  }\n};\n\nconst sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));\n\n// 网关偶发限流/上游抖动时退避重试。\n// AnhePlayer「检测音源可用性」单次总预算 30s（含搜索与拉流校验），\n// 因此这里控制在 3 次尝试、最坏约 8+4+4+0.3+0.6 ≈ 17s。\n//\n// 注意重试只对「网络异常 / 上游抖动 / 限流」有意义：\n// 像「播放地址解析失败」（歌曲 id 不对或无版权）这类业务错误，重试多少次\n// 结果都一样，只会把 13 秒的等待白白耗在用户身上，所以直接抛出。\nconst gwResolve = async (source, rid, level, options) => {\n  const url = GW.base + GW.resolvePath;\n  const fast = !!(options && options.fast); // 兜底 id 用：只打一枪，不重试\n  const run = async (lv, timeoutMs) => {\n    const body = { source, rid: String(rid), level: lv || level };\n    const data = JSON.stringify(body);\n    const headers = gwHeaders('POST', url, data);\n    headers.Authorization = 'Bearer ' + (await getTicket());\n    const respBody = await httpRequest(url, { method: 'POST', headers, body: data, timeout: timeoutMs });\n    return parseJson(respBody, '网关取链');\n  };\n\n  const usable = (r) => r && r.code === 0 && r.data && r.data.url && !r.data.need_decrypt;\n  const isTicketError = (r) => /ticket/i.test(String((r && (r.reason || r.message)) || ''));\n  // 仅这些情况值得重试：网络层异常、限流、上游 5xx\n  const isTransient = (r) => {\n    const msg = String((r && (r.message || r.reason)) || '');\n    return /(timeout|timed out|busy|限流|频繁|too many|rate.?limit|系统繁忙|server error|bad gateway|unavailable|50[234])/i.test(msg);\n  };\n\n  const attempt = async (lv, timeoutMs) => ({ r: await run(lv, timeoutMs).catch((e) => ({ __error: e })), lv });\n  const unwrap = (x) => (x.r && x.r.__error ? { r: null, e: x.r.__error } : { r: x.r, e: null });\n\n  let lastResult = null;\n  let lastError = null;\n  const fire = async (lv, timeoutMs) => {\n    const { r, e } = unwrap(await attempt(lv, timeoutMs));\n    if (r) lastResult = r; else lastError = e;\n    return r;\n  };\n  const fail = () => {\n    const detail = (lastResult && (lastResult.message || lastResult.reason || lastResult.code)) ||\n      (lastError && lastError.message) || '获取音乐链接失败';\n    return new Error(String(detail));\n  };\n\n  // fast 模式：单次尝试（用于换了 id 形态再碰一次运气的场景）\n  if (fast) {\n    const r = await fire(level, 4000);\n    if (usable(r)) return r.data.url;\n    throw fail();\n  }\n\n  // 第 1 次：正常取链；票据类错误清缓存后立即重试一次\n  let result = await fire(level, 8000);\n  if (result && result.code !== 0 && isTicketError(result)) {\n    ticketCache = { ticket: '', expiresAt: 0 };\n    result = await fire(level, 8000);\n  }\n  if (usable(result)) return result.data.url;\n\n  // need_decrypt：V7 原版处理方式是降级到 lossless 再取一次\n  if (result && result.data && result.data.need_decrypt) {\n    await sleep(600);\n    result = await fire('lossless', 4000);\n    if (usable(result)) return result.data.url;\n  }\n\n  // 网络异常 / 限流：短退避重试一次\n  if (!result || isTransient(result)) {\n    await sleep(300);\n    result = await fire(level, 4000);\n    if (usable(result)) return result.data.url;\n  }\n\n  throw fail();\n};\n\n// ---------------- 酷我直连 ----------------\n\nconst kwUrl = async (rid, type) => {\n  const br = KW_BR[type];\n  if (!br) throw new Error('不支持的音质: ' + type);\n  const source = 'kwplayerhd_ar_4.3.0.8_tianbao_T1A_qirui.apk';\n  const url =\n    'http://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=' + encodeURIComponent(source) +\n    '&type=convert_url_with_sign&rid=' + encodeURIComponent(rid) + '&br=' + br;\n\n  const fetchOnce = async (timeoutMs) => {\n    const data = await httpRequest(url, {\n      method: 'GET',\n      timeout: timeoutMs,\n      headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' },\n    });\n    return parseJson(data, '酷我取链');\n  };\n\n  // 酷我偶发超时/连接抖动，做一次短退避重试（总额控制在宿主预算内）\n  let dataObj = await fetchOnce(8000).catch((e) => ({ __error: e }));\n  if (dataObj && dataObj.__error) {\n    await new Promise((r) => setTimeout(r, 300));\n    dataObj = await fetchOnce(6000).catch((e) => ({ __error: e }));\n    if (dataObj && dataObj.__error) throw dataObj.__error;\n  }\n\n  if (!dataObj || dataObj.code !== 200 || !dataObj.data || !dataObj.data.url) {\n    throw new Error((dataObj && dataObj.msg) || '获取失败 (code: ' + (dataObj && dataObj.code) + ')');\n  }\n  return dataObj.data.url;\n};\n\n// ---------------- 业务分派 ----------------\n//\n// 歌曲 ID 的来源在不同宿主下不一样：\n//   - 洛雪桌面端：ID 在 musicInfo.meta 下，且带 strMediaMid\n//   - AnhePlayer：字段平铺在 musicInfo 顶层（含 raw 展开），并把 id 兜底填入\n//     hash / songmid；QQ 源只保证 songmid，没有 strMediaMid\n// 因此这里按「顶层字段 → meta → id 兜底」的顺序取，兼容两边。\n\nconst metaOf = (info) => (info && info.meta) || {};\n\n// 依次尝试多个字段，返回第一个非空值\nconst pick = (...values) => {\n  for (let i = 0; i < values.length; i++) {\n    const v = values[i];\n    if (v !== undefined && v !== null && v !== '') return v;\n  }\n  return '';\n};\n\nconst getMusicUrl = async (source, musicInfo, type) => {\n  if (!musicInfo) throw new Error('缺少歌曲信息');\n  const meta = metaOf(musicInfo);\n  const baseId = pick(musicInfo.id);\n\n  if (source === 'kw') {\n    const rid = pick(musicInfo.songmid, meta.songId, musicInfo.rid, musicInfo.hash, baseId);\n    if (!rid) throw new Error('缺少歌曲ID');\n    return kwUrl(rid, type);\n  }\n  if (source === 'kg') {\n    const hash = pick(musicInfo.hash, meta.hash, musicInfo.songmid, baseId);\n    if (!hash) throw new Error('无法找到歌曲标识符');\n    return gwResolve('kg', hash, GW_LEVEL.kg[type] || 'lossless');\n  }\n  if (source === 'tx') {\n    // 【QQ 音乐修复】原来的写法是「优先 strMediaMid」，这是 QQ 取链失败的根因。\n    //\n    // strMediaMid 是媒体文件 id（网关内部用它拼 M500/F000 文件名），而海棠网关\n    // /music/resolve-url 的 rid 参数只接受 songmid —— 网关会自己拿 songmid 去\n    // 反查 media_mid。把 strMediaMid 当 rid 传进去，网关反查不到歌曲，只能返回\n    // 「播放地址解析失败」（实测还要空转重试 13 秒）。\n    //\n    // 实测（周杰伦《发如雪》）：\n    //   rid = 0027oMO61wWi55 (songmid)     -> 128k/320k/flac 全部 1s 内返回\n    //   rid = 002A6j2q1tdUUP (strMediaMid) -> 13.6s 后「播放地址解析失败」\n    //\n    // 所以改为 songmid 优先，strMediaMid 仅作为兜底（部分宿主/旧版本可能只给后者），\n    // 且兜底用 fast 模式，失败也只花一次请求，不会拖满宿主超时预算。\n    const songMid = pick(musicInfo.songmid, meta.songmid);\n    const mediaMid = pick(musicInfo.strMediaMid, meta.strMediaMid);\n    // songmid / media_mid 都是 14 位 base62；数字 id（如 718475）不是 mid，别拿去撞\n    const isMidLike = (v) =>\n      typeof v === 'string' && v.length >= 11 && v.length <= 20 && /^[0-9A-Za-z]+$/.test(v);\n\n    const candidates = [];\n    if (isMidLike(songMid)) candidates.push(songMid);\n    if (isMidLike(mediaMid) && mediaMid !== songMid) candidates.push(mediaMid);\n    if (!candidates.length) throw new Error('缺少 QQ音乐 songmid');\n\n    const level = GW_LEVEL.tx[type] || 'lossless';\n    let lastError = null;\n    for (let i = 0; i < candidates.length; i++) {\n      try {\n        return await gwResolve('tx', candidates[i], level, i > 0 ? { fast: true } : null);\n      } catch (e) {\n        lastError = e;\n      }\n    }\n    throw lastError || new Error('获取 QQ音乐链接失败');\n  }\n  if (source === 'wy') {\n    const id = pick(musicInfo.songmid, meta.songId, baseId);\n    if (!id) throw new Error('缺少歌曲ID');\n    return gwResolve('wy', id, GW_LEVEL.wy[type] || 'lossless');\n  }\n  throw new Error('不支持的音源: ' + source);\n};\n\n// ---------------- 洛雪事件注册 ----------------\n\non(EVENT_NAMES.request, ({ source, action, info }) => {\n  if (action !== 'musicUrl') return Promise.reject(new Error('不支持的操作'));\n  return getMusicUrl(source, info.musicInfo, info.type)\n    .then((url) => {\n      console.log('[安妮独家音源 v7 洛雪版] ' + source + ' ' + info.type + ' 取链成功');\n      return url;\n    })\n    .catch((err) => {\n      console.log('[安妮独家音源 v7 洛雪版] ' + source + ' ' + info.type + ' 取链失败: ' + err.message);\n      return Promise.reject(err);\n    });\n});\n\nsend(EVENT_NAMES.inited, {\n  openDevTools: false,\n  sources: {\n    kw: { name: '酷我音乐', type: 'music', actions: ['musicUrl'], qualitys: QUALS },\n    kg: { name: '酷狗音乐', type: 'music', actions: ['musicUrl'], qualitys: QUALS },\n    tx: { name: 'QQ音乐', type: 'music', actions: ['musicUrl'], qualitys: QUALS },\n    wy: { name: '网易云音乐', type: 'music', actions: ['musicUrl'], qualitys: QUALS },\n  },\n});";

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
            console.warn("[安妮独家音源-网易云音乐] LX 音源初始化失败:", e && e.message);
        });
    }
    return __lxBootPromise;
}

module.exports = {
    platform: "安妮独家音源-网易云音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/lx2musicfree/%E5%AE%89%E5%A6%AE%E7%8B%AC%E5%AE%B6%E9%9F%B3%E6%BA%90/%E7%BD%91%E6%98%93%E4%BA%91%E9%9F%B3%E4%B9%90/index.js",
    description: "网易云音乐 · LX 音源「安妮独家音源 v7 洛雪版（QQ 修复）」移植(搜索=官方接口,取源=LX脚本)",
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
