/**
 * 杰翔聚合音源-网易云音乐 v0.0.1
 * 由 lx2musicfree 生成:2026-12-15
 * LX 音源:杰翔聚合音源 v2.3.0 作者:https://qm.qq.com/cgi-bin/qm/qr?k=dEBGYbmu1lIRp7bAgHFim0W1uDsYl9v5&jump_from=webapi&authKey=fmTG96MhfqDQ5KARA/OvnuWAigCAloClvYhtSiEQd0jQneXmGons54BwlAh1+bUi
 * 搜索:网易云音乐官方接口;取源:LX 脚本(杰翔聚合音源)
 */
"use strict";

var LX_SCRIPT = "/*!\r\n * @name 杰翔聚合音源\r\n * @description 全平台支持flac，wy，qq，kw，kg支持母带\r\n * @version 2.3.0\r\n * @author https://qm.qq.com/cgi-bin/qm/qr?k=dEBGYbmu1lIRp7bAgHFim0W1uDsYl9v5&jump_from=webapi&authKey=fmTG96MhfqDQ5KARA/OvnuWAigCAloClvYhtSiEQd0jQneXmGons54BwlAh1+bUi\r\n * @homepage https://github.com/haonanren118/jiexiang-Music-Source\r\n * @license MIT\r\n * @update 2026-09-13\r\n * @changelog\r\n    1.修复wy音源\r\n    2.新增QQ越权\r\n */\r\n\r\n\r\nconst { EVENT_NAMES, request, on, send, utils, env, version, currentScriptInfo } = globalThis.lx\r\n\r\n// ==================== 解析头部注解 ====================\r\n\r\nconst currentScript = currentScriptInfo\r\n  ? currentScriptInfo.rawScript\r\n  : (typeof document !== 'undefined' ? document.currentScript?.textContent || '' : '')\r\n\r\nconst parseHeader = (str) => {\r\n  const comment = /^\\/\\*!(?:.|\\n)+?\\*\\//.exec(str)?.[0]\r\n  if (!comment) return {}\r\n  const result = {}\r\n  const pairs = [\r\n    { key: 'tx_cookie', regex: /\\*\\s*@tx_cookie\\s+(.+)/ },\r\n    { key: 'wy_cookie', regex: /\\*\\s*@wy_cookie\\s+(.+)/ },\r\n  ]\r\n  for (const { key, regex } of pairs) {\r\n    const match = regex.exec(comment)\r\n    const val = match?.[1]?.trim()\r\n    result[key] = (!val || val === 'null') ? '' : val\r\n  }\r\n  return result\r\n}\r\n\r\nconst config = parseHeader(currentScript)\r\nconst TX_COOKIE = config.tx_cookie\r\nconst WY_COOKIE = config.wy_cookie\r\nconst HAS_TX_COOKIE = !!TX_COOKIE\r\nconst HAS_WY_COOKIE = !!WY_COOKIE\r\n\r\n// ==================== 音质列表（参照ikun音源格式） ====================\r\n\r\nconst MUSIC_QUALITY = JSON.parse(HAS_TX_COOKIE && HAS_WY_COOKIE\r\n  ? '{\"tx\":[\"128k\",\"320k\",\"flac\",\"flac24bit\",\"hires\",\"atmos\",\"atmos_plus\",\"master\"],\"wy\":[\"128k\",\"320k\",\"flac\",\"flac24bit\",\"hires\",\"atmos\",\"master\"],\"kw\":[\"128k\",\"192k\",\"320k\",\"flac\",\"flac24bit\"],\"kg\":[\"128k\",\"320k\",\"flac\",\"hires\",\"atmos\",\"master\"],\"mg\":[\"128k\",\"320k\",\"flac\"]}'\r\n  : HAS_TX_COOKIE\r\n    ? '{\"tx\":[\"128k\",\"320k\",\"flac\",\"flac24bit\",\"hires\",\"atmos\",\"atmos_plus\",\"master\"],\"wy\":[\"128k\",\"320k\",\"flac\"],\"kw\":[\"128k\",\"192k\",\"320k\",\"flac\",\"flac24bit\"],\"kg\":[\"128k\",\"320k\",\"flac\",\"hires\",\"atmos\",\"master\"],\"mg\":[\"128k\",\"320k\",\"flac\"]}'\r\n    : HAS_WY_COOKIE\r\n      ? '{\"tx\":[\"128k\",\"320k\",\"flac\"],\"wy\":[\"128k\",\"320k\",\"flac\",\"flac24bit\",\"hires\",\"atmos\",\"master\"],\"kw\":[\"128k\",\"192k\",\"320k\",\"flac\",\"flac24bit\"],\"kg\":[\"128k\",\"320k\",\"flac\",\"hires\",\"atmos\",\"master\"],\"mg\":[\"128k\",\"320k\",\"flac\"]}'\r\n      : '{\"tx\":[\"128k\",\"320k\",\"flac\"],\"wy\":[\"128k\",\"320k\",\"flac\"],\"kw\":[\"128k\",\"192k\",\"320k\",\"flac\",\"flac24bit\"],\"kg\":[\"128k\",\"320k\",\"flac\",\"hires\",\"atmos\",\"master\"],\"mg\":[\"128k\",\"320k\",\"flac\"]}'\r\n)\r\n\r\nconst MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)\r\n\r\n// ==================== 工具函数 ====================\r\n\r\nconst httpFetch = (url, options = { method: 'GET' }) => new Promise((resolve, reject) => {\r\n  request(url, options, (err, resp) => {\r\n    if (err) return reject(err)\r\n    let body = resp.body\r\n    if (typeof body === 'string') {\r\n      const trimmed = body.trim()\r\n      if (trimmed.startsWith('{') || trimmed.startsWith('[') || trimmed.startsWith('\"')) {\r\n        try { body = JSON.parse(trimmed) } catch (e) {}\r\n      }\r\n    }\r\n    resolve({ body, statusCode: resp.statusCode, headers: resp.headers || {} })\r\n  })\r\n})\r\n\r\nconst md5 = (str) => utils.crypto.md5(str)\r\n\r\nconst randomGuid = () => {\r\n  const hex = '0123456789abcdef'\r\n  let guid = ''\r\n  for (let i = 0; i < 32; i++) guid += hex[Math.floor(Math.random() * 16)]\r\n  return guid\r\n}\r\n\r\nconst aesEncrypt = (data, key, iv, mode) => {\r\n  if (!version) mode = mode.split('-').pop()\r\n  return utils.crypto.aesEncrypt(data, mode, key, iv)\r\n}\r\n\r\nconst buf2hex = (buffer) => {\r\n  return version\r\n    ? utils.buffer.bufToString(buffer, 'hex')\r\n    : [...new Uint8Array(buffer)].map(x => x.toString(16).padStart(2, '0')).join('')\r\n}\r\n\r\nconst wyEapi = (url, object) => {\r\n  const eapiKey = 'e82ckenh8dichen8'\r\n  const text = typeof object === 'object' ? JSON.stringify(object) : object\r\n  const digest = md5('nobody' + url + 'use' + text + 'md5forencrypt')\r\n  const data = url + '-36cd479b6b5-' + text + '-36cd479b6b5-' + digest\r\n  return { params: buf2hex(aesEncrypt(data, eapiKey, '', 'aes-128-ecb')).toUpperCase() }\r\n}\r\n\r\nconst objToForm = (obj) => Object.keys(obj).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(obj[k])).join('&')\r\n\r\nconst extractUrl = (obj, paths) => {\r\n  for (const path of paths) {\r\n    let val = obj\r\n    for (const key of path) {\r\n      if (val == null) { val = undefined; break }\r\n      val = val[key]\r\n    }\r\n    if (Array.isArray(val)) val = val[0]\r\n    if (typeof val === 'string' && (val.startsWith('http://') || val.startsWith('https://'))) return val\r\n    if (typeof val === 'string' && val.startsWith('//')) return 'https:' + val\r\n  }\r\n  return ''\r\n}\r\n\r\nconst cleanUrl = (url) => {\r\n  if (!url) return ''\r\n  const s = String(url).replace(/\\\\?u0026/gi, '&').replace(/\\\\&/g, '&').replace(/\\$/g, '&')\r\n  const idx = s.indexOf('?')\r\n  return idx > 0 ? s.substring(0, idx) : s\r\n}\r\n\r\n// ==================== 通用音质转Level工具 ====================\r\n\r\nconst qualityToLevel = (quality) => {\r\n  const map = {\r\n    '128k': 'standard',\r\n    '192k': 'standard',\r\n    '320k': 'exhigh',\r\n    'flac': 'lossless',\r\n    'flac24bit': 'lossless',\r\n    'hires': 'lossless',\r\n    'atmos': 'lossless',\r\n    'atmos_plus': 'lossless',\r\n    'master': 'lossless',\r\n  }\r\n  return map[quality] || 'standard'\r\n}\r\n\r\n// ==================== SHA256 工具（用于 Hello World API 签名） ====================\r\n\r\nconst sha256 = (function() {\r\n  var HEX_CHARS = '0123456789abcdef'.split('');\r\n  function Sha256() {\r\n    this.blocks = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];\r\n    this.h0 = 0x6a09e667;\r\n    this.h1 = 0xbb67ae85;\r\n    this.h2 = 0x3c6ef372;\r\n    this.h3 = 0xa54ff53a;\r\n    this.h4 = 0x510e527f;\r\n    this.h5 = 0x9b05688c;\r\n    this.h6 = 0x1f83d9ab;\r\n    this.h7 = 0x5be0cd19;\r\n    this.block = this.start = this.bytes = this.hBytes = 0;\r\n    this.finalized = this.hashed = false;\r\n    this.first = true;\r\n  }\r\n  Sha256.prototype.update = function(message) {\r\n    if (this.finalized) return;\r\n    var notString = typeof message !== 'string';\r\n    var blocks = this.blocks;\r\n    for (var i = 0; i < message.length; i++) {\r\n      if (this.hashed) {\r\n        this.hashed = false;\r\n        blocks[0] = this.block;\r\n        blocks[16] = blocks[1] = blocks[2] = blocks[3] = blocks[4] = blocks[5] = blocks[6] = blocks[7] = blocks[8] = blocks[9] = blocks[10] = blocks[11] = blocks[12] = blocks[13] = blocks[14] = blocks[15] = 0;\r\n      }\r\n      var code = notString ? message[i] : message.charCodeAt(i);\r\n      blocks[this.start >> 2] |= code << (24 - (this.start % 4) * 8);\r\n      this.start++;\r\n      if (this.start === 64) {\r\n        this.block = blocks[16];\r\n        this.start = 0;\r\n        this.hash();\r\n        this.hashed = true;\r\n      }\r\n    }\r\n    this.bytes += message.length;\r\n    if (this.bytes > 4294967295) {\r\n      this.hBytes += this.bytes / 4294967296 << 0;\r\n      this.bytes = this.bytes % 4294967296;\r\n    }\r\n    return this;\r\n  };\r\n  Sha256.prototype.finalize = function() {\r\n    if (this.finalized) return;\r\n    this.finalized = true;\r\n    var blocks = this.blocks;\r\n    var i = this.start;\r\n    blocks[16] = this.block;\r\n    blocks[i >> 2] |= 0x80 << (24 - (i % 4) * 8);\r\n    this.block = blocks[16];\r\n    if (i >= 56) {\r\n      if (!this.hashed) this.hash();\r\n      blocks[0] = this.block;\r\n      blocks[16] = blocks[1] = blocks[2] = blocks[3] = blocks[4] = blocks[5] = blocks[6] = blocks[7] = blocks[8] = blocks[9] = blocks[10] = blocks[11] = blocks[12] = blocks[13] = blocks[14] = blocks[15] = 0;\r\n    }\r\n    blocks[14] = this.hBytes << 3 | this.bytes >>> 29;\r\n    blocks[15] = this.bytes << 3;\r\n    this.hash();\r\n  };\r\n  Sha256.prototype.hash = function() {\r\n    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];\r\n    var a = this.h0, b = this.h1, c = this.h2, d = this.h3, e = this.h4, f = this.h5, g = this.h6, h = this.h7, blocks = this.blocks;\r\n    for (var j = 0; j < 64; j++) {\r\n      if (j >= 16) {\r\n        var w0 = blocks[j - 15];\r\n        var w1 = blocks[j - 2];\r\n        var s0 = ((w0 >>> 7) | (w0 << 25)) ^ ((w0 >>> 18) | (w0 << 14)) ^ (w0 >>> 3);\r\n        var s1 = ((w1 >>> 17) | (w1 << 15)) ^ ((w1 >>> 19) | (w1 << 13)) ^ (w1 >>> 10);\r\n        blocks[j] = blocks[j - 16] + s0 + blocks[j - 7] + s1;\r\n      }\r\n      var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));\r\n      var ch = (e & f) ^ ((~e) & g);\r\n      var temp1 = h + S1 + ch + K[j] + (blocks[j] >>> 0);\r\n      var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));\r\n      var maj = (a & b) ^ (a & c) ^ (b & c);\r\n      var temp2 = S0 + maj;\r\n      h = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;\r\n    }\r\n    this.h0 = (this.h0 + a) >>> 0;\r\n    this.h1 = (this.h1 + b) >>> 0;\r\n    this.h2 = (this.h2 + c) >>> 0;\r\n    this.h3 = (this.h3 + d) >>> 0;\r\n    this.h4 = (this.h4 + e) >>> 0;\r\n    this.h5 = (this.h5 + f) >>> 0;\r\n    this.h6 = (this.h6 + g) >>> 0;\r\n    this.h7 = (this.h7 + h) >>> 0;\r\n  };\r\n  Sha256.prototype.hex = function() {\r\n    this.finalize();\r\n    var h0 = this.h0, h1 = this.h1, h2 = this.h2, h3 = this.h3, h4 = this.h4, h5 = this.h5, h6 = this.h6, h7 = this.h7;\r\n    return HEX_CHARS[(h0 >> 28) & 0x0F] + HEX_CHARS[(h0 >> 24) & 0x0F] + HEX_CHARS[(h0 >> 20) & 0x0F] + HEX_CHARS[(h0 >> 16) & 0x0F] + HEX_CHARS[(h0 >> 12) & 0x0F] + HEX_CHARS[(h0 >> 8) & 0x0F] + HEX_CHARS[(h0 >> 4) & 0x0F] + HEX_CHARS[h0 & 0x0F] + HEX_CHARS[(h1 >> 28) & 0x0F] + HEX_CHARS[(h1 >> 24) & 0x0F] + HEX_CHARS[(h1 >> 20) & 0x0F] + HEX_CHARS[(h1 >> 16) & 0x0F] + HEX_CHARS[(h1 >> 12) & 0x0F] + HEX_CHARS[(h1 >> 8) & 0x0F] + HEX_CHARS[(h1 >> 4) & 0x0F] + HEX_CHARS[h1 & 0x0F] + HEX_CHARS[(h2 >> 28) & 0x0F] + HEX_CHARS[(h2 >> 24) & 0x0F] + HEX_CHARS[(h2 >> 20) & 0x0F] + HEX_CHARS[(h2 >> 16) & 0x0F] + HEX_CHARS[(h2 >> 12) & 0x0F] + HEX_CHARS[(h2 >> 8) & 0x0F] + HEX_CHARS[(h2 >> 4) & 0x0F] + HEX_CHARS[h2 & 0x0F] + HEX_CHARS[(h3 >> 28) & 0x0F] + HEX_CHARS[(h3 >> 24) & 0x0F] + HEX_CHARS[(h3 >> 20) & 0x0F] + HEX_CHARS[(h3 >> 16) & 0x0F] + HEX_CHARS[(h3 >> 12) & 0x0F] + HEX_CHARS[(h3 >> 8) & 0x0F] + HEX_CHARS[(h3 >> 4) & 0x0F] + HEX_CHARS[h3 & 0x0F] + HEX_CHARS[(h4 >> 28) & 0x0F] + HEX_CHARS[(h4 >> 24) & 0x0F] + HEX_CHARS[(h4 >> 20) & 0x0F] + HEX_CHARS[(h4 >> 16) & 0x0F] + HEX_CHARS[(h4 >> 12) & 0x0F] + HEX_CHARS[(h4 >> 8) & 0x0F] + HEX_CHARS[(h4 >> 4) & 0x0F] + HEX_CHARS[h4 & 0x0F] + HEX_CHARS[(h5 >> 28) & 0x0F] + HEX_CHARS[(h5 >> 24) & 0x0F] + HEX_CHARS[(h5 >> 20) & 0x0F] + HEX_CHARS[(h5 >> 16) & 0x0F] + HEX_CHARS[(h5 >> 12) & 0x0F] + HEX_CHARS[(h5 >> 8) & 0x0F] + HEX_CHARS[(h5 >> 4) & 0x0F] + HEX_CHARS[h5 & 0x0F] + HEX_CHARS[(h6 >> 28) & 0x0F] + HEX_CHARS[(h6 >> 24) & 0x0F] + HEX_CHARS[(h6 >> 20) & 0x0F] + HEX_CHARS[(h6 >> 16) & 0x0F] + HEX_CHARS[(h6 >> 12) & 0x0F] + HEX_CHARS[(h6 >> 8) & 0x0F] + HEX_CHARS[(h6 >> 4) & 0x0F] + HEX_CHARS[h6 & 0x0F] + HEX_CHARS[(h7 >> 28) & 0x0F] + HEX_CHARS[(h7 >> 24) & 0x0F] + HEX_CHARS[(h7 >> 20) & 0x0F] + HEX_CHARS[(h7 >> 16) & 0x0F] + HEX_CHARS[(h7 >> 12) & 0x0F] + HEX_CHARS[(h7 >> 8) & 0x0F] + HEX_CHARS[(h7 >> 4) & 0x0F] + HEX_CHARS[h7 & 0x0F];\r\n  };\r\n  return function(message) {\r\n    return new Sha256().update(message).hex();\r\n  };\r\n})();\r\n\r\nconst HELLO_WORLD_API_KEY = 'lxmusic';\r\nconst HELLO_WORLD_SECRET_KEY = 'JaJ?a7Nwk_Fgj?2o:znAkst';\r\nconst HELLO_WORLD_SCRIPT_MD5 = '1888f9865338afe6d5534b35171c61a4';\r\nconst HELLO_WORLD_API_URL = 'https://88.lxmusic.xn--fiqs8s';\r\n\r\nconst helloWorldSign = (requestPath) => sha256(requestPath + HELLO_WORLD_SCRIPT_MD5 + HELLO_WORLD_SECRET_KEY);\r\n\r\nconst HYW_API_BASE = 'http://103.79.184.97';\r\nconst HYW_CARD_KEY = 'MOLAN-BAIJI';\r\n\r\n// ==================== QQ 音乐音质文件映射 ====================\r\n\r\nconst TX_FILE_CONFIG = {\r\n  '128k': { s: 'M500', e: '.mp3', br: '128k' },\r\n  '320k': { s: 'M800', e: '.mp3', br: '320k' },\r\n  flac: { s: 'F000', e: '.flac', br: 'flac' },\r\n  flac24bit: { s: 'AI00', e: '.flac', br: 'flac24bit' },\r\n  hires: { s: 'AI00', e: '.flac', br: 'hires' },\r\n  atmos: { s: 'AI00', e: '.flac', br: 'atmos' },\r\n  atmos_plus: { s: 'AI00', e: '.flac', br: 'atmos' },\r\n  master: { s: 'AI00', e: '.flac', br: 'master' },\r\n}\r\n\r\n// ==================== 网易云音质映射 ====================\r\n\r\nconst WY_LEVEL_MAP = {\r\n  '128k': 'standard',\r\n  '320k': 'exhigh',\r\n  flac: 'lossless',\r\n  flac24bit: 'hires',\r\n  hires: 'hires',\r\n  atmos: 'sky',\r\n  master: 'jymaster',\r\n}\r\n\r\nconst WY_BR_MAP = {\r\n  '128k': 128000,\r\n  '320k': 320000,\r\n  flac: 999000,\r\n  flac24bit: 999000,\r\n  hires: 999001,\r\n  atmos: 999002,\r\n  master: 999003,\r\n}\r\n\r\n// ==================== 酷我音质Level映射（笒鬼鬼等专用） ====================\r\n\r\nconst KW_LEVEL_MAP = {\r\n  '128k': '128k',\r\n  '192k': '128k',\r\n  '320k': '320k',\r\n  flac: 'lossless',\r\n  flac24bit: 'lossless',\r\n}\r\n\r\n// ==================== 酷狗音质Level映射（长青SVIP音源二改版专用） ====================\r\n\r\nconst KG_LEVEL_MAP = {\r\n  '128k': 'standard',\r\n  '192k': 'standard',\r\n  '320k': 'exhigh',\r\n  flac: 'lossless',\r\n  flac24bit: 'hires',\r\n  hires: 'hires',\r\n  atmos: 'atmos',\r\n  atmos_plus: 'atmos',\r\n  master: 'clear',\r\n}\r\n\r\n// ==================== 酷我流媒体音质Level映射（175.27.166.236:8928 专用） ====================\r\n\r\nconst KW_STREAM_LEVEL_MAP = {\r\n  '128k': '128k',\r\n  '192k': '128k',\r\n  '320k': '320k',\r\n  flac: 'flac',\r\n  flac24bit: 'flac',\r\n  hires: 'hires',\r\n  atmos: 'atmos',\r\n  atmos_plus: 'atmos_plus',\r\n  master: 'master',\r\n}\r\n\r\n// ==================== Fish API 签名工具 ====================\r\n\r\nconst FISH_DOMAIN = 'music.gdstudio.xyz'\r\nconst FISH_VERSION = '20260510'\r\n\r\nconst fishSign = async (secret) => {\r\n  const timeRes = await httpFetch('https://' + FISH_DOMAIN + '/time', { method: 'GET', timeout: 10000 })\r\n  const timeStr = String(Number(timeRes.body) || Date.now()).slice(0, 9)\r\n  const signInput = FISH_DOMAIN + '|' + FISH_VERSION + '|' + timeStr + '|' + secret\r\n  return md5(signInput).slice(-8).toUpperCase()\r\n}\r\n\r\nconst fishPost = async (params, secret) => {\r\n  const sign = await fishSign(secret)\r\n  params.s = sign\r\n  const body = objToForm(params)\r\n  const res = await httpFetch('https://' + FISH_DOMAIN + '/api.php', {\r\n    method: 'POST',\r\n    timeout: 15000,\r\n    headers: {\r\n      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',\r\n      Origin: 'https://' + FISH_DOMAIN,\r\n      Referer: 'https://' + FISH_DOMAIN + '/',\r\n      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',\r\n      'X-Requested-With': 'XMLHttpRequest',\r\n    },\r\n    body: body,\r\n  })\r\n  return res.body\r\n}\r\n\r\n// ==================== 新增后端函数（取自星澜聚合音源 v3.1.1.1） ====================\r\n\r\n// -------- QQ越权（3重策略） --------\r\nconst getQQExploit = async (songId, quality, musicInfo) => {\r\n  const songmid = songId || musicInfo?.songmid || musicInfo?.id\r\n  if (!songmid) throw new Error('QQ越权: 缺少 songmid')\r\n  const mediaMid = musicInfo?.mediaMid || musicInfo?.strMediaMid || musicInfo?.media_mid || ''\r\n  const prefixMap = { '128k':'M500','192k':'M800','320k':'M800','flac':'F000','flac24bit':'RS01','hires':'RS01','atmos':'atmosphere','atmos_plus':'atmosphere','master':'AIM00' }\r\n  const prefix = prefixMap[quality] || 'M800'\r\n  const extMap = { 'M500':'mp3','M800':'mp3','F000':'flac','RS01':'flac','AIM00':'mflac','atmosphere':'flac' }\r\n  const ext = extMap[prefix] || 'mp3'\r\n  const midForFile = mediaMid || songmid\r\n  const qqKey = '1984LZXvCR'\r\n  const qqUin = '1234567890'\r\n  const pgv_pvid = Math.floor(Math.random() * 10000000000).toString()\r\n  const qqCookie = `qm_keyst=${qqKey}; uin=o${qqUin}; pgv_pvid=${pgv_pvid}; qqmusic_key=${qqKey}; qqmusic_uin=o${qqUin}; psrf_qqaccess_token=${qqKey}; ts_uid=${pgv_pvid}; psi=${pgv_pvid}`\r\n\r\n  // 策略A: ut.y.qq.com GetEVkey\r\n  const filename = `${prefix}${midForFile}.${ext}`\r\n  const bodyA = {\r\n    comm: { ct: 19, cv: 0, guid: pgv_pvid, tmeAppID: 'qqmusic', qq: qqUin },\r\n    hot: { method: 'CgiGetHotVkey', module: 'music.vkey.GetEVkey', param: { filename: [filename], songmid: [songmid] } },\r\n    ekey: { method: 'GetEkey', module: 'music.vkey.GetEVkey', param: { finfo: [{ filename, mid: midForFile || '0' }] } }\r\n  }\r\n  try {\r\n    const resp = await httpFetch('https://ut.y.qq.com/cgi-bin/musicu.fcg', {\r\n      method: 'POST', timeout: 8000,\r\n      headers: { 'Content-Type': 'application/json', 'Referer': 'https://y.qq.com/', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 'Cookie': qqCookie },\r\n      body: JSON.stringify(bodyA)\r\n    })\r\n    const d = resp.body\r\n    if (d?.hot?.data?.urls?.[0]?.purl) {\r\n      return 'https://dl.stream.qqmusic.qq.com/' + d.hot.data.urls[0].purl\r\n    }\r\n  } catch (e) {}\r\n\r\n  // 策略B: u.y.qq.com platform=23\r\n  const variants = [\r\n    { name: '双songmid', filename: `${prefix}${songmid}${songmid}.${ext}`, uin: qqUin, loginflag: 1 },\r\n    { name: '单songmid', filename: `${prefix}${songmid}.${ext}`, uin: qqUin, loginflag: 1 },\r\n    { name: '双空uin', filename: `${prefix}${songmid}${songmid}.${ext}`, uin: '', loginflag: 1 },\r\n    { name: '单空uin', filename: `${prefix}${songmid}.${ext}`, uin: '', loginflag: 1 }\r\n  ]\r\n  for (const v of variants) {\r\n    try {\r\n      const param = { filename: [v.filename], songmid: [songmid], songtype: [0], uin: v.uin, loginflag: v.loginflag, platform: '23', firstlogin: 1, newver: 1, nohash: 0, cms: 0 }\r\n      const apiData = JSON.stringify({\r\n        comm: { uin: v.uin ? parseInt(v.uin) : 0, format: 'json', ct: 23, cv: 0, ...(v.uin ? { qq: v.uin } : {}) },\r\n        req_0: { module: 'vkey.GetVkeyServer', method: 'CgiGetVkey', param }\r\n      })\r\n      const url = `https://u.y.qq.com/cgi-bin/musicu.fcg?format=json&data=${encodeURIComponent(apiData)}`\r\n      const resp = await httpFetch(url, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'Referer': 'https://y.qq.com/', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 'Cookie': qqCookie }\r\n      })\r\n      const d = resp.body\r\n      if (d?.code === 0 && d?.req_0?.data?.midurlinfo?.[0]?.purl) {\r\n        const sip = d.req_0.data.sip?.[0] || 'https://dl.stream.qqmusic.qq.com/'\r\n        return sip + d.req_0.data.midurlinfo[0].purl\r\n      }\r\n    } catch (e) {}\r\n  }\r\n\r\n  // 策略C: ut+key 增强\r\n  try {\r\n    const bodyC = {\r\n      comm: { ct: 19, cv: 0, guid: pgv_pvid, tmeAppID: 'qqmusic', qq: qqUin },\r\n      hot: { method: 'CgiGetHotVkey', module: 'music.vkey.GetEVkey', param: { filename: [filename], songmid: [songmid] } }\r\n    }\r\n    const resp = await httpFetch('https://ut.y.qq.com/cgi-bin/musicu.fcg', {\r\n      method: 'POST', timeout: 8000,\r\n      headers: { 'Content-Type': 'application/json', 'Referer': 'https://y.qq.com/', 'User-Agent': 'Mozilla/5.0 QQMusic/2201', 'Cookie': qqCookie },\r\n      body: JSON.stringify(bodyC)\r\n    })\r\n    const d = resp.body\r\n    if (d?.hot?.data?.urls?.[0]?.purl) {\r\n      return 'https://dl.stream.qqmusic.qq.com/' + d.hot.data.urls[0].purl\r\n    }\r\n  } catch (e) {}\r\n\r\n  throw new Error('QQ越权全部失败')\r\n}\r\n\r\n// -------- ygking QQ（全音质） --------\r\nconst getYgkingTx = async (songId, quality, musicInfo) => {\r\n  const mid = musicInfo?.songmid || musicInfo?.strMediaMid || musicInfo?.mediaMid || songId\r\n  if (!mid) throw new Error('ygking: 缺少 mid')\r\n  const qMap = { '128k':'128','192k':'320','320k':'320','flac':'flac','flac24bit':'hires','hires':'hires','master':'master','atmos':'master','atmos_plus':'master' }\r\n  const q = qMap[quality] || '320'\r\n  const url = `https://api.ygking.cn/api/song/url?mid=${encodeURIComponent(mid)}&quality=${q}`\r\n  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })\r\n  const d = resp.body\r\n  if (d?.code === 0 && d?.data?.[mid]) {\r\n    return d.data[mid]\r\n  }\r\n  throw new Error('ygking 失败')\r\n}\r\n\r\n// -------- 残像 WY（母带） --------\r\nconst getCanxiang = async (songId, quality, musicInfo) => {\r\n  const id = musicInfo?.songId || musicInfo?.id || songId\r\n  const name = musicInfo?.songName || musicInfo?.name || ''\r\n  const singer = musicInfo?.singer || ''\r\n  const qMap = { '128k':'128k','192k':'320k','320k':'320k','flac':'flac','flac24bit':'hires','hires':'hires','master':'jymaster','atmos':'jymaster','atmos_plus':'jymaster' }\r\n  const type = qMap[quality] || '320k'\r\n  const token = 'canxiang_token_2026'\r\n  let params = { token, type }\r\n  if (id) params.id = String(id)\r\n  else if (name) { params.msg = name + (singer ? ' ' + singer : ''); params.n = 1 }\r\n  else throw new Error('残像: 缺少 id 或歌名')\r\n  const query = Object.keys(params).map(k => k + '=' + encodeURIComponent(params[k])).join('&')\r\n  const url = `https://api.canxiang.cn/api/wyymusic?${query}`\r\n  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })\r\n  const d = resp.body\r\n  if (d?.code === 200 && d?.data?.url) {\r\n    return d.data.url\r\n  }\r\n  throw new Error('残像 失败')\r\n}\r\n\r\n// -------- 星海聚合（通用） --------\r\nconst getXinghai = async (platform, songId, quality, musicInfo) => {\r\n  const sourceMap = { kw: 'kw', kg: 'kg', mg: 'migu' }\r\n  const source = sourceMap[platform]\r\n  if (!source) throw new Error('星海聚合: 不支持平台 ' + platform)\r\n  const id = platform === 'kg' ? (musicInfo?.hash || songId) : (musicInfo?.songmid || musicInfo?.rid || songId)\r\n  if (!id) throw new Error('星海聚合: 缺少 id')\r\n  const name = musicInfo?.name || musicInfo?.songName || ''\r\n  const singer = musicInfo?.singer || ''\r\n  const qMap = { '128k':'128kmp3','192k':'320kmp3','320k':'320kmp3','flac':'flac','flac24bit':'hires','hires':'hires','master':'flac','atmos':'flac','atmos_plus':'flac' }\r\n  const qualityParam = qMap[quality] || '320kmp3'\r\n  const url = `https://api.xinghai.com/lx/api/?source=${source}&name=${encodeURIComponent(name + ' ' + singer)}&songmid=${encodeURIComponent(id)}&quality=${qualityParam}`\r\n  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })\r\n  const d = resp.body\r\n  if (d?.code === 200 && d?.url) return d.url\r\n  throw new Error('星海聚合 失败')\r\n}\r\nconst getXinghaiKw = (songId, quality, musicInfo) => getXinghai('kw', songId, quality, musicInfo)\r\nconst getXinghaiKg = (songId, quality, musicInfo) => getXinghai('kg', songId, quality, musicInfo)\r\nconst getXinghaiMg = (songId, quality, musicInfo) => getXinghai('mg', songId, quality, musicInfo)\r\n\r\n// -------- yunmge 酷我 --------\r\nconst getYunmgeKw = async (songId, quality, musicInfo) => {\r\n  const id = musicInfo?.rid || musicInfo?.songmid || songId\r\n  if (!id) throw new Error('yunmge: 缺少 id')\r\n  const brMap = { '128k':128, '192k':192, '320k':320, 'flac':2000, 'flac24bit':2000, 'hires':4000, 'master':4000 }\r\n  const wantBr = brMap[quality] || 320\r\n  const url = `https://api.yunmge.com/kuwo?key=yunmge_key&token=yunmge_token&id=${encodeURIComponent(id)}`\r\n  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })\r\n  const d = resp.body\r\n  if (d?.code === 200 && d?.data?.all_bitrates) {\r\n    const list = d.data.all_bitrates\r\n    const brOrder = [4000, 2000, 320, 192, 128]\r\n    for (const br of brOrder) {\r\n      if (br < wantBr) continue\r\n      const item = list.find(b => b.bitrate === br || String(b.bitrate) === String(br))\r\n      if (item && item.play_url) return item.play_url\r\n    }\r\n    const fallback = list.find(b => b.play_url)\r\n    if (fallback) return fallback.play_url\r\n  }\r\n  throw new Error('yunmge 失败')\r\n}\r\n\r\n// -------- 念心酷狗 --------\r\nconst getNianxinKg = async (songId, quality, musicInfo) => {\r\n  const hash = musicInfo?.hash || musicInfo?.songmid || songId\r\n  if (!hash) throw new Error('念心: 缺少 hash')\r\n  const levelMap = { '128k':'128kmp3','192k':'320kmp3','320k':'320kmp3','flac':'2000kflac','flac24bit':'4000kflac','hires':'hires','master':'4000kflac','atmos':'4000kflac','atmos_plus':'4000kflac' }\r\n  const level = levelMap[quality] || '320kmp3'\r\n  const url = `https://mcp.nianxinxz.com/kgqq/kg.php?id=${encodeURIComponent(hash)}&level=${level}&type=mp3`\r\n  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })\r\n  const d = resp.body\r\n  if (d?.code === 200 && d?.url) return d.url\r\n  if (typeof d === 'string' && d.startsWith('http')) return d\r\n  throw new Error('念心 失败')\r\n}\r\n\r\n// ==================== QQ音乐 后端接口列表（按优先级排列） ====================\r\n\r\nconst TX_BACKENDS = [\r\n\r\n  // === 后端1: QQ官方接口（带Cookie可解锁VIP） ===\r\n  {\r\n    name: 'QQ官方',\r\n    fetch: async (songmid, quality) => {\r\n      const fileInfo = TX_FILE_CONFIG[quality]\r\n      if (!fileInfo) throw new Error('不支持的音质')\r\n      const guid = randomGuid()\r\n      const file = fileInfo.s + songmid + fileInfo.e\r\n      const reqData = {\r\n        req_0: {\r\n          module: 'vkey.GetVkeyServer',\r\n          method: 'CgiGetVkey',\r\n          param: { filename: [file], guid, songmid: [songmid], songtype: [0], uin: '0', loginflag: HAS_TX_COOKIE ? 1 : 0, platform: '20' },\r\n        },\r\n        loginUin: '0',\r\n        comm: { uin: '0', format: 'json', ct: 24, cv: 0 },\r\n      }\r\n      const headers = { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0', Referer: 'https://y.qq.com/' }\r\n      if (HAS_TX_COOKIE) headers.Cookie = TX_COOKIE\r\n      const res = await httpFetch('https://u.y.qq.com/cgi-bin/musicu.fcg', { method: 'POST', headers, body: JSON.stringify(reqData) })\r\n      const d = res.body\r\n      if (d && d.req_0 && d.req_0.data && d.req_0.data.midurlinfo && d.req_0.data.midurlinfo[0] && d.req_0.data.midurlinfo[0].purl) {\r\n        const sip = d.req_0.data.sip || ['https://isure.stream.qqmusic.qq.com/']\r\n        return sip[Math.floor(Math.random() * sip.length)] + d.req_0.data.midurlinfo[0].purl\r\n      }\r\n      throw new Error('QQ官方: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端2: 星海音乐源主后端（yy.zddyr.top） ===\r\n  {\r\n    name: '星海主后端',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=qq&songmid=' + songmid + '&quality=' + quality, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      throw new Error('星海主后端: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端3: 星海音乐源备用后端（zrcdy） ===\r\n  {\r\n    name: '星海备后端',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=qq&songmid=' + songmid + '&quality=' + quality, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      throw new Error('星海备后端: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端4: 溯音API（oiapi.net） ===\r\n  {\r\n    name: '溯音QQ',\r\n    fetch: async (songmid, quality) => {\r\n      const brMap = { '128k': '7', '320k': '5', flac: '4', flac24bit: '1', hires: '1', atmos: '1', master: '1' }\r\n      const br = brMap[quality] || '7'\r\n      const res = await httpFetch('https://oiapi.net/api/QQ_Music?key=oiapi-ef6133b7-ac2f-dc7d-878c-d3e207a82575&type=json&br=' + br + '&n=1&mid=' + songmid, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      const url = extractUrl(d, [['data', 'music'], ['data', 'url'], ['url']])\r\n      if (url) return url\r\n      throw new Error('溯音QQ: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端5: xcvts API（fish源主用） ===\r\n  {\r\n    name: 'xcvts',\r\n    fetch: async (songmid, quality) => {\r\n      const apiKeys = ['78993344b9bf1105655599009cdba3d2', 'ce778eb0d1858edfb4b2071a115f1edf']\r\n      const qualityMap = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }\r\n      const q = qualityMap[quality] || 'standard'\r\n      const errors = []\r\n      for (const key of apiKeys) {\r\n        try {\r\n          const res = await httpFetch('https://api.xcvts.cn/api/music/qq?apiKey=' + key + '&mid=' + songmid + '&type=' + q, {\r\n            method: 'GET', timeout: 10000,\r\n            headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n          })\r\n          const d = res.body\r\n          const url = extractUrl(d, [['data', 'music'], ['data', 'url'], ['url']])\r\n          if (url) return url\r\n        } catch (e) { errors.push(e.message) }\r\n      }\r\n      throw new Error('xcvts: ' + errors.join(' | '))\r\n    },\r\n  },\r\n\r\n  // === 后端6: vkeys API ===\r\n  {\r\n    name: 'vkeys',\r\n    fetch: async (songmid, quality) => {\r\n      const qualityMap = { '128k': '8', '320k': '9', flac: '10', flac24bit: '16', hires: '14', atmos: '13', atmos_plus: '12', master: '11' }\r\n      const q = qualityMap[quality]\r\n      if (!q) throw new Error('vkeys 不支持的音质')\r\n      const res = await httpFetch('https://api.vkeys.cn/v2/music/tencent/geturl?mid=' + songmid + '&quality=' + q, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.data && d.data.url) return d.data.url\r\n      if (d && d.url) return d.url\r\n      throw new Error('vkeys: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端7: vkeys 旧版API ===\r\n  {\r\n    name: 'vkeys旧版',\r\n    fetch: async (songmid, quality) => {\r\n      const qualityMap = { '128k': '8', '320k': '9', flac: '10', flac24bit: '16', hires: '14', atmos: '13', atmos_plus: '12', master: '11' }\r\n      const q = qualityMap[quality]\r\n      if (!q) throw new Error('vkeys旧版 不支持的音质')\r\n      const res = await httpFetch('https://api.vkeys.cn/music/tencent/song/link?mid=' + songmid + '&quality=' + q, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      const url = extractUrl(d, [['data', 'url'], ['url']])\r\n      if (url) return url\r\n      throw new Error('vkeys旧版: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端8: 柳云API（liuyunidc） ===\r\n  {\r\n    name: '柳云API',\r\n    fetch: async (songmid, quality) => {\r\n      const qualityMap = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'master', hires: 'atmos', atmos: 'atmos', atmos_plus: 'atmos', master: 'master' }\r\n      const q = qualityMap[quality] || '128k'\r\n      // 先获取card密钥\r\n      let card = ''\r\n      try {\r\n        const cardRes = await httpFetch('https://github.com/CharlesPikachu/musicdl/releases/download/keys/baimusic.txt', { method: 'GET', timeout: 5000 })\r\n        card = String(cardRes.body || '').trim()\r\n      } catch (e) {}\r\n      const res = await httpFetch('https://api.liuyunidc.cn/baimusic/musicurl.php?source=tx&musicId=' + songmid + '&quality=' + q + (card ? '&card=' + encodeURIComponent(card) : ''), {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', Referer: 'http://api.liuyunidc.cn/baimusic/' },\r\n      })\r\n      const d = res.body\r\n      const url = extractUrl(d, [['url'], ['data', 'url']])\r\n      if (url) return url\r\n      throw new Error('柳云API: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端9: 317ak API ===\r\n  {\r\n    name: '317ak',\r\n    fetch: async (songmid, quality) => {\r\n      const brMap = { '128k': '5', '320k': '6', flac: '8', flac24bit: '7', hires: '9', atmos: '10', atmos_plus: '10', master: '10' }\r\n      const br = brMap[quality] || '5'\r\n      const res = await httpFetch('https://api.317ak.cn/api/yinyue/qqyinyue?ckey=ZK76QJCIH5PPICJOOXUH&i=' + songmid + '&br=' + br + '&type=json&lrc=1', {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      const url = extractUrl(d, [['url'], ['data', 'url']])\r\n      if (url) return url\r\n      throw new Error('317ak: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端10: nki.pw API（flac用） ===\r\n  {\r\n    name: 'nki',\r\n    fetch: async (songmid, quality) => {\r\n      if (quality !== 'flac') throw new Error('nki仅支持flac')\r\n      const apiKeys = ['28fece925439b052792a97989c870ced3803a71c6b534f71e5a5338b2d31ef8', 'c4c4f5fc36bad4cacb98839e14fea40277b35ea2eb1babdad7bbde128400f3b1']\r\n      const errors = []\r\n      for (const key of apiKeys) {\r\n        try {\r\n          const res = await httpFetch('https://api.nki.pw/API/music_open_api.php?mid=' + songmid + '&apikey=' + key, {\r\n            method: 'GET', timeout: 10000,\r\n            headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n          })\r\n          const d = res.body\r\n          const url = extractUrl(d, [['song_play_url_sq'], ['song_play_url_pq'], ['song_play_url_hq'], ['song_play_url'], ['song_play_url_standard']])\r\n          if (url) return url\r\n        } catch (e) { errors.push(e.message) }\r\n      }\r\n      throw new Error('nki: ' + errors.join(' | '))\r\n    },\r\n  },\r\n\r\n  // === 后端11: tang.api.s01s.cn（flac用） ===\r\n  {\r\n    name: 'tang',\r\n    fetch: async (songmid, quality) => {\r\n      if (quality !== 'flac') throw new Error('tang仅支持flac')\r\n      const res = await httpFetch('https://tang.api.s01s.cn/music_open_api.php?mid=' + songmid, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      const url = extractUrl(d, [['song_play_url_sq'], ['song_play_url_pq'], ['song_play_url_hq'], ['song_play_url'], ['song_play_url_standard']])\r\n      if (url) return url\r\n      throw new Error('tang: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端12: 玉宁熙API ===\r\n  {\r\n    name: '玉宁熙',\r\n    fetch: async (songmid, quality) => {\r\n      const qualityMap = { '128k': '标准', '320k': 'HQ', flac: 'SQ', flac24bit: '母带', hires: '母带', atmos: '母带', master: '母带' }\r\n      const q = qualityMap[quality] || '标准'\r\n      const res = await httpFetch('https://api-v2.yuafeng.cn/API/qqmusic.php?type=' + encodeURIComponent(q) + '&mid=' + songmid + '&apikey=3ff23523e47465224a3f48579acf41f241540ce04b6cc0b94164f37a5b6299d5', {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.data && d.data.music) return d.data.music\r\n      throw new Error('玉宁熙: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端13: 收集の聚合接口（cyapi） ===\r\n  {\r\n    name: '收集聚合',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://cyapi.top/API/qq_music.php?apikey=1ffdf5733f5d538760e63d7e46ba17438d9f7b9dfc18c51be1109386fd74c3a1&type=json&mid=' + songmid, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.url) return d.url\r\n      throw new Error('收集聚合: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端14: 88.lxmusic（独家音源v3/v4） ===\r\n  {\r\n    name: 'lxmusic88',\r\n    fetch: async (songmid, quality) => {\r\n      try {\r\n        const res = await httpFetch('https://88.lxmusic.xn--fiqs8s/lxmusicv4/url/tx/' + songmid + '/' + quality, {\r\n          method: 'GET', timeout: 8000,\r\n          headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'x-request-key': 'lxmusic' },\r\n        })\r\n        const d = res.body\r\n        if (d && (d.code === 0 || d.code === 200) && d.data) return d.data\r\n        if (d && d.url) return d.url\r\n      } catch (e) {}\r\n      // 降级到v3\r\n      const res = await httpFetch('https://88.lxmusic.xn--fiqs8s/lxmusicv3/url/tx/' + songmid + '/' + quality, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.data) return d.data\r\n      throw new Error('lxmusic88: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端15: 长青SVIP 海棠直链 ===\r\n  {\r\n    name: '长青直链',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('http://175.27.166.236/kgqq1/qq.php?type=mp3&id=' + songmid + '&level=' + quality, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d\r\n      if (d && d.url) return d.url\r\n      throw new Error('长青直链: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端16: nxinxz 念心直链 ===\r\n  {\r\n    name: '念心直链',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://music.nxinxz.com/kgqq/tx.php?id=' + songmid + '&level=' + quality + '&type=mp3', {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d\r\n      if (d && d.url) return d.url\r\n      throw new Error('念心直链: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端17: 妖狐API ===\r\n  {\r\n    name: '妖狐',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://api.yaohud.cn/api/music/qq_plus?id=' + songmid + '&level=' + quality, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      const url = extractUrl(d, [['url'], ['data', 'url']])\r\n      if (url) return url\r\n      throw new Error('妖狐: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端18: GD Studio API ===\r\n  {\r\n    name: 'GDStudio',\r\n    fetch: async (songmid, quality) => {\r\n      const brMap = { '128k': '128', '320k': '320', flac: '740', flac24bit: '999', hires: '999' }\r\n      const br = brMap[quality] || '128'\r\n      const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?types=url&source=qq&id=' + songmid + '&br=' + br, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.url) return d.url\r\n      throw new Error('GDStudio: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端19: ChKsZ 聚合API ===\r\n  {\r\n    name: 'ChKsZ',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://api.chksz.top/api', {\r\n        method: 'POST', timeout: 8000,\r\n        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },\r\n        body: JSON.stringify({ source: 'qq', songmid, quality }),\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.data && d.data.url) return d.data.url\r\n      throw new Error('ChKsZ: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端20: Huibq API ===\r\n  {\r\n    name: 'Huibq',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://lxmusicapi.onrender.com/url/tx/' + songmid + '/' + quality, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Request-Key': 'share-v3' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 0) {\r\n        if (d.url) return d.url\r\n        if (d.data && d.data.url) return d.data.url\r\n      }\r\n      throw new Error('Huibq: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端21: 聚合API（lerd.dpdns.org） ===\r\n  {\r\n    name: '聚合API',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://api.music.lerd.dpdns.org/tx', {\r\n        method: 'POST', timeout: 10000,\r\n        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },\r\n        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.data && d.data.url) return d.data.url\r\n      throw new Error('聚合API: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端22: Fish API（gdstudio POST） ===\r\n  {\r\n    name: 'FishAPI',\r\n    fetch: async (songmid, quality) => {\r\n      const brMap = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 }\r\n      const br = brMap[quality]\r\n      if (!br) throw new Error('FishAPI 不支持的音质')\r\n      const result = await fishPost({ types: 'url', id: songmid, source: 'qq', br: br }, encodeURIComponent(songmid))\r\n      const url = result && result.url ? cleanUrl(String(result.url)) : ''\r\n      if (url.startsWith('http')) return url\r\n      throw new Error('FishAPI: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端23: 汽水VIP API ===\r\n  {\r\n    name: '汽水VIP',\r\n    fetch: async (songmid, quality) => {\r\n      const levelMap = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }\r\n      const level = levelMap[quality] || 'standard'\r\n      const res = await httpFetch('https://api.vsaa.cn/api/music.qishui.vip?act=song&id=' + songmid + '&quality=' + level, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      const url = extractUrl(d, [['data', 'data', 0, 'url'], ['data', 'data', 'url'], ['data', 'url'], ['url']])\r\n      if (url) return url\r\n      throw new Error('汽水VIP: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端24: HYWmusic API（白姬专用，103.79.184.97） ===\r\n  {\r\n    name: 'HYWmusic',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=tx&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200) {\r\n        if (d.url) return d.url\r\n        if (d.data && d.data.url) return d.data.url\r\n      }\r\n      throw new Error('HYWmusic: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端xx: QQ越权（3重策略，取自星澜） ===\r\n  { name: 'QQ越权', fetch: getQQExploit },\r\n\r\n  // === 后端xx: ygking QQ（全音质，取自星澜） ===\r\n  { name: 'ygking QQ', fetch: getYgkingTx },\r\n]\r\n\r\n// ==================== 网易云音乐 后端接口列表（按优先级排列） ====================\r\n\r\nconst WY_BACKENDS = [\r\n\r\n  // === 前端1: ikun音源API（c.wwwweb.top，取自ikun音源v26） ===\r\n  { name: 'ikun网易云', fetch: async (songmid, quality, musicInfo) => {\r\n      const songId = musicInfo?.hash ?? songmid\r\n      const res = await httpFetch('https://c.wwwweb.top/music/url', {\r\n        method: 'POST', timeout: 10000,\r\n        headers: {\r\n          'Content-Type': 'application/json',\r\n          'User-Agent': 'lx-music-request/2.9.0',\r\n          'X-Api-Key': '',\r\n        },\r\n        body: { source: 'wy', musicId: songId, quality: quality },\r\n        follow_max: 5,\r\n      })\r\n      const d = res.body\r\n      if (!d || isNaN(Number(d.code))) throw new Error('ikun网易云: 未知错误')\r\n      if (d.code === 200 && d.url) return d.url\r\n      if (d.code === 403) throw new Error('ikun网易云: 鉴权失败')\r\n      if (d.code === 429) throw new Error('ikun网易云: 请求过速')\r\n      throw new Error('ikun网易云: ' + (d.message || '获取URL失败'))\r\n    },\r\n  },\r\n\r\n  // === 后端1: 网易云eapi官方接口（带Cookie可解锁VIP） ===\r\n  {\r\n    name: '网易云官方',\r\n    fetch: async (songmid, quality) => {\r\n      const level = WY_LEVEL_MAP[quality] || 'standard'\r\n      const targetUrl = 'https://interface3.music.163.com/eapi/song/enhance/player/url/v1'\r\n      const eapiUrl = '/api/song/enhance/player/url/v1'\r\n      const payload = { ids: [Number(songmid)], level, encodeType: 'flac', immerseType: 'c51' }\r\n      const encrypted = wyEapi(eapiUrl, payload)\r\n      let cookieValue = 'os=pc; appver=; osver=; deviceId=pyncm!'\r\n      if (HAS_WY_COOKIE) cookieValue = WY_COOKIE + '; ' + cookieValue\r\n      const res = await httpFetch(targetUrl, {\r\n        method: 'POST', timeout: 10000,\r\n        headers: {\r\n          'Content-Type': 'application/x-www-form-urlencoded',\r\n          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36 Chrome/91.0.4472.164 NeteaseMusicDesktop/2.10.2.200154',\r\n          Referer: 'https://music.163.com/',\r\n          Cookie: cookieValue,\r\n        },\r\n        form: encrypted,\r\n      })\r\n      const d = res.body\r\n      if (d && d.data && d.data[0] && d.data[0].url && !d.data[0].freeTrialInfo) return d.data[0].url\r\n      if (d && d.data && d.data[0] && d.data[0].freeTrialInfo) throw new Error('VIP歌曲仅试听（配置Cookie后可用完整版）')\r\n      throw new Error('网易云官方: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端2: 星海音乐源VIP接口（ChKsZ） ===\r\n  {\r\n    name: 'ChKsZ-VIP',\r\n    fetch: async (songmid, quality) => {\r\n      const level = WY_LEVEL_MAP[quality] || 'standard'\r\n      const res = await httpFetch('https://api.chksz.top/api/163_music?id=' + songmid + '&level=' + level, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', Referer: 'https://cp.chksz.top/' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.data && d.data.url) return d.data.url\r\n      throw new Error('ChKsZ-VIP: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端3: 笒鬼鬼API（cenguigui） ===\r\n  {\r\n    name: '笒鬼鬼',\r\n    fetch: async (songmid, quality) => {\r\n      const level = WY_LEVEL_MAP[quality] || 'standard'\r\n      const res = await httpFetch('https://api.cenguigui.cn/api/netease/music_v1.php?id=' + songmid + '&type=json&level=' + level, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.data && d.data.url) return d.data.url\r\n      if (d && d.url) return d.url\r\n      throw new Error('笒鬼鬼: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端4: 溯音API（oiapi） ===\r\n  {\r\n    name: '溯音163',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://oiapi.net/api/Music_163?id=' + songmid + '&type=json', {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.url) return d.url\r\n      if (d && d.data && d.data[0] && d.data[0].url) return d.data[0].url\r\n      if (d && d.data && d.data.url) return d.data.url\r\n      throw new Error('溯音163: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端5: wyapi.toubiec.cn（洛雪音乐源用） ===\r\n  {\r\n    name: 'toubiec',\r\n    fetch: async (songmid, quality) => {\r\n      const level = WY_LEVEL_MAP[quality] || 'standard'\r\n      const res = await httpFetch('https://wyapi.toubiec.cn/api/music/url', {\r\n        method: 'POST', timeout: 10000,\r\n        headers: {\r\n          'Content-Type': 'application/json',\r\n          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',\r\n          Origin: 'https://wyapi.toubiec.cn',\r\n          Referer: 'https://wyapi.toubiec.cn/',\r\n        },\r\n        body: JSON.stringify({ id: songmid, level }),\r\n      })\r\n      const d = res.body\r\n      if (d && d.data && d.data[0] && d.data[0].url) return d.data[0].url\r\n      if (d && d.url) return d.url\r\n      throw new Error('toubiec: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端6: GD Studio API ===\r\n  {\r\n    name: 'GDStudio',\r\n    fetch: async (songmid, quality) => {\r\n      const brMap = { '128k': '128', '320k': '320', flac: '740', flac24bit: '999', hires: '999' }\r\n      const br = brMap[quality] || '128'\r\n      const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light&types=url&source=netease&id=' + songmid + '&br=' + br, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.url) return d.url\r\n      throw new Error('GDStudio: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端7: 星海音乐源主后端（yy.zddyr.top） ===\r\n  {\r\n    name: '星海主后端',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=netease&songmid=' + songmid + '&quality=' + quality, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      throw new Error('星海主后端: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端8: 星海音乐源备用后端（zrcdy） ===\r\n  {\r\n    name: '星海备后端',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=netease&songmid=' + songmid + '&quality=' + quality, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      throw new Error('星海备后端: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端9: api.bugpk.com（多平台聚合音源） ===\r\n  {\r\n    name: 'bugpk',\r\n    fetch: async (songmid, quality) => {\r\n      const level = WY_LEVEL_MAP[quality] || 'standard'\r\n      const res = await httpFetch('https://api.bugpk.com/api/163_music?type=json&ids=' + songmid + '&level=' + level, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      const url = extractUrl(d, [['url'], ['data', 'url'], ['data', 0, 'url']])\r\n      if (url) return url\r\n      throw new Error('bugpk: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端10: nxinxz 念心直链 ===\r\n  {\r\n    name: '念心直链',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('http://music.nxinxz.com/wy.php?id=' + songmid + '&level=' + quality + '&type=mp3', {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d\r\n      if (d && d.url) return d.url\r\n      throw new Error('念心直链: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端11: 长青SVIP 直链 ===\r\n  {\r\n    name: '长青直链',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('http://175.27.166.236/wy1/wy.php?type=mp3&id=' + songmid + '&level=' + quality, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d\r\n      if (d && d.url) return d.url\r\n      throw new Error('长青直链: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端12: 妖狐API ===\r\n  {\r\n    name: '妖狐',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://api.yaohud.cn/api/music/wyvip?id=' + songmid + '&level=' + quality, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      const url = extractUrl(d, [['url'], ['data', 'url']])\r\n      if (url) return url\r\n      throw new Error('妖狐: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端13: 88.lxmusic（独家音源v4） ===\r\n  {\r\n    name: 'lxmusic88',\r\n    fetch: async (songmid, quality) => {\r\n      const level = WY_LEVEL_MAP[quality] || 'standard'\r\n      const res = await httpFetch('https://88.lxmusic.xn--fiqs8s/lxmusicv4/url/wy/' + songmid + '/' + level, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'x-request-key': 'lxmusic' },\r\n      })\r\n      const d = res.body\r\n      if (d && (d.code === 0 || d.code === 200)) {\r\n        if (d.data) return d.data\r\n        if (d.url) return d.url\r\n      }\r\n      throw new Error('lxmusic88: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端14: Fish API（gdstudio POST） ===\r\n  {\r\n    name: 'FishAPI',\r\n    fetch: async (songmid, quality) => {\r\n      const brMap = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 }\r\n      const br = brMap[quality]\r\n      if (!br) throw new Error('FishAPI 不支持的音质')\r\n      const result = await fishPost({ types: 'url', id: songmid, source: 'netease', br: br }, encodeURIComponent(songmid))\r\n      const url = result && result.url ? cleanUrl(String(result.url)) : ''\r\n      if (url.startsWith('http')) return url\r\n      throw new Error('FishAPI: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端15: Huibq API ===\r\n  {\r\n    name: 'Huibq',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://lxmusicapi.onrender.com/url/wy/' + songmid + '/' + quality, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Request-Key': 'share-v3' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 0) {\r\n        if (d.url) return d.url\r\n        if (d.data && d.data.url) return d.data.url\r\n      }\r\n      throw new Error('Huibq: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端16: 聚合API（lerd.dpdns.org） ===\r\n  {\r\n    name: '聚合API',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://api.music.lerd.dpdns.org/wy', {\r\n        method: 'POST', timeout: 10000,\r\n        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },\r\n        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.data && d.data.url) return d.data.url\r\n      throw new Error('聚合API: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端17: 汽水VIP API ===\r\n  {\r\n    name: '汽水VIP',\r\n    fetch: async (songmid, quality) => {\r\n      const levelMap = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }\r\n      const level = levelMap[quality] || 'standard'\r\n      const res = await httpFetch('https://api.vsaa.cn/api/music.qishui.vip?act=song&id=' + songmid + '&quality=' + level, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      const url = extractUrl(d, [['data', 'data', 0, 'url'], ['data', 'data', 'url'], ['data', 'url'], ['url']])\r\n      if (url) return url\r\n      throw new Error('汽水VIP: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端18: HYWmusic API（白姬专用，103.79.184.97） ===\r\n  {\r\n    name: 'HYWmusic',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=wy&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200) {\r\n        if (d.url) return d.url\r\n        if (d.data && d.data.url) return d.data.url\r\n      }\r\n      throw new Error('HYWmusic: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端xx: 残像 WY（母带支持，取自星澜） ===\r\n  { name: '残像 WY', fetch: async (songmid, quality) => {\r\n      const info = { songId: songmid, songName: '', singer: '' }\r\n      return getCanxiang(songmid, quality, info)\r\n    }\r\n  },\r\n]\r\n\r\n// ==================== 酷我音乐(kw) 后端接口列表（按优先级排列） ====================\r\n\r\nconst KW_BACKENDS = [\r\n\r\n  // === 后端1: 酷我流媒体直链（175.27.166.236:8928，返回二进制音频流，取自酷我流媒体音源） ===\r\n  // 注：该服务器atmos/atmos_plus/master返回200，其他音质返回400，但URL本身即为可播放地址，无需验证\r\n  {\r\n    name: '酷我流媒体',\r\n    fetch: async (songmid, quality, musicInfo) => {\r\n      const level = KW_STREAM_LEVEL_MAP[quality] || 'master'\r\n      const songIdTmp = musicInfo?.songmid || musicInfo?.id || musicInfo?.hash || musicInfo?.songId || musicInfo?.musicId || songmid\r\n      if (!songIdTmp) throw new Error('酷我流媒体: 找不到歌曲ID')\r\n      const songId = String(songIdTmp).trim()\r\n      // 该URL返回二进制音频流，URL本身即为可播放地址，直接返回无需验证\r\n      return 'http://175.27.166.236:8928/kwstream?id=' + encodeURIComponent(songId) + '&level=' + level + '&stream=1'\r\n    },\r\n  },\r\n\r\n  // === 后端2: 星海音乐源主后端（yy.zddyr.top，带完整歌曲信息） ===\r\n  {\r\n    name: '星海主后端',\r\n    fetch: async (songmid, quality, musicInfo) => {\r\n      const name = musicInfo?.name || ''\r\n      const singer = musicInfo?.singer || ''\r\n      const interval = musicInfo?.interval || ''\r\n      const albumName = musicInfo?.albumName || musicInfo?.album || ''\r\n      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=kw&name=' + encodeURIComponent(name) + '&singer=' + encodeURIComponent(singer) + '&songmid=' + encodeURIComponent(songmid) + '&interval=' + encodeURIComponent(interval) + '&albumName=' + encodeURIComponent(albumName) + '&quality=' + quality, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      throw new Error('星海主后端: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端2: 星海音乐源备用后端（zrcdy，带完整歌曲信息） ===\r\n  {\r\n    name: '星海备后端',\r\n    fetch: async (songmid, quality, musicInfo) => {\r\n      const name = musicInfo?.name || ''\r\n      const singer = musicInfo?.singer || ''\r\n      const interval = musicInfo?.interval || ''\r\n      const albumName = musicInfo?.albumName || musicInfo?.album || ''\r\n      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=kw&name=' + encodeURIComponent(name) + '&singer=' + encodeURIComponent(singer) + '&songmid=' + encodeURIComponent(songmid) + '&interval=' + encodeURIComponent(interval) + '&albumName=' + encodeURIComponent(albumName) + '&quality=' + quality, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      throw new Error('星海备后端: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端3: 笒鬼鬼API（cenguigui） ===\r\n  {\r\n    name: '笒鬼鬼',\r\n    fetch: async (songmid, quality) => {\r\n      const level = KW_LEVEL_MAP[quality] || '128k'\r\n      const res = await httpFetch('https://api.cenguigui.cn/api/kuwo/music_v1.php?id=' + songmid + '&type=song&format=json&level=' + level, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      const url = extractUrl(d, [['data', 'url'], ['url']])\r\n      if (url) return url\r\n      throw new Error('笒鬼鬼: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端4: 聚合API（lerd.dpdns.org） ===\r\n  {\r\n    name: '聚合API',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://api.music.lerd.dpdns.org/kw', {\r\n        method: 'POST', timeout: 10000,\r\n        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },\r\n        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.data && d.data.url) return d.data.url\r\n      throw new Error('聚合API: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端5: 妖狐API ===\r\n  {\r\n    name: '妖狐',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://api.yaohud.cn/api/music/kwvip?id=' + songmid + '&level=' + quality, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      const url = extractUrl(d, [['url'], ['data', 'url']])\r\n      if (url) return url\r\n      throw new Error('妖狐: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端6: 长青直链 ===\r\n  {\r\n    name: '长青直链',\r\n    fetch: async (songmid, quality) => {\r\n      const level = qualityToLevel(quality)\r\n      const res = await httpFetch('http://175.27.166.236/kgqq1/kw.php?type=mp3&id=' + songmid + '&level=' + level, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d\r\n      if (d && d.url) return d.url\r\n      throw new Error('长青直链: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端7: 念心直链 ===\r\n  {\r\n    name: '念心直链',\r\n    fetch: async (songmid, quality) => {\r\n      const level = qualityToLevel(quality)\r\n      const res = await httpFetch('https://music.nxinxz.com/kgqq/kw.php?id=' + songmid + '&level=' + level + '&type=mp3', {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d\r\n      if (d && d.url) return d.url\r\n      throw new Error('念心直链: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端8: 酷我官方接口（KuwoDES格式，surl=1） ===\r\n  {\r\n    name: '酷我官方',\r\n    fetch: async (songmid, quality, musicInfo) => {\r\n      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }\r\n      const br = brMap[quality]\r\n      if (!br) throw new Error('酷我官方 不支持的音质')\r\n      let rid = musicInfo?.rid || ''\r\n      if (!rid && musicInfo?.musicrid) rid = String(musicInfo.musicrid).replace(/^MUSIC_/, '')\r\n      if (!rid) rid = songmid\r\n      // 使用KuwoDES格式，surl=1让服务器返回surl字段\r\n      const res = await httpFetch('https://mobi.kuwo.cn/mobi.s?f=web&rid=' + rid + '&br=' + br + '&source=jiakong&type=convert_url_with_sign&surl=1', {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.114 Mobile Safari/537.36' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl\r\n      if (d && d.code === 200 && d.data && d.data.url) return d.data.url\r\n      throw new Error('酷我官方: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端9: 酷我手机版（不同source标识） ===\r\n  {\r\n    name: '酷我手机版',\r\n    fetch: async (songmid, quality) => {\r\n      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }\r\n      const br = brMap[quality]\r\n      if (!br) throw new Error('酷我手机版 不支持的音质')\r\n      const res = await httpFetch('https://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_4.3.0.8_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid=' + songmid + '&br=' + br, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.data && d.data.url) return d.data.url\r\n      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl\r\n      throw new Error('酷我手机版: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端10: 酷我车机版（不同source标识） ===\r\n  {\r\n    name: '酷我车机版',\r\n    fetch: async (songmid, quality) => {\r\n      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }\r\n      const br = brMap[quality]\r\n      if (!br) throw new Error('酷我车机版 不支持的音质')\r\n      const res = await httpFetch('https://mobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayercar_ar_6.0.0.9_B_jiakong_vh.apk&type=convert_url_with_sign&br=' + br + '&sig=0&rid=' + songmid, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.data && d.data.url) return d.data.url\r\n      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl\r\n      throw new Error('酷我车机版: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端11: 聆澜API ===\r\n  {\r\n    name: '聆澜',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://source.shiqianjiang.cn/api/music/url?source=kw&songId=' + songmid + '&quality=' + quality, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      if (d && d.data && d.data.url) return d.data.url\r\n      throw new Error('聆澜: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端12: HYWmusic API（白姬专用，103.79.184.97） ===\r\n  {\r\n    name: 'HYWmusic',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=kw&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200) {\r\n        if (d.url) return d.url\r\n        if (d.data && d.data.url) return d.data.url\r\n      }\r\n      throw new Error('HYWmusic: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端13: 溯音酷我（oiapi.net，搜索式API，不依赖songmid） ===\r\n  {\r\n    name: '溯音酷我',\r\n    fetch: async (songmid, quality, musicInfo) => {\r\n      const brMap = { '128k': '7', '192k': '5', '320k': '5', flac: '1', flac24bit: '1' }\r\n      const br = brMap[quality] || '7'\r\n      const name = musicInfo?.name || ''\r\n      const singer = musicInfo?.singer || ''\r\n      const keyword = name + (singer ? ' ' + singer : '')\r\n      if (!keyword) throw new Error('溯音酷我: 缺少歌曲名')\r\n      const res = await httpFetch('https://oiapi.net/api/Kuwo?msg=' + encodeURIComponent(keyword) + '&n=1&br=' + br, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.data && d.data.url) return d.data.url\r\n      if (d && d.url) return d.url\r\n      throw new Error('溯音酷我: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端14: Hello World KW API（lxmusic.xn--fiqs8s，带SHA256签名） ===\r\n  {\r\n    name: 'HelloWorld',\r\n    fetch: async (songmid, quality, musicInfo) => {\r\n      const songId = musicInfo?.rid || musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songmid\r\n      if (!songId) throw new Error('HelloWorld: 找不到歌曲ID')\r\n      const requestPath = '/lxmusicv4/url/kw/' + songId + '/' + quality\r\n      const sign = helloWorldSign(requestPath)\r\n      const url = HELLO_WORLD_API_URL + requestPath + '?sign=' + sign\r\n      const res = await httpFetch(url, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: {\r\n          'accept': 'application/json',\r\n          'x-request-key': HELLO_WORLD_API_KEY,\r\n          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',\r\n        },\r\n      })\r\n      const d = res.body\r\n      if (d && (d.code === 0 || d.code === 200)) {\r\n        const musicUrl = d.data || d.url\r\n        if (musicUrl) return musicUrl\r\n      }\r\n      throw new Error('HelloWorld: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端xx: yunmge酷我（多码率选择，取自星澜） ===\r\n  { name: 'yunmge酷我', fetch: getYunmgeKw },\r\n\r\n  // === 后端xx: 星海酷我（通用聚合，取自星澜） ===\r\n  { name: '星海酷我', fetch: getXinghaiKw },\r\n]\r\n\r\n// ==================== 酷狗音乐(kg) 后端接口列表（按优先级排列） ====================\r\n\r\nconst KG_BACKENDS = [\r\n\r\n  // === 后端1: 长青海棠主后端（musicserver.haitangw.cc，取自长青SVIP音源二改版主API） ===\r\n  {\r\n    name: '长青海棠',\r\n    fetch: async (songmid, quality, musicInfo) => {\r\n      const level = KG_LEVEL_MAP[quality] || 'standard'\r\n      const hash = musicInfo?.hash || musicInfo?.songmid || songmid\r\n      const res = await httpFetch('https://musicserver.haitangw.cc/v1/music/resolve-url', {\r\n        method: 'POST', timeout: 10000,\r\n        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },\r\n        body: JSON.stringify({ source: 'kg', rid: hash, level: level }),\r\n      })\r\n      const d = res.body\r\n      // 响应格式: {code: 0, data: {url: \"...\"}}\r\n      if (d && d.code === 0 && d.data && d.data.url) return d.data.url\r\n      throw new Error('长青海棠: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端2: 长青SVIP直链（取自Hei Music，直接构造URL，不发起HTTP请求） ===\r\n  {\r\n    name: '长青SVIP直链',\r\n    fetch: async (songmid, quality, musicInfo) => {\r\n      const level = KG_LEVEL_MAP[quality] || 'standard'\r\n      const hash = musicInfo?.hash || musicInfo?.songmid || songmid\r\n      // 直接构造URL，该URL本身即为有效直链\r\n      const url = 'https://music.haitangw.cc/kgqq1/kg.php?type=mp3&id=' + hash + '&level=' + level\r\n      const res = await httpFetch(url, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d\r\n      if (d && d.url) return d.url\r\n      throw new Error('长青SVIP直链: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端3: 长青直链（175.27.166.236，备用） ===\r\n  {\r\n    name: '长青直链',\r\n    fetch: async (songmid, quality, musicInfo) => {\r\n      const level = KG_LEVEL_MAP[quality] || 'standard'\r\n      const hash = musicInfo?.hash || songmid\r\n      const res = await httpFetch('http://175.27.166.236/kgqq1/kg.php?type=mp3&id=' + hash + '&level=' + level, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d\r\n      if (d && d.url) return d.url\r\n      throw new Error('长青直链: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端4: 长青POST（175.27.166.236 POST接口） ===\r\n  {\r\n    name: '长青POST',\r\n    fetch: async (songmid, quality, musicInfo) => {\r\n      const level = KG_LEVEL_MAP[quality] || 'standard'\r\n      const hash = musicInfo?.hash || songmid\r\n      const res = await httpFetch('http://175.27.166.236/kgqq1/kg.php', {\r\n        method: 'POST', timeout: 10000,\r\n        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },\r\n        body: JSON.stringify({ source: 'kg', id: hash, level: level }),\r\n      })\r\n      const d = res.body\r\n      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d\r\n      if (d && d.url) return d.url\r\n      if (d && d.code === 200 && d.data && d.data.url) return d.data.url\r\n      throw new Error('长青POST: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端5: 星海音乐源主后端（yy.zddyr.top） ===\r\n  {\r\n    name: '星海主后端',\r\n    fetch: async (songmid, quality, musicInfo) => {\r\n      const hash = musicInfo?.hash || (musicInfo?._types?.[quality]?.hash) || songmid\r\n      const albumId = musicInfo?.albumId || ''\r\n      const mainHash = hash\r\n      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=kg&quality=' + quality + '&songmid=' + (musicInfo?.songmid || songmid) + '&albumId=' + albumId + '&mainHash=' + mainHash + '&hash=' + hash, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      throw new Error('星海主后端: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端6: 星海音乐源备用后端（zrcdy） ===\r\n  {\r\n    name: '星海备后端',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=kg&songmid=' + songmid + '&quality=' + quality, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      throw new Error('星海备后端: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端7: 聚合API（lerd.dpdns.org） ===\r\n  {\r\n    name: '聚合API',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://api.music.lerd.dpdns.org/kg', {\r\n        method: 'POST', timeout: 10000,\r\n        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },\r\n        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.data && d.data.url) return d.data.url\r\n      throw new Error('聚合API: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端8: Hello World KG API（lxmusic.xn--fiqs8s，带SHA256签名） ===\r\n  {\r\n    name: 'HelloWorld',\r\n    fetch: async (songmid, quality, musicInfo) => {\r\n      const songId = musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songmid\r\n      if (!songId) throw new Error('HelloWorld: 找不到歌曲ID')\r\n      const requestPath = '/lxmusicv4/url/kg/' + songId + '/' + quality\r\n      const sign = helloWorldSign(requestPath)\r\n      const url = HELLO_WORLD_API_URL + requestPath + '?sign=' + sign\r\n      const res = await httpFetch(url, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: {\r\n          'accept': 'application/json',\r\n          'x-request-key': HELLO_WORLD_API_KEY,\r\n          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',\r\n        },\r\n      })\r\n      const d = res.body\r\n      if (d && (d.code === 0 || d.code === 200)) {\r\n        const musicUrl = d.data || d.url\r\n        if (musicUrl) return musicUrl\r\n      }\r\n      throw new Error('HelloWorld: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端9: 妖狐API ===\r\n  {\r\n    name: '妖狐',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://api.yaohud.cn/api/music/kgvip?id=' + songmid + '&level=' + quality, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      const url = extractUrl(d, [['url'], ['data', 'url']])\r\n      if (url) return url\r\n      throw new Error('妖狐: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端10: 念心KG ===\r\n  {\r\n    name: '念心KG',\r\n    fetch: async (songmid, quality) => {\r\n      const level = KG_LEVEL_MAP[quality] || 'standard'\r\n      const res = await httpFetch('https://music.nxinxz.com/kgqq/kg.php?id=' + songmid + '&level=' + level + '&type=mp3', {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d\r\n      throw new Error('念心KG: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端11: ChKsZ 聚合API ===\r\n  {\r\n    name: 'ChKsZ',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://api.chksz.top/api', {\r\n        method: 'POST', timeout: 8000,\r\n        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },\r\n        body: JSON.stringify({ source: 'kg', songmid, quality }),\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.data && d.data.url) return d.data.url\r\n      throw new Error('ChKsZ: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端12: 海棠API（使用KG_LEVEL_MAP修正master音质） ===\r\n  {\r\n    name: '海棠API',\r\n    fetch: async (songmid, quality, musicInfo) => {\r\n      const level = KG_LEVEL_MAP[quality] || 'standard'\r\n      const hash = musicInfo?.hash || (musicInfo?._types?.[quality]?.hash) || songmid\r\n      const res = await httpFetch('https://musicapi.haitangw.net/kgqq/kg.php?type=json&id=' + hash + '&level=' + level, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      const url = extractUrl(d, [['url'], ['data', 'url']])\r\n      if (url) return url\r\n      throw new Error('海棠API: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端13: 酷狗官方API（直接调用酷狗官方接口） ===\r\n  {\r\n    name: '酷狗官方',\r\n    fetch: async (songmid, quality, musicInfo) => {\r\n      const hash = musicInfo?.hash || songmid\r\n      const albumId = musicInfo?.albumId || ''\r\n      const res = await httpFetch('https://wwwapi.kugou.com/yy/index.php?r=play/getdata&hash=' + hash + '&platid=4&album_id=' + albumId + '&mid=00000000000000000000000000000000', {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://www.kugou.com/' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.status === 1 && d.data && d.data.play_backup_url) return d.data.play_backup_url\r\n      if (d && d.status === 1 && d.data && d.data.play_url) return d.data.play_url\r\n      throw new Error('酷狗官方: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端14: 聆澜API ===\r\n  {\r\n    name: '聆澜',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://source.shiqianjiang.cn/api/music/url?source=kg&songId=' + songmid + '&quality=' + quality, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      if (d && d.data && d.data.url) return d.data.url\r\n      throw new Error('聆澜: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端15: HYWmusic API（白姬专用，103.79.184.97） ===\r\n  {\r\n    name: 'HYWmusic',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=kg&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200) {\r\n        if (d.url) return d.url\r\n        if (d.data && d.data.url) return d.data.url\r\n      }\r\n      throw new Error('HYWmusic: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端16: GD Studio API ===\r\n  {\r\n    name: 'GDStudio',\r\n    fetch: async (songmid, quality) => {\r\n      const brMap = { '128k': '128', '320k': '320', flac: '740', flac24bit: '999', hires: '999' }\r\n      const br = brMap[quality] || '128'\r\n      const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?types=url&source=kg&id=' + songmid + '&br=' + br, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.url) return d.url\r\n      throw new Error('GDStudio: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端xx: 星海酷狗（通用聚合，取自星澜） ===\r\n  { name: '星海酷狗', fetch: getXinghaiKg },\r\n\r\n  // === 后端xx: 念心酷狗（多码率，取自星澜） ===\r\n  { name: '念心酷狗', fetch: getNianxinKg },\r\n]\r\n\r\n// ==================== 咪咕音乐(mg) 后端接口列表（按优先级排列） ====================\r\n\r\nconst MG_BACKENDS = [\r\n\r\n  // === 后端1: 星海音乐源主后端（yy.zddyr.top） ===\r\n  {\r\n    name: '星海主后端',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=migu&songmid=' + songmid + '&quality=' + quality, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      throw new Error('星海主后端: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端2: 星海音乐源备用后端（zrcdy） ===\r\n  {\r\n    name: '星海备后端',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=migu&songmid=' + songmid + '&quality=' + quality, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      throw new Error('星海备后端: ' + (d?.msg || '无数据'))\r\n    },\r\n  },\r\n\r\n  // === 后端3: 聚合API（lerd.dpdns.org） ===\r\n  {\r\n    name: '聚合API',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://api.music.lerd.dpdns.org/mg', {\r\n        method: 'POST', timeout: 10000,\r\n        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },\r\n        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.data && d.data.url) return d.data.url\r\n      throw new Error('聚合API: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端4: GD Studio API ===\r\n  {\r\n    name: 'GDStudio',\r\n    fetch: async (songmid, quality) => {\r\n      const brMap = { '128k': '128', '320k': '320', flac: '1000' }\r\n      const br = brMap[quality] || '128'\r\n      const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?types=url&source=migu&id=' + songmid + '&br=' + br, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.url) return d.url\r\n      throw new Error('GDStudio: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端5: Migu直接源（Hei Music） ===\r\n  {\r\n    name: 'Migu直接源',\r\n    fetch: async (songmid, quality) => {\r\n      const level = qualityToLevel(quality)\r\n      const res = await httpFetch('https://music.migu.cn/v3/api/music/audioPlayer/getPlayInfo?copyrightId=' + encodeURIComponent(String(songmid)) + '&level=' + level, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', Referer: 'https://music.migu.cn/' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.data && d.data.playUrl) return d.data.playUrl\r\n      if (d && d.url) return d.url\r\n      if (d && d.playUrl) return d.playUrl\r\n      throw new Error('Migu直接源: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端6: Migu API（Hei Music） ===\r\n  {\r\n    name: 'Migu API',\r\n    fetch: async (songmid, quality) => {\r\n      const levelMap = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'ZQ' }\r\n      const level = levelMap[quality] || 'HQ'\r\n      const res = await httpFetch('https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.2?copyrightId=' + encodeURIComponent(String(songmid)) + '&quality=' + level, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36', Referer: 'https://app.c.nf.migu.cn/' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.data && d.data.url) return d.data.url\r\n      if (d && d.url) return d.url\r\n      if (d && d.data && d.data.playUrl) return d.data.playUrl\r\n      throw new Error('Migu API: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端7: 星海后端（Hei Music xhbackend） ===\r\n  {\r\n    name: '星海后端',\r\n    fetch: async (songmid, quality) => {\r\n      const level = qualityToLevel(quality)\r\n      const res = await httpFetch('https://api.xinghai-backend.cn/migu?id=' + encodeURIComponent(String(songmid)) + '&quality=' + level, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      if (d && d.data && d.data.url) return d.data.url\r\n      throw new Error('星海后端: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端8: 长青直链（haitangw） ===\r\n  {\r\n    name: '长青直链',\r\n    fetch: async (songmid, quality) => {\r\n      const level = qualityToLevel(quality)\r\n      const res = await httpFetch('https://music.haitangw.cc/musicapi/mg.php?type=mp3&id=' + encodeURIComponent(String(songmid)) + '&level=' + level, {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d\r\n      if (d && d.url) return d.url\r\n      throw new Error('长青直链: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端9: 念心直链 ===\r\n  {\r\n    name: '念心直链',\r\n    fetch: async (songmid, quality) => {\r\n      const level = qualityToLevel(quality)\r\n      const res = await httpFetch('http://music.nxinxz.com/mg.php?id=' + encodeURIComponent(String(songmid)) + '&level=' + level + '&type=mp3', {\r\n        method: 'GET', timeout: 8000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0' },\r\n      })\r\n      const d = res.body\r\n      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d\r\n      if (d && d.url) return d.url\r\n      throw new Error('念心直链: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端10: 聆澜API ===\r\n  {\r\n    name: '聆澜',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch('https://source.shiqianjiang.cn/api/music/url?source=mg&songId=' + songmid + '&quality=' + quality, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200 && d.url) return d.url\r\n      if (d && d.data && d.data.url) return d.data.url\r\n      throw new Error('聆澜: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端11: HYWmusic API（白姬专用，103.79.184.97） ===\r\n  {\r\n    name: 'HYWmusic',\r\n    fetch: async (songmid, quality) => {\r\n      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=mg&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {\r\n        method: 'GET', timeout: 10000,\r\n        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },\r\n      })\r\n      const d = res.body\r\n      if (d && d.code === 200) {\r\n        if (d.url) return d.url\r\n        if (d.data && d.data.url) return d.data.url\r\n      }\r\n      throw new Error('HYWmusic: 无数据')\r\n    },\r\n  },\r\n\r\n  // === 后端xx: 星海咪咕（通用聚合，取自星澜） ===\r\n  { name: '星海咪咕', fetch: getXinghaiMg },\r\n]\r\n\r\n// ==================== 获取音乐URL（优先级窗口并发，语义与原串行一致） ====================\r\n\r\n// 杰翔安全加速：把后端按「优先级窗口」并发请求，但只采纳「最小索引(最高优先级)成功者」。\r\n// 这样最终返回的 URL 与「串行按优先级逐个尝试」在数学上完全一致（不会让快但失效的低优先级后端抢先），\r\n// 仅把「逐个等」变成「每窗口并行等」，大幅缩短等待；不改变洛雪对 musicUrl 的校验语义。\r\n// 纪律：单个后端的 fetch/签名逻辑原样调用 —— 不并发竞速(firstSuccess)、不拦 4xx、不硬拒 URL、不动 KW 索引选择。\r\nconst CONCURRENCY = 4 // 单窗口同时发起的后端数；本窗口全军覆没才降级到下一窗口，避免无效等待\r\nconst isPlayableUrl = (u) => typeof u === 'string' && /^https?:\\/\\//i.test(u.trim()) // 仅做「像不像直链」的兜底，不替代洛雪自身的可达性探测\r\n\r\nconst handleGetMusicUrl = async (source, musicInfo, quality) => {\r\n  const songId = musicInfo.hash ?? musicInfo.songmid ?? musicInfo.id\r\n  if (!songId) throw new Error('无法获取歌曲ID')\r\n\r\n  let backends = {\r\n    tx: TX_BACKENDS,\r\n    wy: WY_BACKENDS,\r\n    kw: KW_BACKENDS,\r\n    kg: KG_BACKENDS,\r\n    mg: MG_BACKENDS,\r\n  }[source]\r\n\r\n  if (!backends) throw new Error('未知音源: ' + source)\r\n\r\n  // 酷我音乐：高音质（atmos/atmos_plus/master）走流媒体直链，普通音质走星海等其他后端（保持原版索引逻辑不变）\r\n  if (source === 'kw') {\r\n    const highQuality = ['atmos', 'atmos_plus', 'master']\r\n    if (highQuality.includes(quality)) {\r\n      backends = [backends[0]]\r\n    } else {\r\n      backends = backends.filter((_, i) => i !== 0)\r\n    }\r\n  }\r\n\r\n  const errors = []\r\n  const B = backends.length\r\n\r\n  // 优先级竞价窗口：每窗口最多 CONCURRENCY 个后端并发请求，但一旦「最高优先级(最小索引)成功者」可确定就立即返回，\r\n  // 不再等同窗口内排在它后面的慢后端——这正是此前比原版慢的根因（Promise.allSettled 会傻等窗口里最慢的那个）。\r\n  // 返回结果与「串行按优先级逐个尝试」完全一致：只有 backends[0..i-1] 全失败且 backends[i] 成功才采用 i，不改变洛雪对 musicUrl 的校验语义。\r\n  const raceWindow = (indices) => new Promise((resolve) => {\r\n    const outcomes = {} // i -> url(成功) | null(失败/非直链)\r\n    const decide = () => {\r\n      for (const i of indices) {\r\n        if (!(i in outcomes)) return        // 更低优先级的后端还没结果，不能下结论，继续等\r\n        if (outcomes[i]) {                   // 当前最低优先级已成功 -> 采用它（更高优先级无需再等）\r\n          console.log('[' + source + '] ' + backends[i].name + ' 成功')\r\n          resolve(outcomes[i])\r\n          return\r\n        }\r\n        // 当前最低优先级失败 -> 看下一个更高优先级\r\n      }\r\n      resolve(null) // 本窗口全部失败\r\n    }\r\n    indices.forEach((i) => {\r\n      backends[i].fetch(songId, quality, musicInfo).then(\r\n        (url) => {\r\n          const u = isPlayableUrl(url) ? url : null\r\n          if (!u) { errors.push(backends[i].name + ': 返回非直链'); console.log('[' + source + '] ' + backends[i].name + ' 返回非直链') }\r\n          outcomes[i] = u\r\n          decide()\r\n        },\r\n        (e) => {\r\n          const msg = e && e.message ? e.message : String(e)\r\n          errors.push(backends[i].name + ': ' + msg)\r\n          console.log('[' + source + '] ' + backends[i].name + ' 失败: ' + msg)\r\n          outcomes[i] = null\r\n          decide()\r\n        }\r\n      )\r\n    })\r\n  })\r\n\r\n  for (let start = 0; start < B; start += CONCURRENCY) {\r\n    const end = Math.min(start + CONCURRENCY, B)\r\n    const indices = []\r\n    for (let i = start; i < end; i++) indices.push(i)\r\n    const win = await raceWindow(indices) // 本窗口内有成功则立即返回；全失败才降级下一窗口\r\n    if (win) return win\r\n  }\r\n\r\n  throw new Error('所有后端均失败（共' + B + '个）\\n' + errors.join('\\n'))\r\n}\r\n\r\n// ==================== 注册请求事件 ====================\r\n\r\non(EVENT_NAMES.request, ({ action, source, info }) => {\r\n  switch (action) {\r\n    case 'musicUrl':\r\n      return handleGetMusicUrl(source, info.musicInfo, info.type)\r\n        .then((data) => Promise.resolve(data))\r\n        .catch((err) => Promise.reject(err))\r\n    default:\r\n      return Promise.reject('action not support: ' + action)\r\n  }\r\n})\r\n\r\n// ==================== 初始化音源 ====================\r\n\r\nconst musicSources = {}\r\nMUSIC_SOURCE.forEach((item) => {\r\n  const nameMap = {\r\n    tx: 'QQ音乐',\r\n    wy: '网易云音乐',\r\n    kw: '酷我音乐',\r\n    kg: '酷狗音乐',\r\n    mg: '咪咕音乐',\r\n  }\r\n  musicSources[item] = {\r\n    name: nameMap[item] || item,\r\n    type: 'music',\r\n    actions: ['musicUrl'],\r\n    qualitys: MUSIC_QUALITY[item],\r\n  }\r\n})\r\n\r\nsend(EVENT_NAMES.inited, {\r\n  status: true,\r\n  openDevTools: false,\r\n  sources: musicSources,\r\n})\r\n\r\nconsole.log('[QQ音乐+网易云音乐+酷我+酷狗+咪咕聚合音源 v4.4.1] 已加载完成')\r\nconsole.log('[QQ音乐] 后端数: ' + TX_BACKENDS.length + ' Cookie: ' + (HAS_TX_COOKIE ? '已配置' : '未配置'))\r\nconsole.log('[网易云音乐] 后端数: ' + WY_BACKENDS.length + ' Cookie: ' + (HAS_WY_COOKIE ? '已配置' : '未配置'))\r\nconsole.log('[酷我音乐] 后端数: ' + KW_BACKENDS.length)\r\nconsole.log('[酷狗音乐] 后端数: ' + KG_BACKENDS.length + ' 主API: 长青海棠')\r\nconsole.log('[咪咕音乐] 后端数: ' + MG_BACKENDS.length)\r\n";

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
            console.warn("[杰翔聚合音源-网易云音乐] LX 音源初始化失败:", e && e.message);
        });
    }
    return __lxBootPromise;
}

module.exports = {
    platform: "杰翔聚合音源-网易云音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/lx2musicfree/%E6%9D%B0%E7%BF%94%E8%81%9A%E5%90%88%E9%9F%B3%E6%BA%90/%E7%BD%91%E6%98%93%E4%BA%91%E9%9F%B3%E4%B9%90/index.js",
    description: "网易云音乐 · LX 音源「杰翔聚合音源」移植(搜索=官方接口,取源=LX脚本)",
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
