/**
 * 椰子音源-网易云音乐 v0.0.1
 * 由 lx2musicfree 生成:2026-12-15
 * LX 音源:椰子音源 v春·清明 作者:椰椰
 * 搜索:网易云音乐官方接口;取源:LX 脚本(椰子音源)
 */
"use strict";

var LX_SCRIPT = "/**\n * @name 椰子音源\n * @description 聚合五平台与 MF 转 LX 上游的自定义音源（春·清明版）\n * @version 春·清明\n * @author 椰椰\n * @homepage https://github.com/Miao-moe/Coconut-Music-Source\n * @tx_cookie null\n * @wy_cookie null\n * @hyw_key null\n * @canxiang_token null\n * @wanfeng_key null\n * @yunmge_token null\n * @apizero_key null\n * @migu_wen_key null\n * @changelog\n *   - 春·清明 Walnut 移动端 QQ 播放适配（2026-12-05）：\n *     1) 根据 WalnutBai/lx-lxwalnut-music-mobile 源码，新增 master/atmos_plus/atmos/hires\n *        请求档识别并映射母带优先链；保留标准 LX flac24bit，未知档不再直接掉到 128k。\n *     2) 补齐 Z·QQ 数字 songId 搜索转换 songmid/strMediaMid，兼容 meta 嵌套、tx_ 前缀和\n *        strMediaMid 缺省；MF·Z 搜索与取链接口均改为 HTTPS。\n *     3) Walnut 主流程默认 8 秒超时，脚本总预算从 9.5 秒降到 7 秒，给桥接和播放器留出余量。\n *     4) 使用客户端同款 Android UA 验证免费/VIP/纯数字 ID：Range 206、文件签名正确、\n *        ffprobe 可解码且时长完整；master/atmos_plus/atmos/hires 与标准四档均通过。\n *   - 春·春分 全平台母带优先与 QQ VIP 修复（2026-12-05）：\n *     1) 最高档统一按 Master → Hi-Res/臻品 → Lossless 尝试；新增 Thomas 网易\n *        wy_song_kw 母带后端，《海阔天空》超清母带实测 181,756,578 字节；\n *        网易官方与酷我/酷狗 Thomas 均按 jymaster/hires/lossless 逐级尝试。\n *     2) QQ vkeys 前置，修正 128/320/SQ/最高档代码并统一 HTTPS；16 为 AI 人声消音，已移除。\n *        实测 VIP《一笑倾城》128k/320k/FLAC/臻品全景声四档均取得完整直链。\n *     3) QQ 官方登录请求从 @tx_cookie 提取 uin/loginType，避免 Cookie 与空 uin 不一致；\n *        母带/VIP 可用范围仍取决于上游歌曲和账号权限。\n *     4) 上游静默返回 M500/M800 等有损文件时，不再冒充母带或无损；脚本固定命名 coconut.js。\n *   - 春·惊蛰 MF 转 LX 与结构优化（2026-12-05）：\n *     1) 移植并实测五个 MF 上游：Z·QQ、Thomas·酷我/酷狗、咪咕 PC、温·咪咕；\n *        仅移植 getMediaSource 所需逻辑，不依赖 axios、不远程执行插件代码。\n *     2) 修复 QQ 官方文件名的 mediaMid 误用，修复酷狗 v5 key 签名参数；\n *        新增统一后端注册表，URL 缓存从 6 小时缩短至 15 分钟，避免签名过期。\n *     3) 增加完整降音质链、单后端硬超时与同请求故障路由跳过；内容缺失、\n *        未配置或无权限不再触发全局冷却，避免一首 VIP 歌曲拖垮整个后端。\n *     4) 全局过滤 QQ RS 试听片段；咪咕 PC 按 MF 原逻辑转换 PQ/HQ/SQ/ZQ24 路径。\n *   - 春·雨水 兜底链重写（2026-11-21）：\n *     1) 废除首两后端并发竞速（promiseAny），改为严格按实测可用性排序的顺序兜底——\n *        竞速会把最慢后端的超时叠加进每次取链，导致超过播放器取链窗口而「测试接口失败」；\n *     2) 实测可用后端前置（酷我手机版/官方、网易云官方 EAPI、gdstudio、ikun、酷狗v5签名），\n *        需要填 API/Token 的后端（@apizero_key/@yunmge_token/@hyw_key 等）统一放到队尾；\n *     3) 新增日志输出系统：时间戳+级别+平台标签，环形缓冲最近 300 条，控制台实时输出，\n *        在脚本控制台执行 __coconutLog.dump() 可导出全部日志；\n *     4) 新增失败冷却机制：某后端失败后 10 分钟内自动跳过（全部冷却时忽略冷却照常尝试），\n *        避免每次播放都重复撞死接口；\n *     5) 新增单次请求 9.5 秒时间预算，超预算立即返回已收集的错误摘要，不再无限拖长；\n *     6) 音质降级链简化为「请求音质 → 128k」两轮，减少无效重试；\n *     7) 实测下线后端清理：念心(nxinxz)系列 404、晚风(nonebot)路由 404、远梦(mmp)停服、\n *        长青海棠停止服务、星海(zddyr)失联、笒鬼鬼 Cloudflare 521、ygking/HelloWorld/apibyte 失联、\n *        旧版 FishAPI 签名接口无响应、酷我流媒体服务器音质参数已变更（直链无法校验，移除）；\n *     8) HYWmusic 内置卡密已失效（401 卡密不存在），改为 @hyw_key 用户填写；残像支持\n *        @canxiang_token 覆盖；云萌阁内置 token 实测仍有效；\n *     9) 来源顺序调整为 网易、酷我、QQ、酷狗、咪咕（可用源优先显示）。\n *   - 春·立春 椰子音源首版（由 新星澜音乐源 v0.0.14 改版而来，原项目 Miao-moe/Stellarwave-Music-Source，\n *     原作者 曦&無名&云汀（Miao-moe）；版本号采用「季·节气」制，自二十四节气之首「立春」起）。\n *   - 配置项说明：@tx_cookie / @wy_cookie 为可选平台 Cookie（解锁高音质，按账号权限）；\n *     @hyw_key（HYWmusic 卡密）/ @canxiang_token（残像 API）/ @wanfeng_key / @yunmge_token /\n *     @apizero_key 填写后优先使用你的密钥，不填写则使用内置加密默认值（若有）；这些后端\n *     均排在实测可用后端之后，不填写也不影响主力链路。咪咕官方接口与自建 H5 v2.4 的\n *     token/防爬头均为内置固定配置，不需要用户填写。\n */\n\nconst { EVENT_NAMES, request, on, send, utils, env, version, currentScriptInfo } = globalThis.lx\n\n// ==================== 基础工具 ====================\nconst httpFetch = (url, options = {}) => new Promise((resolve, reject) => {\n  request(url, options, (err, resp) => {\n    if (err) return reject(err)\n    let body = resp.body\n    if (typeof body === 'string') {\n      try { body = JSON.parse(body) } catch (e) { /* 保留原始字符串 */ }\n    }\n    resolve({ body, statusCode: resp.statusCode, headers: resp.headers || {} })\n  })\n})\n\nconst md5 = (str) => utils.crypto.md5(str)\n\nconst randomGuid = () => {\n  const hex = '0123456789abcdef'\n  let guid = ''\n  for (let i = 0; i < 32; i++) guid += hex[Math.floor(Math.random() * 16)]\n  return guid\n}\n\nconst objToForm = (obj) => Object.keys(obj || {})\n  .map(k => encodeURIComponent(k) + '=' + encodeURIComponent(obj[k]))\n  .join('&')\n\n// ==================== 密钥保险库 ====================\n// 设计约定（勿改逻辑）：脚本正文全部明文可读，只有 API 密钥/Token 不以明文出现，\n// 统一以「XOR(VAULT_SEED) + Base64」形式存放在 KEY_VAULT，运行时由 unlockKey 还原。\n// 注意：该方案用于避免密钥被扫描工具直接命中，属于混淆存储，无法对抗刻意逆向。\nconst VAULT_SEED = 'StellarWave@2026#vault'\nconst B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'\n\nconst b64Decode = (str) => {\n  const clean = String(str || '').replace(/=+$/, '')\n  const bytes = []\n  let bits = 0\n  let acc = 0\n  for (let i = 0; i < clean.length; i++) {\n    const idx = B64_ALPHABET.indexOf(clean.charAt(i))\n    if (idx < 0) continue\n    acc = (acc << 6) | idx\n    bits += 6\n    if (bits >= 8) {\n      bits -= 8\n      bytes.push((acc >> bits) & 0xff)\n    }\n  }\n  return bytes\n}\n\nconst unlockKey = (packed) => {\n  const bytes = b64Decode(packed)\n  let out = ''\n  for (let i = 0; i < bytes.length; i++) {\n    out += String.fromCharCode(bytes[i] ^ VAULT_SEED.charCodeAt(i % VAULT_SEED.length))\n  }\n  return out\n}\n\nconst KEY_VAULT = {\n  wanfeng: 'ZRdXXFhXR29YTwd0BgMFVxFOVBAOTGZEVl1eBRE0BEc=',     // 晚风 API 默认密钥\n  yunmge: 'MgQMQVwHRjRYTlJ0AFVRUxNGAkMPQmsWVQ4NB0M0UkRVcQZTUFUWFQVHXhVgQVVeCgRLbg==', // 云萌阁默认 token\n  miguToken: 'GBsLCQcOOzsOAAA5XUVyBBNEV1tCWn1aXFVBPg==',       // 自建咪咕 H5 v2.4 token\n  miguKoneko: 'GhgKGgkYHSI=',                                   // 固定防爬 header: Koneko\n  miguYnx: 'GhgKGgkYHSI=',                                      // 固定防爬 header: ynx\n  miguDes: 'YURXWiUNHSEEDwo1e0dTWFdPWDwYUyAnKiMjLj0kERMGKVNc',  // 固定防爬 header: des\n  miguWen: 'ZUQHXFhQQTJSE1VwU1VRVEdDV0dZQzVCVQlUUUEyUUQ=',       // 温·咪咕公共接口 key\n  canxiang: 'MBULFAUAHDA+AgorV15tBBNEVw==',                     // 残像 API token\n  miguAppToken: 'a0BdWFxQQmdRR1Z0AgICBhZOVEdYQGZNVlhYJEdjVUdWcAcCBHcXT1JHWUVkNVBZX1VGE1Y3UHYGAwZzFkNVQF9GZ0RTVFtVRWNWRlYBAHYAcBRGV0RbR2RHUlxaJ0VlVkJXBQR0BA8VQVZAXjFlR1MpXidEElJGVnABAAEHETBVRVpGYE1WWlpTQWBXQFZ0AQIEBRBAUkdaQGBAVlxfWEFiUk9WcwQGBAAVQlJGX0JlQFZYX1BBblJPVnkBAAEFEEZRRlxEY0BVXlVZNxYnNFV0AgACABBEUkdfRGBEVl5fVUJiUUZUdgZ0BgEWT1JAWTVnQFNfW1lGE1JEUQUECAZzF0JVTF9GZzJQW1lXRBVVM1BxdHYCBhFGVkxZRmVHJ1UtUkFkIEJQeAJ1AwVnMlYzXkxrRlUtVCNLYFlOI3MCAAQEZUBRR1kyEkRdLipQQhQiQyR4c3ECAg==', // 咪咕官方 listen-url v2.4 设备 token\n  miguAversionid: 'FzJcWFRYSm5YRSR1cwIKdxVCWENUNWoyIVwtJTNnVkJccwsHCgEbNCJGVTAXQycvWlkxYllCJHFwcXNwYE9XMC9BakddKFQlShIlRyR0CwALAho3WTNVMRFCXVxVWEVlWEAhBnYAdgUaRyVDLTYRN1NVVVNKFiVGJ3UFdAsPFEFYNi9MEUxdLyglNxQkM115BAIKcBtPIERURmQxXFRaJ0tjWEFdAXYDCwRiQSBHVUVlNVxeVCAzY1lBXXELCQUBGjU=', // 咪咕官方 listen-url v2.4 aversionid\n}\n\n// ==================== 头部配置解析（用户填写优先，默认值兜底） ====================\nconst currentScript = currentScriptInfo\n  ? currentScriptInfo.rawScript\n  : (typeof document !== 'undefined' ? (document.currentScript ? document.currentScript.textContent : '') : '')\n\nconst parseHeader = (str) => {\n  const comment = /^\\/\\*\\*(?:.|\\n)+?\\*\\//.exec(str)\n  const source = comment ? comment[0] : String(str || '')\n  const result = {}\n  const pairs = [\n    { key: 'tx_cookie', regex: /\\*\\s*@tx_cookie\\s+(.+)/ },\n    { key: 'wy_cookie', regex: /\\*\\s*@wy_cookie\\s+(.+)/ },\n    { key: 'hyw_key', regex: /\\*\\s*@hyw_key\\s+(.+)/ },\n    { key: 'canxiang_token', regex: /\\*\\s*@canxiang_token\\s+(.+)/ },\n    { key: 'wanfeng_key', regex: /\\*\\s*@wanfeng_key\\s+(.+)/ },\n    { key: 'yunmge_token', regex: /\\*\\s*@yunmge_token\\s+(.+)/ },\n    { key: 'apizero_key', regex: /\\*\\s*@apizero_key\\s+(.+)/ },\n    { key: 'migu_wen_key', regex: /\\*\\s*@migu_wen_key\\s+(.+)/ },\n  ]\n  for (const { key, regex } of pairs) {\n    const match = regex.exec(source)\n    const val = match ? match[1].trim() : ''\n    result[key] = (!val || val === 'null') ? '' : val\n  }\n  return result\n}\n\nconst config = parseHeader(currentScript)\n\nconst TX_COOKIE = config.tx_cookie\nconst WY_COOKIE = config.wy_cookie\nconst HAS_TX_COOKIE = !!TX_COOKIE\nconst HAS_WY_COOKIE = !!WY_COOKIE\n\n// 用户密钥优先，内置加密默认值兜底\nconst WANFENG_KEY = config.wanfeng_key || unlockKey(KEY_VAULT.wanfeng)\nconst YUNMGE_TOKEN = config.yunmge_token || unlockKey(KEY_VAULT.yunmge)\nconst APIZERO_KEY = config.apizero_key || ''\nconst MIGU_WEN_KEY = config.migu_wen_key || unlockKey(KEY_VAULT.miguWen)\n\n// 自建咪咕 H5 v2.4：维护者固定接口，带固定防爬 headers，不需要用户填写（v0.0.12 约定）\nconst MIGU_H5V24_BASE = 'http://111.170.163.118:3037/migu/url/h5v2.4'\nconst MIGU_H5V24_TOKEN = unlockKey(KEY_VAULT.miguToken)\nconst MIGU_H5V24_KONEKO = unlockKey(KEY_VAULT.miguKoneko)\nconst MIGU_H5V24_YNX = unlockKey(KEY_VAULT.miguYnx)\nconst MIGU_H5V24_DES = unlockKey(KEY_VAULT.miguDes)\n\n// 咪咕官方 listen-url（2026-11-21 实测接口在线；v2.4 内置设备 token 过期时返回软拒，保留兜底）\nconst MIGU_APP_V24 = 'https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.4'\nconst MIGU_APP_V22 = 'https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.2'\nconst MIGU_APP_TOKEN = unlockKey(KEY_VAULT.miguAppToken)\nconst MIGU_AVERSIONID = unlockKey(KEY_VAULT.miguAversionid)\n\n// 其余密钥（卡密/token 同样只走保险库或用户填写；HYW 内置卡密 2026-11-21 实测 401 失效，\n// 春·雨水起改为 @hyw_key 用户填写，不填写则自动跳过该后端）\nconst HYW_CARD_KEY = config.hyw_key || ''\nconst CANXIANG_TOKEN = config.canxiang_token || unlockKey(KEY_VAULT.canxiang)\nconst HYW_API_BASE = 'http://103.79.184.97'\n\n// ==================== 日志输出系统 ====================\n// 控制台实时输出（桌面端开发者工具 / 移动端日志页可见），同时保留最近 300 条环形缓冲；\n// 在脚本控制台执行 __coconutLog.dump() 导出全部日志，__coconutLog.last(20) 查看最近 20 条。\nconst LOG_BUFFER_MAX = 300\nconst LOG_LEVEL_PAD = { debug: 'DEBUG', info: 'INFO ', warn: 'WARN ', error: 'ERROR' }\nconst logBuffer = []\n\nconst logStamp = () => {\n  const d = new Date()\n  const p2 = (n) => (n < 10 ? '0' + n : '' + n)\n  const p3 = (n) => (n < 10 ? '00' + n : n < 100 ? '0' + n : '' + n)\n  return p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) + '.' + p3(d.getMilliseconds())\n}\n\nconst pushLog = (level, tag, msg) => {\n  const line = '[椰子 ' + logStamp() + ' ' + LOG_LEVEL_PAD[level] + '][' + tag + '] ' + String(msg)\n  logBuffer.push(line)\n  if (logBuffer.length > LOG_BUFFER_MAX) logBuffer.shift()\n  if (level === 'error') console.error(line)\n  else if (level === 'warn') console.warn(line)\n  else console.log(line)\n}\n\nconst Logger = {\n  debug: (tag, msg) => pushLog('debug', tag, msg),\n  info: (tag, msg) => pushLog('info', tag, msg),\n  warn: (tag, msg) => pushLog('warn', tag, msg),\n  error: (tag, msg) => pushLog('error', tag, msg),\n  dump: () => logBuffer.join('\\n'),\n  last: (n) => logBuffer.slice(-(Number(n) || 20)).join('\\n'),\n}\n\nglobalThis.__coconutLog = { dump: Logger.dump, last: Logger.last }\n\n// ==================== 后端失败冷却 ====================\n// 某后端失败后 10 分钟内自动跳过，避免每次播放都重复撞死接口；\n// 若某次取链时该平台全部后端都在冷却中，则忽略冷却照常尝试。\nconst BACKEND_COOLDOWN_MS = 600000\nconst backendCooldown = new Map()\n\nconst cooldownKey = (source, name) => source + '/' + name\n\nconst markBackendFail = (source, name, reason) => {\n  backendCooldown.set(cooldownKey(source, name), { at: Date.now(), reason: String(reason).slice(0, 120) })\n}\n\nconst clearBackendCooldown = (source, name) => {\n  backendCooldown.delete(cooldownKey(source, name))\n}\n\nconst inBackendCooldown = (source, name) => {\n  const hit = backendCooldown.get(cooldownKey(source, name))\n  if (!hit) return false\n  if (Date.now() - hit.at > BACKEND_COOLDOWN_MS) {\n    backendCooldown.delete(cooldownKey(source, name))\n    return false\n  }\n  return true\n}\n\n// ==================== 音质列表（标准 LX + Walnut 移动端扩展档） ====================\n// Walnut 使用 master/atmos_plus/atmos/hires，标准 LX 使用 flac24bit；全部保留，内部统一映射。\nconst MUSIC_QUALITY = {\n  wy: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],\n  kw: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],\n  tx: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],\n  kg: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],\n  mg: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],\n}\nconst MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)\nconst LOWEST_QUALITY = '128k'\n\n// ==================== 各平台音质参数映射 ====================\nconst TX_FILE_CONFIG = {\n  '128k': { s: 'M500', e: '.mp3' },\n  '320k': { s: 'M800', e: '.mp3' },\n  flac: { s: 'F000', e: '.flac' },\n  flac24bit: { s: 'AI00', e: '.flac' },\n}\n\nconst WY_LEVEL_CANDIDATES = {\n  '128k': ['standard'],\n  '320k': ['exhigh'],\n  flac: ['lossless'],\n  flac24bit: ['jymaster', 'hires', 'lossless'],\n}\n\nconst KW_BR_MAP = { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }\nconst KW_APIZERO_Q_MAP = { '128k': 'h', '320k': 'p', flac: 'ff', flac24bit: 'ff' }\n\nconst KG_LEVEL_MAP = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }\n\nconst MG_TONE_FLAG_MAP = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'ZQ' }\n\nconst WY_FISH_BR_MAP = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 }\n\n// ==================== LRU 缓存（15 分钟 / 300 条） ====================\n// 网易等签名 URL 约 20 分钟过期，不能按 6 小时缓存，否则重播会拿到失效链接。\nconst CACHE_TTL_MS = 900000\nconst CACHE_MAX_SIZE = 300\nconst urlCache = new Map()\n\nconst getCachedUrl = (key) => {\n  const entry = urlCache.get(key)\n  if (!entry) return null\n  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {\n    urlCache.delete(key)\n    return null\n  }\n  urlCache.delete(key)\n  urlCache.set(key, entry) // 刷新 LRU 顺序\n  return entry.url\n}\n\nconst setCachedUrl = (key, url) => {\n  if (urlCache.has(key)) urlCache.delete(key)\n  urlCache.set(key, { url, timestamp: Date.now() })\n  if (urlCache.size > CACHE_MAX_SIZE) {\n    const firstKey = urlCache.keys().next().value\n    urlCache.delete(firstKey)\n  }\n}\n\nconst buildCacheKey = (source, songId, quality) => source + '_' + songId + '_' + quality\n\n// ==================== URL 提取与过滤 ====================\nconst normalizeUrl = (url) => (typeof url === 'string' ? url.trim().replace(/\\\\u0026/g, '&') : '')\n\nconst getUrlHost = (url) => {\n  const m = /^https?:\\/\\/([^/\\s?#]+)/i.exec(String(url || ''))\n  return m ? m[1].toLowerCase() : ''\n}\n\n// 通用字段提取：按候选路径依次取首个有效 URL\nconst extractUrl = (d, paths) => {\n  if (!d) return ''\n  for (const path of paths) {\n    let cur = d\n    let ok = true\n    for (const seg of path) {\n      if (cur && typeof cur === 'object' && seg in cur) cur = cur[seg]\n      else { ok = false; break }\n    }\n    if (ok && typeof cur === 'string' && cur.startsWith('http')) return cur\n  }\n  return ''\n}\n\nconst extractAnyPlayableUrl = (d) => extractUrl(d, [\n  ['url'], ['play_url'], ['playUrl'], ['music_url'],\n  ['data'], ['data', 'url'], ['data', 'play_url'], ['data', 'playUrl'], ['data', 'music_url'],\n  ['data', 'data', 'url'], ['data', 'data', 'play_url'],\n  ['result', 'url'], ['result', 'play_url'],\n])\n\n// 酷我部分后端会返回需要 Referer/Cookie 防盗链的地址，LX 播放器无法携带这些头，\n// 这里不做绕过，只识别高风险链接并继续尝试其他后端。\nconst isKuwoHotlinkRiskUrl = (url) => {\n  const u = normalizeUrl(url)\n  const host = getUrlHost(u)\n  if (!host) return true\n  if (host === 'www.kuwo.cn' || host === 'kuwo.cn' || host === 'mobi.kuwo.cn' || host === 'nmobi.kuwo.cn' || host === 'antiserver.kuwo.cn') return true\n  if (u.includes('/url?') || u.includes('/mobi.s') || u.includes('/anti.s')) return true\n  // bitrate$1 为酷我试听片段标记（flac 请求被降级为 0.18MB mp3 试听）\n  if (u.includes('bitrate$1') || u.includes('bitrate$0')) return true\n  if (/防盗链|盗链|forbidden|unauthorized/i.test(u)) return true\n  return false\n}\n\nconst isMiguInvalidUrl = (url) => {\n  const u = normalizeUrl(url)\n  if (!u) return true\n  if (/防盗链|盗链|forbidden|unauthorized|无权限|会员|vip/i.test(u)) return true\n  return false\n}\n\n// QQ 试听片段识别：RS01/RS02 前缀文件为 60 秒试听，不能冒充正曲返回给播放器\nconst isTxTrialUrl = (url) => {\n  const u = normalizeUrl(url)\n  if (!u) return false\n  return /\\/(RS\\d{2})[0-9A-Za-z]+\\.(?:mp3|flac|m4a|aac)/i.test(u)\n}\n\nconst isPlayableUrl = (url, source = '') => {\n  const u = normalizeUrl(url)\n  if (!(u.startsWith('http://') || u.startsWith('https://'))) return false\n  // MF 换源可能跨平台返回 QQ 文件，因此 RS 试听过滤不能只作用于 tx。\n  if (isTxTrialUrl(u)) return false\n  if (source === 'kw' && isKuwoHotlinkRiskUrl(u)) return false\n  if (source === 'mg' && isMiguInvalidUrl(u)) return false\n  return true\n}\n\n// ==================== 网易云官方 EAPI 加密 ====================\nconst aesEncrypt = (data, key, iv, mode) => {\n  if (!version) mode = mode.split('-').pop()\n  return utils.crypto.aesEncrypt(data, mode, key, iv)\n}\n\nconst buf2hex = (buffer) => {\n  if (version) return utils.buffer.bufToString(buffer, 'hex')\n  return [...new Uint8Array(buffer)].map(x => x.toString(16).padStart(2, '0')).join('')\n}\n\nconst wyEapi = (url, object) => {\n  const eapiKey = 'e82ckenh8dichen8'\n  const text = typeof object === 'object' ? JSON.stringify(object) : object\n  const digest = md5('nobody' + url + 'use' + text + 'md5forencrypt')\n  const data = url + '-36cd479b6b5-' + text + '-36cd479b6b5-' + digest\n  return { params: buf2hex(aesEncrypt(data, eapiKey, '', 'aes-128-ecb')).toUpperCase() }\n}\n\n// ==================== gdstudio 通用（网易已验证可用） ====================\n// 公开接口：GET https://music-api.gdstudio.xyz/api.php?types=url&source=netease&id=&br=\n// 2026-11 实测 source 仅支持 netease；其余平台由其他后端兜底。\nconst gdstudioNetease = async (songmid, quality) => {\n  const br = WY_FISH_BR_MAP[quality]\n  if (!br) throw new Error('gdstudio 不支持的音质')\n  const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?types=url&source=netease&id=' + encodeURIComponent(songmid) + '&br=' + br, {\n    method: 'GET', timeout: 5000,\n    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', Accept: 'application/json' },\n  })\n  const url = normalizeUrl(res.body && res.body.url)\n  if (!url.startsWith('http')) throw new Error('gdstudio: 无数据')\n  return url\n}\n\n// ==================== HYWmusic 通用公益接口 ====================\n// 春·雨水：内置卡密已失效（401 卡密不存在），改为 @hyw_key 用户填写；未填写直接快速失败。\nconst getHywUrl = async (source, songId, quality) => {\n  if (!HYW_CARD_KEY) throw new Error('未配置 @hyw_key（HYW 卡密），已跳过')\n  const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=' + source + '&songId=' + encodeURIComponent(songId) + '&quality=' + encodeURIComponent(quality) + '&key=' + encodeURIComponent(HYW_CARD_KEY), {\n    method: 'GET', timeout: 5000,\n    headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },\n  })\n  const d = res.body\n  if (d && d.code === 200) {\n    if (d.url) return d.url\n    if (d.data && d.data.url) return d.data.url\n  }\n  throw new Error('HYWmusic: ' + ((d && (d.message || d.msg)) || '无数据'))\n}\n\n// ==================== MusicFree → LX 适配层 ====================\n// 仅移植各插件 getMediaSource 的请求与字段转换，保持单文件 LX 脚本，不加载远程代码。\nconst contentError = (message) => {\n  const error = new Error(message)\n  error.noCooldown = true\n  return error\n}\n\n// Z 系列 QQ v0.4.1：补齐原插件的数字 songId → songmid/mediaMid 转换。\nconst QQ_META_CACHE = new Map()\nconst resolveQQMeta = async (songmid, musicInfo = {}) => {\n  const input = String(songmid || '').replace(/^tx[_-]/i, '').trim()\n  const nested = musicInfo.meta || {}\n  const directMid = String(musicInfo.songmid || nested.songmid || (!/^\\d+$/.test(input) ? input : '')).replace(/^tx[_-]/i, '').trim()\n  const mediaMid = String(musicInfo.strMediaMid || musicInfo.mediaMid || musicInfo.mediaId || nested.strMediaMid || '').trim()\n  if (directMid && !/^\\d+$/.test(directMid)) return { songmid: directMid, mediaMid }\n\n  const numericId = String(musicInfo.songId || musicInfo.id || nested.songId || nested.id || input).replace(/^tx[_-]/i, '').trim()\n  if (!/^\\d+$/.test(numericId)) throw contentError('QQ: 缺少有效的 songmid 或数字 songId')\n  if (QQ_META_CACHE.has(numericId)) return QQ_META_CACHE.get(numericId)\n  const title = String(musicInfo.name || musicInfo.title || '').trim()\n  if (!title) throw contentError('QQ: 数字 songId 需要歌曲名称用于转换')\n\n  const params = { path: 'search', key: title, pageNo: 1, pageSize: 10, t: 0 }\n  const res = await httpFetch('https://ws.suol.cc/qq/qq_php.php?' + objToForm(params), {\n    method: 'GET', timeout: 4500,\n    headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://y.qq.com/', Accept: 'application/json' },\n  })\n  const data = res.body && res.body.data\n  const rows = data && (data.list || data.songlist || data.songList)\n  if (!res.body || Number(res.body.result) !== 100 || !Array.isArray(rows) || !rows.length) {\n    throw contentError('QQ: 数字 songId 转换无结果')\n  }\n  const matched = rows.find(row => String(row.songid || row.songId || '') === numericId) || rows[0]\n  const result = {\n    songmid: String(matched.songmid || matched.mid || ''),\n    mediaMid: String(matched.strMediaMid || matched.media_mid || (matched.file && matched.file.media_mid) || ''),\n  }\n  if (!result.songmid) throw contentError('QQ: 搜索结果缺少 songmid')\n  Logger.info('tx', '数字ID转换 ' + numericId + ' -> ' + result.songmid + (result.mediaMid ? ' / mediaMid 已获取' : ''))\n  if (QQ_META_CACHE.size >= 200) QQ_META_CACHE.delete(QQ_META_CACHE.keys().next().value)\n  QQ_META_CACHE.set(numericId, result)\n  return result\n}\n\nconst MF_Z_QQ_QUALITY = { '128k': '128', '320k': '320', flac: 'flac', flac24bit: 'flac' }\nconst mfZQQ = async (songmid, quality, musicInfo = {}) => {\n  const type = MF_Z_QQ_QUALITY[quality]\n  if (!type) throw contentError('Z·QQ: 不支持的音质')\n  const meta = await resolveQQMeta(songmid, musicInfo)\n  const params = { path: 'song/url', id: meta.songmid, type }\n  if (meta.mediaMid && meta.mediaMid !== meta.songmid) params.mediaId = meta.mediaMid\n  const res = await httpFetch('https://ws.suol.cc/qq/qq_php.php?' + objToForm(params), {\n    method: 'GET', timeout: 4500,\n    headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://y.qq.com/', Accept: 'application/json' },\n  })\n  const d = res.body\n  const url = d && (typeof d.data === 'string' ? d.data : d.data && d.data.url)\n  if (d && Number(d.result) === 100 && url) return normalizeUrl(url).replace(/^http:\\/\\//, 'https://')\n  throw contentError('Z·QQ: ' + ((d && (d.errMsg || d.message || d.msg)) || '无可用直链'))\n}\n\n// Thomas MF：最高档严格按 Master → Hi-Res → Lossless 尝试。\nconst MF_THOMAS_LEVELS = {\n  '128k': ['standard'],\n  '320k': ['exhigh'],\n  flac: ['lossless'],\n  flac24bit: ['jymaster', 'hires', 'lossless'],\n}\nconst mfThomas = async (source, songId, quality) => {\n  const id = String(songId || '').trim()\n  const levels = MF_THOMAS_LEVELS[quality]\n  if (!id) throw contentError('Thomas: 缺少歌曲 ID')\n  if (!levels) throw contentError('Thomas: 不支持的音质')\n  const endpoint = source === 'kw' ? 'kw.php' : source === 'wy' ? 'wy_song_kw.php' : 'kg_song_kw.php'\n  let lastError = '无可用直链'\n  for (const level of levels) {\n    const query = objToForm({ id, type: 'json', level })\n    const res = await httpFetch('https://musicapi.haitangw.net/music/' + endpoint + '?' + query, {\n      method: 'GET', timeout: 4500,\n      headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\n    })\n    const d = res.body\n    const url = d && d.data && (d.data.url || d.data.music_url)\n    if (!d || Number(d.code) !== 200 || !url || url === 'None') {\n      lastError = (d && (d.msg || d.message)) || lastError\n      continue\n    }\n    // 上游会对不支持的 level 静默降级；M800/M500 等 MP3 不能冒充母带或无损。\n    if ((quality === 'flac' || quality === 'flac24bit') && /\\/(?:M500|M800|C2000|C4000|C6000|O6000)/i.test(url)) {\n      lastError = level + ' 仅返回有损音频'\n      continue\n    }\n    return url\n  }\n  throw contentError('Thomas: ' + lastError)\n}\n\n// ==================== QQ 音乐后端池 ====================\n// vkeys 已实测可返回付费歌曲的 HQ/SQ/臻品全景声，前置以减少 VIP 在空链路上的等待。\n// 最高档使用 14（臻品全景声），16 是 AI 人声消音，绝不能作为高音质使用。\nconst VKEYS_QUALITY = { '128k': '6', '320k': '8', flac: '11', flac24bit: '14' }\nconst getTxLoginInfo = () => {\n  if (!HAS_TX_COOKIE) return { uin: '0', loginType: 0 }\n  const readCookie = (name) => {\n    const match = new RegExp('(?:^|;\\\\s*)' + name + '=([^;]*)').exec(TX_COOKIE)\n    return match ? decodeURIComponent(match[1]) : ''\n  }\n  const rawUin = readCookie('uin') || readCookie('p_uin') || readCookie('wxuin')\n  const uin = rawUin.replace(/\\D/g, '') || '0'\n  const loginType = !readCookie('uin') && !readCookie('p_uin') && readCookie('wxuin') ? 2 : 1\n  return { uin, loginType }\n}\nconst vkeysQQ = async (songmid, quality, musicInfo = {}) => {\n  const q = VKEYS_QUALITY[quality]\n  if (!q) throw contentError('vkeys: 不支持的音质')\n  const meta = await resolveQQMeta(songmid, musicInfo)\n  const params = { mid: meta.songmid, quality: q }\n  if (meta.mediaMid) params.mediaMid = meta.mediaMid\n  const query = objToForm(params)\n  const res = await httpFetch('https://api.vkeys.cn/v2/music/tencent/geturl?' + query, {\n    method: 'GET', timeout: 5000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\n  })\n  const d = res.body\n  if (d && d.code === 200 && d.data && d.data.url) {\n    if (d.data.quality && /消音|伴奏/.test(d.data.quality)) throw contentError('vkeys: 非原曲高音质')\n    if (isTxTrialUrl(d.data.url)) throw contentError('vkeys: 仅试听片段（RS）')\n    return normalizeUrl(d.data.url).replace(/^http:\\/\\//, 'https://')\n  }\n  throw contentError('vkeys: ' + ((d && d.message) || '无数据'))\n}\nconst TX_BACKENDS = [\n  {\n    name: 'vkeys·VIP高音质',\n    fetch: vkeysQQ,\n  },\n  {\n    name: 'QQ官方vkey',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      const fileInfo = TX_FILE_CONFIG[quality]\n      if (!fileInfo) throw contentError('QQ官方vkey: 不支持的音质')\n      // 文件名使用 strMediaMid，songmid 只作为查询参数；登录时 uin 必须与 Cookie 一致。\n      const meta = await resolveQQMeta(songmid, musicInfo)\n      const mediaMid = meta.mediaMid || meta.songmid\n      const file = fileInfo.s + mediaMid + fileInfo.e\n      const loginInfo = getTxLoginInfo()\n      const reqData = {\n        req_0: {\n          module: 'vkey.GetVkeyServer', method: 'CgiGetVkey',\n          param: {\n            filename: [file], guid: randomGuid(), songmid: [meta.songmid], songtype: [0],\n            uin: loginInfo.uin, loginflag: HAS_TX_COOKIE ? 1 : 0, loginType: loginInfo.loginType, platform: '20',\n          },\n        },\n        loginUin: loginInfo.uin,\n        comm: { uin: loginInfo.uin, format: 'json', ct: 24, cv: 0 },\n      }\n      const headers = { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0', Referer: 'https://y.qq.com/' }\n      if (HAS_TX_COOKIE) headers.Cookie = TX_COOKIE\n      const res = await httpFetch('https://u.y.qq.com/cgi-bin/musicu.fcg', { method: 'POST', timeout: 5000, headers, body: JSON.stringify(reqData) })\n      const d = res.body\n      if (d && d.req_0 && d.req_0.data && d.req_0.data.midurlinfo && d.req_0.data.midurlinfo[0] && d.req_0.data.midurlinfo[0].purl) {\n        const sip = (d.req_0.data.sip && d.req_0.data.sip.length) ? d.req_0.data.sip : ['https://dl.stream.qqmusic.qq.com/']\n        const full = sip[Math.floor(Math.random() * sip.length)] + d.req_0.data.midurlinfo[0].purl\n        if (isTxTrialUrl(full)) throw contentError('QQ官方vkey: 仅试听片段（RS），配置 @tx_cookie 可按账号权限获取')\n        return normalizeUrl(full).replace(/^http:\\/\\//, 'https://')\n      }\n      throw contentError('QQ官方vkey: 无数据')\n    },\n  },\n  {\n    name: 'MF·Z QQ',\n    fetch: mfZQQ,\n  },\n  {\n    name: 'HYWmusic',\n    fetch: async (songmid, quality) => getHywUrl('tx', songmid, quality),\n  },\n]\n\n// ==================== 网易云后端池 ====================\nconst WY_BACKENDS = [\n  {\n    name: 'MF·Thomas 网易母带',\n    fetch: async (songmid, quality) => mfThomas('wy', songmid, quality),\n  },\n  {\n    name: '网易云官方',\n    fetch: async (songmid, quality) => {\n      const levels = WY_LEVEL_CANDIDATES[quality] || ['standard']\n      const eapiUrl = '/api/song/enhance/player/url/v1'\n      let cookieValue = 'os=pc; appver=; osver=; deviceId=pyncm!'\n      if (HAS_WY_COOKIE) cookieValue = WY_COOKIE + '; ' + cookieValue\n      let lastError = '无数据'\n      for (const level of levels) {\n        const payload = { ids: [Number(songmid)], level, encodeType: 'flac', immerseType: 'c51' }\n        const encrypted = wyEapi(eapiUrl, payload)\n        const res = await httpFetch('https://interface3.music.163.com/eapi/song/enhance/player/url/v1', {\n          method: 'POST', timeout: 5000,\n          headers: {\n            'Content-Type': 'application/x-www-form-urlencoded',\n            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36 Chrome/91.0.4472.164 NeteaseMusicDesktop/2.10.2.200154',\n            Referer: 'https://music.163.com/',\n            Cookie: cookieValue,\n          },\n          body: 'params=' + encrypted.params,\n        })\n        const d = res.body\n        const song = d && d.data && d.data[0]\n        if (song && song.url && !song.freeTrialInfo) return song.url\n        lastError = song && song.freeTrialInfo ? 'VIP歌曲仅试听（配置 @wy_cookie 后按账号权限获取）' : level + ' 无数据'\n      }\n      throw contentError('网易云官方: ' + lastError)\n    },\n  },\n  {\n    name: 'gdstudio网易',\n    fetch: async (songmid, quality) => gdstudioNetease(songmid, quality),\n  },\n  {\n    name: 'ikun网易云',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      const songId = (musicInfo.hash != null) ? musicInfo.hash : songmid\n      const res = await httpFetch('https://c.wwwweb.top/music/url', {\n        method: 'POST', timeout: 5000,\n        headers: { 'Content-Type': 'application/json', 'User-Agent': 'lx-music-request/2.9.0' },\n        body: JSON.stringify({ source: 'wy', musicId: songId, quality }),\n        follow_max: 5,\n      })\n      const d = res.body\n      if (!d || isNaN(Number(d.code))) throw new Error('ikun网易云: 未知错误')\n      if (d.code === 200 && d.url) return d.url\n      if (d.code === 403) throw new Error('ikun网易云: 鉴权失败')\n      if (d.code === 429) throw new Error('ikun网易云: 请求过速')\n      throw new Error('ikun网易云: ' + (d.message || '获取URL失败'))\n    },\n  },\n  {\n    name: '残像WY',\n    fetch: async (songmid, quality) => {\n      const res = await httpFetch('https://api.canxiang.cn/api/wyymusic?token=' + encodeURIComponent(CANXIANG_TOKEN) + '&type=' + encodeURIComponent(quality) + '&id=' + encodeURIComponent(songmid), {\n        method: 'GET', timeout: 4500, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\n      })\n      const url = extractAnyPlayableUrl(res.body)\n      if (url) return url\n      throw new Error('残像WY: 无数据')\n    },\n  },\n  {\n    name: 'HYWmusic',\n    fetch: async (songmid, quality) => getHywUrl('wy', songmid, quality),\n  },\n]\n\n// ==================== 酷我后端池 ====================\n// 排序策略（春·惊蛰）：实测支持 320k/FLAC 的 MF·Thomas 前置，手机版/官方/ikun\n// 随后，需 API/Token 的极数/云萌阁/HYW 放最后；已下线接口不进入兜底链。\nconst getKwKeyword = (musicInfo = {}, songmid = '') => {\n  const name = musicInfo.name || musicInfo.songName || musicInfo.title || ''\n  const singer = musicInfo.singer || musicInfo.artist || musicInfo.author || ''\n  return ((name + ' ' + singer).trim()) || String(songmid || '')\n}\n\nconst getKwRid = (musicInfo = {}, songmid = '') => {\n  const rid = musicInfo.rid || musicInfo.musicrid || musicInfo.songmid || musicInfo.id || musicInfo.hash || songmid || ''\n  return String(rid).replace(/^MUSIC_/, '').trim()\n}\n\nconst KW_BACKENDS = [\n  {\n    name: 'MF·Thomas 酷我',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      const rid = getKwRid(musicInfo, songmid)\n      if (!rid) throw contentError('Thomas 酷我: 缺少 rid')\n      return mfThomas('kw', rid, quality)\n    },\n  },\n  {\n    name: '酷我手机版',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      const br = KW_BR_MAP[quality]\n      if (!br) throw new Error('酷我手机版: 不支持的音质')\n      const rid = getKwRid(musicInfo, songmid)\n      if (!rid) throw new Error('酷我手机版: 缺少 rid')\n      const res = await httpFetch('https://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_4.3.0.8_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid=' + encodeURIComponent(rid) + '&br=' + br, {\n        method: 'GET', timeout: 5000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\n      })\n      const d = res.body\n      if (d && d.code === 200 && d.data && d.data.url) return d.data.url\n      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl\n      throw new Error('酷我手机版: 无数据')\n    },\n  },\n  {\n    name: '酷我官方',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      const br = KW_BR_MAP[quality]\n      if (!br) throw new Error('酷我官方: 不支持的音质')\n      const rid = getKwRid(musicInfo, songmid)\n      if (!rid) throw new Error('酷我官方: 缺少 rid')\n      const res = await httpFetch('https://mobi.kuwo.cn/mobi.s?f=web&rid=' + encodeURIComponent(rid) + '&br=' + br + '&source=jiakong&type=convert_url_with_sign&surl=1', {\n        method: 'GET', timeout: 5000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\n      })\n      const d = res.body\n      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl\n      if (d && d.code === 200 && d.data && d.data.url) return d.data.url\n      throw new Error('酷我官方: 无数据')\n    },\n  },\n  {\n    name: 'ikun酷我',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      const songId = getKwRid(musicInfo, songmid)\n      if (!songId) throw new Error('ikun酷我: 缺少 rid')\n      const res = await httpFetch('https://c.wwwweb.top/music/url', {\n        method: 'POST', timeout: 5000,\n        headers: { 'Content-Type': 'application/json', 'User-Agent': 'lx-music-request/2.9.0' },\n        body: JSON.stringify({ source: 'kw', musicId: songId, quality }),\n      })\n      const d = res.body\n      if (d && d.code === 200 && d.url && !isKuwoHotlinkRiskUrl(d.url)) return d.url\n      throw new Error('ikun酷我: ' + ((d && (d.message || d.msg)) || '无数据'))\n    },\n  },\n  {\n    name: '极数本源酷我',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      const q = KW_APIZERO_Q_MAP[quality]\n      if (!q) throw new Error('极数本源酷我: 不支持的音质')\n      const keyword = getKwKeyword(musicInfo, songmid)\n      if (!keyword) throw new Error('极数本源酷我: 缺少关键词')\n      const headers = { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' }\n      if (APIZERO_KEY) headers['X-Api-Key'] = APIZERO_KEY\n      let musicId = String(musicInfo.rid || musicInfo.musicrid || '').replace(/^MUSIC_/, '').trim()\n      if (!musicId || !/^\\d+$/.test(musicId)) {\n        const searchUrl = 'https://apione.apibyte.cn/kwmusic?action=search&type=music&page=0&size=5&quality=' + encodeURIComponent(q) + '&keyword=' + encodeURIComponent(keyword)\n        const searchRes = await httpFetch(searchUrl, { method: 'GET', timeout: 5000, headers })\n        const rows = (searchRes.body && Array.isArray(searchRes.body.data)) ? searchRes.body.data : []\n        musicId = (rows[0] && (rows[0].rid || rows[0].music_id || rows[0].id)) || ''\n      }\n      if (!musicId) throw new Error('极数本源酷我: 缺少 music_id')\n      const res = await httpFetch('https://apione.apibyte.cn/kwmusic?action=music_url&music_id=' + encodeURIComponent(musicId) + '&quality=' + encodeURIComponent(q), {\n        method: 'GET', timeout: 5000, headers,\n      })\n      const play = extractAnyPlayableUrl(res.body)\n      if (play && !isKuwoHotlinkRiskUrl(play)) return play\n      throw new Error('极数本源酷我: 无可用直链')\n    },\n  },\n  {\n    name: '云萌阁酷我',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      if (!YUNMGE_TOKEN) throw new Error('云萌阁酷我: 未配置 token')\n      const keyword = getKwKeyword(musicInfo, songmid)\n      if (!keyword) throw new Error('云萌阁酷我: 缺少歌曲名')\n      const res = await httpFetch('https://api.yunmge.com/api/song_kuwo?token=' + encodeURIComponent(YUNMGE_TOKEN) + '&name=' + encodeURIComponent(keyword) + '&n=1&num=10', {\n        method: 'GET', timeout: 5000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\n      })\n      const d = res.body\n      const list = (d && d.data && d.data.all_bitrates) || (d && d.all_bitrates) || []\n      const prefer = quality === '128k' ? [128, '128', '128kmp3']\n        : quality === '320k' ? [320, '320', '320kmp3', 128, '128kmp3']\n          : [128, '128', '128kmp3', 320, '320kmp3', 2000, 'flac']\n      let picked = ''\n      if (Array.isArray(list)) {\n        for (const p of prefer) {\n          const item = list.find(x => x && (x.bitrate === p || x.label === p) && x.play_url)\n          if (item) { picked = item.play_url; break }\n        }\n        if (!picked) {\n          const first = list.find(x => x && x.play_url)\n          if (first) picked = first.play_url\n        }\n      }\n      const play = picked || extractAnyPlayableUrl(d)\n      if (play && !isKuwoHotlinkRiskUrl(play)) return play\n      throw new Error('云萌阁酷我: ' + ((d && d.msg) || '无可用直链'))\n    },\n  },\n  {\n    name: 'HYWmusic',\n    fetch: async (songmid, quality) => getHywUrl('kw', songmid, quality),\n  },\n]\n\n// ==================== 酷狗后端池 ====================\n// 酷狗 v5 签名直连（gateway.kugou.com/v5/url，2026-11-21 实测免费歌曲返回直链）\nconst KG_V5_SIGN_A = 'OIlwieks28dk2k092lksi2UIkp'\nconst KG_V5_KEY_SEED = '57ae12eb6890223e355ccfcb74edf70d'\n\nconst sortedParams = (obj, sep) => {\n  const keys = Object.keys(obj).sort()\n  return keys.map((k, i) => k + '=' + obj[k] + (i !== keys.length - 1 ? sep : '')).join('')\n}\n\nconst kgV5Url = async (hash, albumId, albumAudioId, quality) => {\n  const qMap = { '128k': '128', '320k': '320', flac: 'flac', flac24bit: 'high' }\n  const normalizedHash = String(hash || '').toLowerCase()\n  const mid = randomGuid()\n  const appid = '1005'\n  const userid = '0'\n  // Thomas MF 修正版：key 必须混入 appid / mid / userid，旧版只签 hash 会被上游拒绝。\n  const key = md5(normalizedHash + KG_V5_KEY_SEED + appid + mid + userid)\n  const params = {\n    quality: qMap[quality] || '128', hash: normalizedHash, mid, appid, userid, key,\n    album_id: albumId || '0', album_audio_id: albumAudioId || '0',\n    clienttime: Math.floor(Date.now() / 1000), token: '', area_code: 1, module: '',\n    ssa_flag: 'is_fromtrack', clientver: '12029', vipType: 6, ptype: 0,\n    auth: '', mtype: 0, behavior: 'play', pid: 2, dfid: '-', pidversion: 3001,\n    secret: randomGuid(),\n  }\n  const signature = md5(KG_V5_SIGN_A + sortedParams(params, '') + KG_V5_SIGN_A)\n  const api = 'https://gateway.kugou.com/v5/url?' + sortedParams(params, '&') + '&signature=' + signature\n  const res = await httpFetch(api, {\n    method: 'GET', timeout: 4500,\n    headers: {\n      'User-Agent': 'Android800-AndroidPhone-12029-56-0-starlive-ctnet(13)',\n      'KG-THash': '595ff94', 'KG-FAKE': userid, 'KG-Rec': '1', 'KG-RC': '1',\n      'x-router': 'tracker.kugou.com',\n    },\n  })\n  const d = res.body\n  if (d && d.status === 1 && Array.isArray(d.url) && d.url[0]) return d.url[0]\n  if (d && d.status === 2) throw contentError('酷狗v5: 需要会员/付费（无登录态仅试听）')\n  throw new Error('酷狗v5: ' + ((d && (d.err_code || d.status)) || '无数据'))\n}\n\nconst KG_BACKENDS = [\n  {\n    name: 'MF·Thomas 酷狗',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      const hash = musicInfo.hash || musicInfo.songmid || songmid\n      if (!hash) throw contentError('Thomas 酷狗: 缺少 hash')\n      return mfThomas('kg', hash, quality)\n    },\n  },\n  {\n    name: '酷狗v5签名',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      const hash = musicInfo.hash || musicInfo.songmid || songmid\n      if (!hash) throw new Error('酷狗v5: 缺少 hash')\n      return kgV5Url(\n        hash,\n        musicInfo.albumId || musicInfo.album_id || '',\n        musicInfo.albumAudioId || musicInfo.album_audio_id || '',\n        quality,\n      )\n    },\n  },\n  {\n    name: '酷狗官方',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      const hash = musicInfo.hash || musicInfo.songmid || songmid\n      if (!hash) throw new Error('酷狗官方: 缺少 hash')\n      const albumId = musicInfo.albumId || ''\n      const mid = randomGuid()\n      const res = await httpFetch('https://wwwapi.kugou.com/yy/index.php?r=play/getdata&hash=' + encodeURIComponent(hash) + '&dfid=-&appid=1014&platid=4&album_id=' + encodeURIComponent(albumId) + '&ctype=51&mid=' + mid + '&clientver=10000', {\n        method: 'GET', timeout: 5000,\n        headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://www.kugou.com/', Cookie: 'kg_mid=' + mid },\n      })\n      const d = res.body\n      if (d && d.status === 1 && d.data && d.data.play_backup_url) return d.data.play_backup_url\n      if (d && d.status === 1 && d.data && d.data.play_url) return d.data.play_url\n      throw new Error('酷狗官方: 无数据')\n    },\n  },\n  {\n    name: 'HYWmusic',\n    fetch: async (songmid, quality) => getHywUrl('kg', songmid, quality),\n  },\n]\n\n// ==================== 咪咕后端池 ====================\n// 排序策略（春·惊蛰）：实测可用的 MF 咪咕 PC / 温·咪咕前置；旧官方 v2.2、直接源、\n// 自建 H5/v2.4 依次兜底，需要用户 key 的 HYW 放最后。\nconst extractMiguUrl = (d) => extractUrl(d, [\n  ['url'], ['playUrl'], ['play_url'],\n  ['data'], ['data', 'url'], ['data', 'playUrl'], ['data', 'play_url'],\n  ['data', 'data', 'url'], ['data', 'data', 'playUrl'],\n  ['data', 'walkmanInfo', 'playUrl'], ['walkmanInfo', 'playUrl'],\n  ['result', 'url'], ['result', 'playUrl'],\n])\n\nconst getMiguContentIds = (musicInfo = {}, fallback = '') => {\n  const contentId = musicInfo.contentId || musicInfo.content_id || musicInfo.contentid || musicInfo.songId || musicInfo.songid || musicInfo.id || fallback\n  const copyrightId = musicInfo.copyrightId || musicInfo.copyright_id || musicInfo.copyrightid || musicInfo.songmid || musicInfo.hash || fallback\n  return { contentId: String(contentId || '').trim(), copyrightId: String(copyrightId || '').trim() }\n}\n\n// LX 的咪咕 musicInfo 通常只带 copyrightId（songmid），没有真实 contentId；\n// 而自建 H5 v2.4 接口的 contentId 必须是真实值，否则上游 500。\n// 这里用咪咕公开搜索接口按「歌名 + 歌手」匹配，解析出真实 contentId/copyrightId 并缓存。\nconst MIGU_ID_CACHE_TTL_MS = 21600000 // 6 小时\nconst miguIdCache = new Map()\n\nconst fetchMiguSearch = async (keyword) => {\n  const url = 'https://app.c.nf.migu.cn/MIGUM2.0/v1.0/content/search_all.do?text='\n    + encodeURIComponent(keyword)\n    + '&pageNo=1&pageSize=10&searchSwitch=' + encodeURIComponent('{\"song\":1}')\n  const res = await httpFetch(url, {\n    method: 'GET', timeout: 5000,\n    headers: {\n      'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36',\n      Accept: 'application/json',\n      Referer: 'https://m.music.migu.cn/',\n    },\n  })\n  const d = res.body\n  const rows = (d && d.songResultData && d.songResultData.result) || []\n  return Array.isArray(rows) ? rows : []\n}\n\nconst normalizeCn = (s) => String(s || '').toLowerCase().replace(/\\s+/g, '').replace(/[(（].*?[)）]/g, '')\n\nconst resolveMiguIds = async (musicInfo = {}, songmid = '') => {\n  const cacheKey = 'mgid_' + songmid\n  const cached = miguIdCache.get(cacheKey)\n  if (cached && Date.now() - cached.timestamp < MIGU_ID_CACHE_TTL_MS) return cached.ids\n\n  // 已同时具备真实 contentId 与 copyrightId 时直接使用，不再额外搜索。\n  const supplied = getMiguContentIds(musicInfo, songmid)\n  const hasSuppliedContentId = !!(musicInfo.contentId || musicInfo.content_id || musicInfo.contentid)\n  if (hasSuppliedContentId && supplied.contentId && supplied.copyrightId) {\n    miguIdCache.set(cacheKey, { ids: supplied, timestamp: Date.now() })\n    return supplied\n  }\n\n  // 先按歌名+歌手匹配，再按歌名匹配\n  const name = musicInfo.name || musicInfo.songName || musicInfo.title || ''\n  const singer = musicInfo.singer || musicInfo.artist || musicInfo.author || ''\n  const candidates = []\n  if (name && singer) candidates.push((name + ' ' + singer).trim())\n  if (name) candidates.push(name)\n\n  const normName = normalizeCn(name)\n  const normSinger = normalizeCn(singer)\n  for (const keyword of candidates) {\n    let rows = []\n    try { rows = await fetchMiguSearch(keyword) } catch (e) { rows = [] }\n    let hit = null\n    for (const row of rows) {\n      if (!row || !row.contentId || !row.copyrightId) continue\n      const rowName = normalizeCn(row.name)\n      const rowSinger = normalizeCn((row.singers || []).map(x => x && x.name).join(','))\n      const nameOk = normName ? (rowName === normName || rowName.indexOf(normName) >= 0) : true\n      const singerOk = normSinger ? rowSinger.indexOf(normSinger) >= 0 : true\n      if (nameOk && singerOk) { hit = row; break }\n    }\n    if (!hit) continue\n    const ids = { contentId: String(hit.contentId).trim(), copyrightId: String(hit.copyrightId).trim() }\n    miguIdCache.set(cacheKey, { ids, timestamp: Date.now() })\n    return ids\n  }\n\n  // 搜索无结果：回退到 musicInfo 自带字段（若有真实 contentId 则可用）\n  const guess = getMiguContentIds(musicInfo, songmid)\n  const hasRealContentId = !!(musicInfo.contentId || musicInfo.content_id || musicInfo.contentid)\n  if (hasRealContentId && guess.contentId && guess.copyrightId) {\n    miguIdCache.set(cacheKey, { ids: guess, timestamp: Date.now() })\n    return guess\n  }\n  throw new Error('咪咕搜索解析: 未匹配到歌曲（' + String(name || songmid || '').slice(0, 40) + '）')\n}\n\nconst miguFetchH5v24 = async (ids, toneFlag) => {\n  const api = MIGU_H5V24_BASE\n    + '?token=' + encodeURIComponent(MIGU_H5V24_TOKEN)\n    + '&contentId=' + encodeURIComponent(ids.contentId)\n    + '&copyrightId=' + encodeURIComponent(ids.copyrightId)\n    + '&toneFlag=' + encodeURIComponent(toneFlag)\n  const res = await httpFetch(api, {\n    method: 'GET', timeout: 4000,\n    headers: {\n      'User-Agent': 'Mozilla/5.0 (Linux; Android)',\n      Koneko: MIGU_H5V24_KONEKO,\n      ynx: MIGU_H5V24_YNX,\n      des: MIGU_H5V24_DES,\n      Accept: 'application/json',\n    },\n  })\n  const d = res.body\n  const play = extractMiguUrl(d)\n  if (play && !isMiguInvalidUrl(play)) return play\n  throw new Error('自建咪咕H5v2.4: ' + ((d && (d.msg || d.message)) || '无可用直链'))\n}\n\n// 咪咕官方 listen-url v2.4：songId 用 copyrightId（resourceType=E），返回 data[0].url\nconst miguAppV24 = async (copyrightId, toneFlag) => {\n  const api = MIGU_APP_V24 + '?netType=01&resourceType=E&songId=' + encodeURIComponent(copyrightId) + '&toneFlag=' + encodeURIComponent(toneFlag)\n  const res = await httpFetch(api, {\n    method: 'GET', timeout: 5000,\n    headers: {\n      channel: '014000D',\n      token: MIGU_APP_TOKEN,\n      aversionid: MIGU_AVERSIONID,\n      'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36',\n    },\n  })\n  const d = res.body\n  const list = (d && d.data) || []\n  const url = (Array.isArray(list) ? list[0] : list) && (Array.isArray(list) ? list[0].url : list.url)\n  const play = normalizeUrl(url || '')\n  if (play && !isMiguInvalidUrl(play)) return play\n  throw new Error('咪咕官方v2.4: ' + ((d && d.info) || '无可用直链'))\n}\n\n// 咪咕官方 listen-url v2.2：轻头（channel+uid），返回 data.url\nconst miguAppV22 = async (copyrightId, toneFlag) => {\n  const api = MIGU_APP_V22 + '?netType=01&resourceType=E&songId=' + encodeURIComponent(copyrightId) + '&toneFlag=' + encodeURIComponent(toneFlag)\n  const res = await httpFetch(api, {\n    method: 'GET', timeout: 5000,\n    headers: { channel: '0146951', uid: '0', 'User-Agent': 'Mozilla/5.0 (Linux; Android 12)' },\n  })\n  const d = res.body\n  let play = normalizeUrl((d && d.data && (d.data.url || d.data.playUrl)) || '')\n  if (play.startsWith('//')) play = 'https:' + play\n  if (play && !isMiguInvalidUrl(play)) return play\n  throw new Error('咪咕官方v2.2: ' + ((d && d.info) || '无可用直链'))\n}\n\n// Domdkw/MusicFree-migu：先取公开 PQ，再按原插件规则替换音质目录和扩展名。\nconst MIGU_MF_QUALITY = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'ZQ24' }\nconst MIGU_MF_PATH = {\n  LQ: encodeURI('全曲试听/Mp3_64_22_16'),\n  PQ: encodeURI('标清高清/MP3_128_16_Stero'),\n  HQ: encodeURI('标清高清/MP3_320_16_Stero'),\n  SQ: encodeURI('歌曲下载/flac'),\n  ZQ24: encodeURI('歌曲下载/flac_24bit'),\n}\nconst MIGU_MF_EXT = { LQ: '.mp3', PQ: '.mp3', HQ: '.mp3', SQ: '.flac', ZQ24: '.flac' }\n\nconst convertMiguQualityUrl = (url, quality) => {\n  const target = MIGU_MF_QUALITY[quality]\n  if (!target) throw contentError('咪咕PC: 不支持的音质')\n  const clean = normalizeUrl(url).split('?')[0]\n  const from = Object.keys(MIGU_MF_PATH).find(key => clean.includes(MIGU_MF_PATH[key]))\n  if (!from) throw contentError('咪咕PC: 无法识别音质目录')\n  let converted = clean.replace(MIGU_MF_PATH[from], MIGU_MF_PATH[target])\n  const fromExt = MIGU_MF_EXT[from]\n  if (fromExt && converted.toLowerCase().endsWith(fromExt)) {\n    converted = converted.slice(0, -fromExt.length) + MIGU_MF_EXT[target]\n  }\n  return converted\n}\n\nconst miguPcV1 = async (songmid, quality, musicInfo = {}) => {\n  const ids = await resolveMiguIds(musicInfo, songmid)\n  const query = objToForm({\n    contentId: ids.contentId, copyrightId: ids.copyrightId,\n    resourceType: String(musicInfo.resourceType || musicInfo.resource_type || '2'), toneFlag: 'PQ',\n  })\n  const res = await httpFetch('https://app.c.vip.migu.cn/MIGUM3.0/strategy/pc/listen/v1.0?' + query, {\n    method: 'GET', timeout: 4500,\n    headers: { Channel: '014X031', 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\n  })\n  const d = res.body\n  if (d && String(d.code) === '000000' && d.data && d.data.url) {\n    return convertMiguQualityUrl(d.data.url, quality)\n  }\n  throw contentError('咪咕PC: ' + ((d && d.info) || '无可用直链'))\n}\n\n// 温·咪咕 MF（101.200.224.166/musicfree/wmg.js）：搜索补全 ID 后取真实 contentId。\nconst miguWen = async (songmid, quality, musicInfo = {}) => {\n  if (!MIGU_WEN_KEY) throw contentError('温·咪咕: 未配置 @migu_wen_key')\n  const ids = await resolveMiguIds(musicInfo, songmid)\n  const toneFlag = quality === '320k' ? 'HQ' : (quality === 'flac' || quality === 'flac24bit') ? 'SQ' : 'PQ'\n  const query = objToForm({\n    key: MIGU_WEN_KEY, action: 'musicSource', id: ids.contentId,\n    copyright_id: ids.copyrightId, resource_type: '2', quality: toneFlag,\n  })\n  const res = await httpFetch('http://101.200.224.166/musicfree/index.php?' + query, {\n    method: 'GET', timeout: 4500,\n    headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\n  })\n  const d = res.body\n  if (d && d.url) return d.url\n  throw contentError('温·咪咕: ' + ((d && (d.message || d.msg || d.error)) || '无可用直链'))\n}\n\nconst MG_BACKENDS = [\n  {\n    name: 'MF·咪咕 PC',\n    fetch: miguPcV1,\n  },\n  {\n    name: 'MF·温 咪咕',\n    fetch: miguWen,\n  },\n  {\n    name: '咪咕官方v2.2',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      const ids = getMiguContentIds(musicInfo, songmid)\n      const copyrightId = ids.copyrightId || songmid\n      if (!copyrightId) throw new Error('咪咕官方v2.2: 缺少 copyrightId')\n      return miguAppV22(copyrightId, MG_TONE_FLAG_MAP[quality] || 'PQ')\n    },\n  },\n  {\n    name: 'Migu直接源',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      const level = MG_TONE_FLAG_MAP[quality] || 'PQ'\n      const ids = getMiguContentIds(musicInfo, songmid)\n      const copyrightId = ids.copyrightId || songmid\n      const res = await httpFetch('https://music.migu.cn/v3/api/music/audioPlayer/getPlayInfo?copyrightId=' + encodeURIComponent(copyrightId) + '&type=1&level=' + level, {\n        method: 'GET', timeout: 5000,\n        headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://music.migu.cn/' },\n      })\n      const d = res.body\n      const play = extractMiguUrl(d)\n      if (play && !isMiguInvalidUrl(play)) return play\n      throw new Error('Migu直接源: 无数据')\n    },\n  },\n  {\n    name: 'Migu API',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      const qualityParam = MG_TONE_FLAG_MAP[quality] || 'PQ'\n      const ids = getMiguContentIds(musicInfo, songmid)\n      const copyrightId = ids.copyrightId || songmid\n      const res = await httpFetch('https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.2?copyrightId=' + encodeURIComponent(copyrightId) + '&quality=' + qualityParam, {\n        method: 'GET', timeout: 5000,\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', Referer: 'https://app.c.nf.migu.cn/' },\n      })\n      const d = res.body\n      const play = extractMiguUrl(d)\n      if (play && !isMiguInvalidUrl(play)) return play\n      throw new Error('Migu API: ' + ((d && (d.info || d.msg)) || '无数据'))\n    },\n  },\n  {\n    name: '自建咪咕H5v2.4',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      if (!MIGU_H5V24_BASE || !MIGU_H5V24_TOKEN) throw new Error('自建咪咕H5v2.4: 未配置接口')\n      const toneFlag = MG_TONE_FLAG_MAP[quality] || 'PQ'\n      // 优先用 musicInfo 自带的真实 contentId；失败则走搜索解析兜底\n      const guess = getMiguContentIds(musicInfo, songmid)\n      const hasRealContentId = !!(musicInfo.contentId || musicInfo.content_id || musicInfo.contentid)\n      if (hasRealContentId && guess.contentId && guess.copyrightId) {\n        try { return await miguFetchH5v24(guess, toneFlag) } catch (e) { /* 落入搜索解析兜底 */ }\n      }\n      const ids = await resolveMiguIds(musicInfo, songmid)\n      return miguFetchH5v24(ids, toneFlag)\n    },\n  },\n  {\n    name: '咪咕官方v2.4',\n    fetch: async (songmid, quality, musicInfo = {}) => {\n      const ids = getMiguContentIds(musicInfo, songmid)\n      const copyrightId = ids.copyrightId || songmid\n      if (!copyrightId) throw new Error('咪咕官方v2.4: 缺少 copyrightId')\n      return miguAppV24(copyrightId, MG_TONE_FLAG_MAP[quality] || 'PQ')\n    },\n  },\n  {\n    name: 'HYWmusic',\n    fetch: async (songmid, quality) => getHywUrl('mg', songmid, quality),\n  },\n]\n\n// ==================== 统一音源注册表 ====================\n// 平台名称、音质和后端在同一处注册，事件处理与初始化不再各自维护映射。\nconst SOURCE_CONFIG = {\n  wy: { name: '网易云音乐', qualitys: MUSIC_QUALITY.wy, backends: WY_BACKENDS },\n  kw: { name: '酷我音乐', qualitys: MUSIC_QUALITY.kw, backends: KW_BACKENDS },\n  tx: { name: 'QQ音乐', qualitys: MUSIC_QUALITY.tx, backends: TX_BACKENDS },\n  kg: { name: '酷狗音乐', qualitys: MUSIC_QUALITY.kg, backends: KG_BACKENDS },\n  mg: { name: '咪咕音乐', qualitys: MUSIC_QUALITY.mg, backends: MG_BACKENDS },\n}\n\n// ==================== 歌曲 ID 提取与音质候选 ====================\nconst getSongIdBySource = (source, musicInfo = {}) => {\n  if (source === 'kw') return getKwRid(musicInfo)\n  if (source === 'kg') return musicInfo.hash || musicInfo.songmid || musicInfo.id || musicInfo.albumAudioId || ''\n  if (source === 'mg') return musicInfo.copyrightId || musicInfo.copyright_id || musicInfo.contentId || musicInfo.songmid || musicInfo.id || musicInfo.hash || ''\n  if (source === 'tx') return musicInfo.songmid || musicInfo.mediaMid || musicInfo.strMediaMid || musicInfo.id || musicInfo.hash || ''\n  if (source === 'wy') return musicInfo.hash || musicInfo.songmid || musicInfo.id || '' // LX 网易源 hash 即数字 id\n  return musicInfo.hash || musicInfo.songmid || musicInfo.id || ''\n}\n\nconst uniq = (arr) => {\n  const list = []\n  for (const item of arr) {\n    if (item && !list.includes(item)) list.push(item)\n  }\n  return list\n}\n\n// 从请求档位逐级向下回退，避免 flac 不可用时直接跳到 128k；故障路由在同一请求内\n// 不会重复消耗后续音质的预算，内容缺失/无权限则允许继续降级。\nconst QUALITY_ORDER = ['flac24bit', 'flac', '320k', '128k']\nconst WALNUT_QUALITY_ALIAS = { master: 'flac24bit', atmos_plus: 'flac24bit', atmos: 'flac24bit', hires: 'flac24bit' }\nconst getQualityCandidates = (source, requestedQuality) => {\n  const supported = MUSIC_QUALITY[source] || [LOWEST_QUALITY]\n  const normalized = WALNUT_QUALITY_ALIAS[requestedQuality] || requestedQuality\n  const requested = supported.includes(normalized) ? normalized : LOWEST_QUALITY\n  const start = QUALITY_ORDER.indexOf(requested)\n  const candidates = uniq(QUALITY_ORDER.slice(start < 0 ? QUALITY_ORDER.length - 1 : start))\n    .filter(q => supported.includes(q))\n  return candidates.length ? candidates : [LOWEST_QUALITY]\n}\n\n// ==================== 核心请求（日志 + 冷却 + 时间预算 + 顺序兜底） ====================\n// 调度策略：顺序兜底 + 路由级冷却 + 单后端硬超时 + 逐级降音质。\n// 网络/协议故障才冷却；歌曲不存在、未配置、无权限等内容错误不影响其他歌曲。\n// Walnut 主流程默认 8 秒超时，留 1 秒给脚本桥接与播放器，避免 URL 已生成却被客户端取消。\nconst REQUEST_BUDGET_MS = 7000\nconst MIN_ATTEMPT_BUDGET_MS = 1200\nconst BACKEND_TIMEOUT_MS = 4500\nconst CONTENT_ERROR_PATTERN = /缺少|不支持|未配置|会员|付费|试听|无权限|无数据|歌曲下线|未匹配|暂无音源|鉴权失败|无可用直链/\n\nconst shouldCooldown = (error) => {\n  const reason = (error && error.message) || String(error)\n  return !(error && error.noCooldown) && !CONTENT_ERROR_PATTERN.test(reason)\n}\n\nconst withTimeout = (promise, timeout, name) => new Promise((resolve, reject) => {\n  const timer = setTimeout(() => reject(new Error(name + ': 后端硬超时')), timeout)\n  Promise.resolve(promise).then((value) => {\n    clearTimeout(timer)\n    resolve(value)\n  }, (error) => {\n    clearTimeout(timer)\n    reject(error)\n  })\n})\n\nconst handleGetMusicUrl = async (source, musicInfo = {}, quality = LOWEST_QUALITY) => {\n  const t0 = Date.now()\n  let songId = getSongIdBySource(source, musicInfo)\n  if (!songId && source === 'mg') {\n    // 咪咕兜底：musicInfo 缺少 ID 时允许纯搜索解析（按歌名+歌手）\n    const name = musicInfo.name || musicInfo.songName || musicInfo.title || ''\n    const singer = musicInfo.singer || musicInfo.artist || musicInfo.author || ''\n    if ((name + singer).trim()) songId = 'search:' + name + ' ' + singer\n  }\n  if (!songId) {\n    Logger.error(source, '无法获取歌曲ID（musicInfo 缺少 id/hash/rid/copyrightId 等字段）')\n    throw new Error('无法获取歌曲ID')\n  }\n\n  const sourceConfig = SOURCE_CONFIG[source]\n  const backends = sourceConfig && sourceConfig.backends\n  if (!backends || !backends.length) {\n    Logger.error(source, '未知音源或没有可用后端: ' + source)\n    throw new Error('未知音源或没有可用后端: ' + source)\n  }\n\n  const qualityCandidates = getQualityCandidates(source, quality)\n  const deadline = t0 + REQUEST_BUDGET_MS\n\n  // 失败冷却：跳过近期失败过的后端；若该平台全部后端都在冷却中则照常尝试\n  const cooling = backends.filter(b => inBackendCooldown(source, b.name))\n  const hot = backends.filter(b => !inBackendCooldown(source, b.name))\n  const tryList = hot.length ? hot : backends\n  if (cooling.length && hot.length) {\n    Logger.info(source, '冷却跳过 ' + cooling.length + ' 个后端: ' + cooling.map(b => b.name).join(', '))\n  }\n  Logger.info(source, '取链开始 songId=' + songId + ' 请求音质=' + quality\n    + ' 候选音质=' + qualityCandidates.join('/')\n    + ' 后端=' + tryList.length + '/' + backends.length\n    + (hot.length ? '' : '（全部冷却中，忽略冷却照常尝试）'))\n\n  const errors = []\n  const attemptedQualities = []\n  const failedRoutes = new Set()\n  let budgetExhausted = false\n\n  outer:\n  for (const targetQuality of qualityCandidates) {\n    attemptedQualities.push(targetQuality)\n    const cacheKey = buildCacheKey(source, songId, targetQuality)\n    const cached = getCachedUrl(cacheKey)\n    if (cached) {\n      Logger.info(source, '缓存命中 ' + songId + ' ' + targetQuality + '（总耗时 ' + (Date.now() - t0) + 'ms）')\n      return cached\n    }\n\n    for (const backend of tryList) {\n      const routeKey = cooldownKey(source, backend.name)\n      // 网络故障已在本次请求中确认，后续音质不再重复撞击同一路由。\n      if (failedRoutes.has(routeKey)) continue\n      const remaining = deadline - Date.now()\n      if (remaining < MIN_ATTEMPT_BUDGET_MS) {\n        budgetExhausted = true\n        Logger.warn(source, '时间预算用尽（' + REQUEST_BUDGET_MS + 'ms），停止后续尝试')\n        break outer\n      }\n      const at = Date.now()\n      try {\n        const url = await withTimeout(\n          backend.fetch(songId, targetQuality, musicInfo),\n          Math.min(BACKEND_TIMEOUT_MS, remaining),\n          backend.name,\n        )\n        const ms = Date.now() - at\n        if (isPlayableUrl(url, source)) {\n          const clean = normalizeUrl(url)\n          setCachedUrl(cacheKey, clean)\n          clearBackendCooldown(source, backend.name)\n          Logger.info(source, backend.name + ' 成功 ' + targetQuality + ' ' + ms + 'ms -> ' + clean.slice(0, 80))\n          Logger.info(source, '取链完成 总耗时 ' + (Date.now() - t0) + 'ms（后端 ' + backend.name + '，音质 ' + targetQuality + '）')\n          return clean\n        }\n        markBackendFail(source, backend.name, '返回无效URL')\n        failedRoutes.add(routeKey)\n        Logger.warn(source, backend.name + ' 返回无效URL ' + ms + 'ms（冷却 ' + Math.round(BACKEND_COOLDOWN_MS / 60000) + ' 分钟）')\n        errors.push(targetQuality + ' ' + backend.name + ': 返回无效URL')\n      } catch (e) {\n        const ms = Date.now() - at\n        const reason = (e && e.message) || String(e)\n        const cool = shouldCooldown(e)\n        if (cool) {\n          markBackendFail(source, backend.name, reason)\n          failedRoutes.add(routeKey)\n        }\n        Logger.warn(source, backend.name + ' 失败 ' + ms + 'ms ' + reason + (cool ? '' : '（内容错误，不冷却）'))\n        errors.push(targetQuality + ' ' + backend.name + ': ' + reason)\n      }\n    }\n  }\n\n  const head = budgetExhausted\n    ? '时间预算用尽，部分后端未及尝试（耗时 ' + (Date.now() - t0) + 'ms，已尝试音质：' + attemptedQualities.join(', ') + '）'\n    : '所有后端均失败（耗时 ' + (Date.now() - t0) + 'ms，已尝试音质：' + attemptedQualities.join(', ') + '）'\n  const summary = head + '\\n' + errors.join('\\n')\n  Logger.error(source, '取链失败 ' + songId + ' —— ' + summary.replace(/\\n/g, ' | '))\n  throw new Error(summary)\n}\n\n// ==================== 事件注册 ====================\non(EVENT_NAMES.request, ({ action, source, info }) => {\n  switch (action) {\n    case 'musicUrl':\n      return handleGetMusicUrl(source, info.musicInfo, info.type)\n        .then(url => Promise.resolve(url))\n        .catch(err => Promise.reject(err))\n    default:\n      return Promise.reject(new Error('action not support: ' + action))\n  }\n})\n\n// ==================== 初始化 ====================\nconst musicSources = {}\nMUSIC_SOURCE.forEach((item) => {\n  const source = SOURCE_CONFIG[item]\n  musicSources[item] = {\n    name: source.name,\n    type: 'music',\n    actions: ['musicUrl'],\n    qualitys: source.qualitys,\n  }\n})\n\nsend(EVENT_NAMES.inited, { openDevTools: false, sources: musicSources })\n\n// 启动日志（同时写入环形缓冲，可用 __coconutLog.dump() 导出）\nLogger.info('INIT', '椰子音源 春·清明 已加载完成 (' + (env || 'unknown') + (version ? '，LX ' + version : '') + ')')\nLogger.info('INIT', '平台顺序: ' + MUSIC_SOURCE.join(' -> '))\nLogger.info('INIT', '后端数: ' + MUSIC_SOURCE.map(key => SOURCE_CONFIG[key].name + '=' + SOURCE_CONFIG[key].backends.length).join(' | '))\nLogger.info('INIT', '兜底策略: MF/LX 顺序兜底 + 路由冷却 ' + Math.round(BACKEND_COOLDOWN_MS / 60000) + ' 分钟 + 单后端 ' + BACKEND_TIMEOUT_MS + 'ms + 总预算 ' + REQUEST_BUDGET_MS + 'ms')\nLogger.info('INIT', '可选配置: @tx_cookie ' + (HAS_TX_COOKIE ? '已填写' : '未填')\n  + ' | @wy_cookie ' + (HAS_WY_COOKIE ? '已填写' : '未填')\n  + ' | @hyw_key ' + (HYW_CARD_KEY ? '已填写' : '未填')\n  + ' | @canxiang_token ' + (config.canxiang_token ? '已填写' : '使用内置')\n  + ' | @wanfeng_key/@yunmge_token/@apizero_key ' + ((config.wanfeng_key || config.yunmge_token || config.apizero_key) ? '部分已填' : '未填（用内置默认值）')\n  + ' | @migu_wen_key ' + (config.migu_wen_key ? '已填写' : '使用公共默认值'))\n";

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
            console.warn("[椰子音源-网易云音乐] LX 音源初始化失败:", e && e.message);
        });
    }
    return __lxBootPromise;
}

module.exports = {
    platform: "椰子音源-网易云音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/lx2musicfree/%E6%A4%B0%E5%AD%90%E9%9F%B3%E6%BA%90/%E7%BD%91%E6%98%93%E4%BA%91%E9%9F%B3%E4%B9%90/index.js",
    description: "网易云音乐 · LX 音源「椰子音源」移植(搜索=官方接口,取源=LX脚本)",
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
