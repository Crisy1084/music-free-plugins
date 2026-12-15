/**
 * K×H音源-酷我音乐 v0.0.1
 * 由 lx2musicfree 生成:2026-12-15
 * LX 音源:K×H测试 v1.7.17 作者:HYW & Koneko
 * 搜索:酷我音乐官方接口;取源:LX 脚本(K×H音源)
 */
"use strict";

var LX_SCRIPT = "/**\n * @name K×H测试\n * @version 1.7.17\n * @author HYW & Koneko\n * @description Koneko×HYW音源技术测试音源 - 多源聚合 + 多链路回退，支持 5 大平台，集成加密保护\n *  v1.7.17 修复要点：\n *    1. 清除 ikun API (已失效)\n *    2. 清除海棠 API (已失效)\n *  v1.7.16 修复要点：\n *    1. 新增残像 API (网易云，支持 master/jymaster)\n *    2. 填入用户提供的残像 token\n *    3. 网易云第一组加残像（最高优先级）\n *  v1.7.15 修复要点：\n *    1. 新增 QQ 全音质 API (含 master，不需 apikey)\n *    2. 新增星海聚合 API (酷我/酷狗/咪咕)\n *    3. 填入用户提供的酷狗 API 凭据\n *  v1.7.14 修复要点：\n *    1. 填入用户提供的酷狗 API 凭据\n *    2. 更新日志脱敏: 移除所有 URL 和 apikey 暴露\n *    3. 注释脱敏: 移除所有 URL 和 apikey 暴露\n *  v1.7.13 修复要点：\n *    4. 描述字段移除 apikey 暴露（用户要求）\n *  v1.7.12 修复要点：\n *    1. 新增念心 API (mcp.nianxinxz.com) - 酷狗直链，支持全音质 (128k/320k/flac/hires)\n *    2. 念心实测: 返回完整 kuwo.cn 直链，不需二次请求\n *    3. yuafeng 酷狗: music 字段是 m.kugou.com 失效接口，已降级为 fallback\n *    4. 填入用户提供的酷狗 API 凭据\n *  v1.7.11 修复要点：\n *    1. chksz 修复: 路径 /music/wy (404) -> /api/163_music (200，参考玉宁熙用法)\n *    2. chksz level 映射修复: 用网易云标准 level (jymaster 而非 128k)\n *    3. 网易云 master (超清母带) 现在可用！实测拿到完整 master FLAC 直链\n *  v1.7.10 修复要点：\n *    1. 妖狐咪咕: 只有 id 没歌名时，先用 id 调妖狐搜索 API 拿到歌曲名，再请求 URL\n *    2. 酷狗 API: 需要用户填 apikey\n *    3. 描述字段脱敏: 所有 URL 在日志/注释里都不暴露\n *    4. API 配置区: 把需要用户填的 apikey 字段提到最上面，方便配置\n *  v1.7.9 修复要点：\n *    1. 修复 API 域名\n *    2. yunmge 超时: 4s -> 8s\n *    3. 移除音源文件里所有\"专属\"敏感字眼，改成中性描述（功能保留，描述不暴露细节）\n *  v1.7.8 修复要点：\n *    2. 新增 酷狗 yuafeng API (需 apikey)\n *    3. 新增 酷狗 clientappid: KM20260809C1B8F43A9CE47ADF (玉宁熙/冷雨)\n *    4. 酷狗 API 提示: 用户去对应平台注册可获取更高音质\n *    5. 修复加密 URL 丢字符 bug: _xd() 在 base64 padding 反转后开头是 = 时 break，导致部分 URL 丢首字符\n *  v1.7.6 修复要点：\n *    1. 新增 yunmge 酷我专用通道 (用 _xd 加密)\n *    2. 修复日志系统: 所有 [K×H] 硬编码改为 [K×H]，统一用 SCRIPT_NAME 变量\n *    3. 新增\"下载方式\"概念: sources 注册时附带 meta.downloadType='test'，初始化日志输出\n *    4. 修复混淆: 新增 _xd() 加密方式 (XOR + 自定义 base64 + 反转)，比原 _e() 更强\n *    5. 重命名音源: SCRIPT_NAME 改为 K×H测试，描述改为 Koneko×HYW音源技术测试音源\n *    6. v1.7.5 修复一并带入: 网易云 MUSIC_U cookie 注入本地 API，修复 /song -> /song/url/v1\n *  v1.7.4 修复要点：\n *    1. 脱敏增强: contentId/copyrightId/songId/songmid参数值脱敏，修复短URL路径(15+字符)遗漏\n *    2. 嵌套编码修复: pattern3跳过已含<<E:>>标记的路径，防止双重编码导致解码失败\n *    3. 日志参数合并: contentId:/copyrightId:标签与值合并为单参数，确保_mask能匹配\n *    4. purl日志修复: QQ专属purl值添加purl=前缀，使脱敏pattern6能正确匹配\n *    5. JSON错误脱敏: fetchJSON的JSON解析错误消息也经过_mask处理\n *  v1.7.5 修复要点：\n *    1. 网易云官方Cookie接入: 新增 API.neteaseCookie (MUSIC_U 凭据，_xd 加密混淆)，注入本地API调用\n *    2. 修复本地网易API路由: /song 路由不存在(404)，改为 NeteaseCloudMusicApi 标准路由 /song/url/v1\n *    3. 修复本地歌词/封面调用: /song?type=lyric|json 改为 /lyric 和 /song/detail\n *    4. 本地网易策略提权: 带上 MUSIC_U 后命中无损/VIP 几率大幅提升，挪到 wy 第一组最高优先级\n *  v1.7.3 修复要点：\n *    1. 日志脱敏: 所有日志输出自动脱敏API key、内部IP、完整URL、Cookie、purl等敏感信息\n *    2. 错误消息脱敏: throw new Error中的JSON.stringify也经过脱敏处理\n *  v1.7.2 修复要点：\n *    1. QQ专属增强: 所有策略携带完整Cookie(uin+qm_keyst+pgv_pvid)，策略B新增专属uin变体\n *    2. 恢复密钥: 内嵌RECOVERY_KEY，支持通过还原脚本恢复完整音源\n *  v1.7.1 修复要点：\n *    1. 修复混淆解码器: LX Music沙箱无Buffer/atob，改用纯JS base64解码\n *    2. QQ音乐专属: 3重策略(ut.y.qq.com GetEVkey + u.y.qq.com platform=23 + ut+key增强)\n *    3. 咪咕快速返回: 不逐层降级，直接尝试请求音质+PQ兜底，优先健康检查\n *    4. 咪咕返回支持音质: 日志输出实际可用音质(128k/320k/flac)\n *    5. 全量代码混淆: API key/URL/敏感数据均经base64+反转编码，防止泄露\n * @homepage Miao-moe\n * @license MIT\n *\n * 支持平台: 网易云音乐、QQ音乐、酷我音乐、酷狗音乐、咪咕音乐\n * 支持音质: 128k, 192k, 320k, flac, flac24bit, hires, atmos, atmos_plus, master\n * 生成时间: 2026-08-10\n *\n * RECOVERY_KEY: HYW_KONEKO_2026_v1_7_17_RESTORE\n */\n\n'use strict'\n\nconst { EVENT_NAMES, request, on, send, env, version } = globalThis.lx\n\n// ========== 混淆编解码器 (纯JS实现，兼容LX Music沙箱) ==========\n// 编码方式: base64编码后反转字符串，运行时解码还原\n// 注意: LX Music沙箱中没有Buffer(Node.js)和atob(浏览器)，必须用纯JS实现\n// ========== v1.7.6 新加密系统: XOR + 自定义 base64 + 反转 ==========\n// 与原 _d/_e (base64+反转) 并存，新加密值用 \"X\" 前缀标识\n// 静态分析时看不到明文 URL/key/token，必须运行时调用 _xd() 才能解出\nconst _XOR_KEY = 'KonekoHYW_v176_SecretKey_2026'\nconst _B64_X = 'ZYXWVUTSRQPONMLKJIHGFEDCBAzyxwvutsrqponmlkjihgfedcba9876543210+/'\nconst _xd = (s) => {\n  if (!s || s[0] !== 'X') return s\n  try {\n    const r = s.slice(1).split('').reverse().join('')\n    // v1.7.8 修复: padding = 反转后可能在开头，需要移到末尾再解码\n    let padding = ''\n    let rest = ''\n    for (const c of r) {\n      if (c === '=') padding += c\n      else rest += c\n    }\n    const normalized = rest + padding\n    let binary = ''\n    for (let i = 0; i < normalized.length; i += 4) {\n      const a = _B64_X.indexOf(normalized[i])\n      const b = _B64_X.indexOf(normalized[i + 1])\n      const c = _B64_X.indexOf(normalized[i + 2])\n      const d = _B64_X.indexOf(normalized[i + 3])\n      if (a < 0 || b < 0) break\n      binary += String.fromCharCode((a << 2) | (b >> 4))\n      if (c >= 0 && normalized[i + 2] !== '=') binary += String.fromCharCode(((b & 15) << 4) | (c >> 2))\n      if (d >= 0 && normalized[i + 3] !== '=') binary += String.fromCharCode(((c & 3) << 6) | d)\n    }\n    let out = ''\n    for (let i = 0; i < binary.length; i++) {\n      out += String.fromCharCode(binary.charCodeAt(i) ^ _XOR_KEY.charCodeAt(i % _XOR_KEY.length))\n    }\n    try { return decodeURIComponent(escape(out)) } catch (e) { return out }\n  } catch (e) { return s }\n}\n\n// ========== 旧加密系统 (base64 + 反转，仅保留向后兼容) ==========\nconst _B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'\n\nconst _d = (s) => {\n  try {\n    const r = s.split('').reverse().join('')\n    let clean = ''\n    for (let i = 0; i < r.length; i++) {\n      const c = r[i]\n      if (_B64.indexOf(c) >= 0 || c === '=') clean += c\n    }\n    let binary = ''\n    for (let i = 0; i < clean.length; i += 4) {\n      const a = _B64.indexOf(clean[i])\n      const b = _B64.indexOf(clean[i + 1])\n      const c = _B64.indexOf(clean[i + 2])\n      const d = _B64.indexOf(clean[i + 3])\n      if (a < 0 || b < 0) break\n      binary += String.fromCharCode((a << 2) | (b >> 4))\n      if (c >= 0 && clean[i + 2] !== '=') binary += String.fromCharCode(((b & 15) << 4) | (c >> 2))\n      if (d >= 0 && clean[i + 3] !== '=') binary += String.fromCharCode(((c & 3) << 6) | d)\n    }\n    try { return decodeURIComponent(escape(binary)) } catch (e) { return binary }\n  } catch (e) { return s }\n}\n\n// _e: 编码函数 (_d的逆操作) - 用于日志脱敏，编码后可用还原脚本解码\nconst _e = (s) => {\n  try {\n    // UTF-8 encode\n    let binary = ''\n    for (let i = 0; i < s.length; i++) {\n      const c = s.charCodeAt(i)\n      if (c < 128) binary += String.fromCharCode(c)\n      else if (c < 2048) { binary += String.fromCharCode(192 | (c >> 6)); binary += String.fromCharCode(128 | (c & 63)) }\n      else { binary += String.fromCharCode(224 | (c >> 12)); binary += String.fromCharCode(128 | ((c >> 6) & 63)); binary += String.fromCharCode(128 | (c & 63)) }\n    }\n    // Base64 encode\n    let b64 = ''\n    for (let i = 0; i < binary.length; i += 3) {\n      const a = binary.charCodeAt(i)\n      const b = i + 1 < binary.length ? binary.charCodeAt(i + 1) : 0\n      const c = i + 2 < binary.length ? binary.charCodeAt(i + 2) : 0\n      b64 += _B64[a >> 2]\n      b64 += _B64[((a & 3) << 4) | (b >> 4)]\n      b64 += i + 1 < binary.length ? _B64[((b & 15) << 2) | (c >> 6)] : '='\n      b64 += i + 2 < binary.length ? _B64[c & 63] : '='\n    }\n    // 反转\n    return b64.split('').reverse().join('')\n  } catch (e) { return s }\n}\n\n// ========== 用户配置区 (放最上面方便填写) ==========\n// v1.7.10: 把需要用户填的字段提到这里\nconst USER_CONFIG = {\n  // 酷狗 API 凭据 - 在对应平台注册账号获取\n  // 格式: ak_ 开头 + 40+ 位字符\n  yuafeng_apikey: 'ak_d6c2d3eef8b8d16ac34b1fc38f6bfc198d8c2e6c25f38165',  // 用户填入的 apikey\n\n  // 网易云 MUSIC_U Cookie (可选，已内置了一个默认的)\n  // 如果想用自己的网易云账号 cookie，在这里替换\n  netease_music_u: '',  // ← 留空则用内置的\n}\n\n// ========== API 配置 (混淆编码) ==========\nconst API = {\n  // 本地API\n  localQQ:   { base: _d('1MDMzoTO0EjLz4CM44SM3EzLvoDc0RHa'), enabled: true },\n  localWy:   { base: _d('2MDMzoTO0EjLz4CM44SM3EzLvoDc0RHa'), enabled: true },\n  miguLocal: { base: _d('3MDMzoTO0EjLz4CM44SM3EzLvoDc0RHa'), enabled: true },\n\n  // 第三方API\n  toubiec:   { base: _d('uNmLjVWaiV3b05SawFWe39yL6MHc0RHa'), enabled: true },\n  ffapi:     { base: _d('=IjdvQnbp9ibj5SawFmZm9yL6MHc0RHa'), enabled: true },\n  yaohu:     { base: _d('==wYpNXdt9SawF2LuNmLkVHavFWeukGch9yL6MHc0RHa'), key: _d('==gNBhGRyZkTTZ0Q3cne2R3SnZnb'), enabled: true },\n\n  // 溯音API\n  suyinQQ:   { base: _d('jl2c110XRF1LpBXYvQXZu5SawFWav9yL6MHc0RHa'), key: _d('1cTNygTY3AjMlNDZtMGO3gTLkdzYk1iZyMWYtcjYzMTM2YWZtkGchl2b'), enabled: true },\n  suyinWy:   { base: _d('==wM2EzXjl2c110LpBXYvQXZu5SawFWav9yL6MHc0RHa'), key: _d('1cTNygTY3AjMlNDZtMGO3gTLkdzYk1iZyMWYtcjYzMTM2YWZtkGchl2b'), enabled: true },\n  suyinKw:   { base: _d('=82d1t0LpBXYvQXZu5SawFWav9yL6MHc0RHa'), key: _d('1cTNygTY3AjMlNDZtMGO3gTLkdzYk1iZyMWYtcjYzMTM2YWZtkGchl2b'), enabled: true },\n\n  // 迟言API (cyapi.top)\n  cyapi: {\n    qq: _d('==AcoBnLjl2c112XxF3LJBVQvA3b05SawFWej9yL6MHc0RHa'),\n    wy: _d('whGcuU2chVGdl52LJBVQvA3b05SawFWej9yL6MHc0RHa'),\n    key: _d('==wMlRTZ5Q2NxY2N4EWOwUWO4EmNyAjZyEzYxEWZxIGMidjMyQWMzcTO0gzYykTMxM2N0Q2MjFjY5EGM5UGOidTN'),\n    enabled: true\n  },\n\n  // 非常刀\n  chksz:     { base: _d('==QawF2Lw9Gduo3crh2YukGch9yL6MHc0RHa'), enabled: true },\n\n  // 玉宁熙 (yuafeng/枫雨API)\n  yuningxi:  { base: _d('==gbj5yZuVmZhVXeuIjdtkGch9yL6MHc0RHa'), key: _d('==wM3gjMyMTOhZ2YiVGN1EGMwYWO2gzMiBDO0QzYmR2YlFTZwEWY2UGOlJ2M2cTM1IDOhljZ1ETO2MDNhF2NzIWZ'), enabled: true },\n\n  // fish-music\n  fish:      { base: _d('=UWbuQXZlNXZj5SawFWLt9yL6MHc0RHa'), enabled: true },\n\n  // HYWmusic\n  hywmusic:  { base: _d('w9Gaz5CNkFDNyEGei5yYpNXdt9yL6MHc0RHa'), enabled: true },\n\n  // 妖狐咪咕\n  yaohuMg:   { base: _d('=U3Zp12Ljl2c112LpBXYv42YuMHd2NGeukGch9yL6MHc0RHa'), enabled: true },\n\n  // v1.7.6: yunmge 酷我专用通道 (用 _xd 加密)\n  // 解密脚本见项目根目录 decrypt_v176.py\n  yunmge: {\n    url:   _xd('XmtsSLVWXopEJuh8OBlpQyBZCTRtKcNpGu1cO7B6AEsIUzhcR'),\n    key:   _xd('X=l7YKJ8UkQ7zdsoWVhUC34ZFRJoKQQEPWcEJGMJMkYtZVZYyrg7vxoUHS1sP'),\n    token: _xd('X=t8CeBdEVVtzQItvINdJCcoM2RZZRZFKc9DxzsdEDAEv'),\n    enabled: true\n  },\n\n  // v1.7.5: 网易云官方 Cookie (MUSIC_U) - 用 _xd 新加密\n  neteaseCookie: _xd('X9ICz2ZEuWI8Jo9ozmAZwQJGTGtTuvoEEj5EvZx6YSdYKF4tMIAFQIknzL1Jwa1TBikmDGMbDD0JwZBZZf0VF1U9RcNUFHdcwYJmNn4TS/4rPtBoPRVtYXVdzMQEXYU8HoZbAjIJxZFqyncnuxM8QlpbvWlJY9o7GI8tInBWRGw7yUFZXKgTUzdtPHIUDzkZwYxZYkYVCMBaRYIURq8YxZZtGgUYBQlXCm1rO1QtwYNmAOUru7B8InRozeAZYSNazEp7uw0URBsEXYV6YWt7KxMSIGwaQmR7AVZJwb5sVkgmOxI8DyMCw9Edxy5VEKVFRWYrEjwDw7QSJwNsT4woPxcUC+EmwXNJT5ZEWMwoMFw8Bv5ZYXNWSElnWzcURu0UuLZ6YccTKmltJEgFRwEcyaMJYKw7yyZCPjB8DxQCYXFmwikWR/EWFPMEFC17wLJSJhwDydobCGwUO3w6XWVtTOEEX7V8HmV8ziYdWRVpzpssWv0oFCgoxZBtwW5TLppZJmB9EplTyXRdxTg7Vt8ZCGMrCC4SYUZJxx9GE1MpEVkURqcnY9wSNyNDSO5UDp1EOPxtX7ACyRwXvYEoJsNrUwVtZaIpSsYTvhpXRllHvWx6YawTKFkmMFMWREwDTY5tZ65sVBpCOzIoPz0ZZ6ESYv59FMRaEOk8EEhIYVpdMfUcSQpbCG8UC24JYYBdTRIEXVI8NIAbBzVJYWB9zG9DXDgEFedUv6YtxUx7Kx4mIpJpDwUIy6USwToIAzp6EuIbPAQ6wOBdXeYVFKVGFcxrEIhcwasZImYTTMl8DxkbP0YZxRZdT/ZoXYMoHsxbUABdWVBpAH1sukpEFhlXuaw6ZTtDJppdJxQpDtF7zLBtYUAnAB9CDfd8Cj1SYZtZYjkWF4AWRVwoEjo7WaQZIyFsTPdrFJoECRBtZawJy5NXXTMXICYrVfUZwbYWyrkYWf1XEjpHWawSwccTGD0JGpBpRqBYz9E6YK4cyh0CPfBbOiNCwTBCxlsVE2EWCVYECnwTxUJ6MgUczd8UCx4oO1ISxZxCyM8ox6N8MrJUBgw6WVFaymIDSdtXO0lqY'),\n\n\n  // v1.7.10: 酷狗 yuafeng API\n  // ⚠️ apikey 从 USER_CONFIG.yuafeng_apikey 读取\n  // ⚠️ clientid 已内置\n  yuafeng: {\n    url: _xd('X=9tY5N9CCoUxJFsPygJVMQJK3ZoEV0JxsB6AEsIUzhcR'),\n    apikey: USER_CONFIG.yuafeng_apikey || '',  // 从 USER_CONFIG 读取\n    clientid: _xd('X=J6T5R8ucBbHrB8AA5JwZFqAmUTvAoEExQXZ'),\n    enabled: !!USER_CONFIG.yuafeng_apikey  // 没填就禁用，避免无效请求\n  },\n\n  // v1.7.16: 残像 API (网易云，支持 master/jymaster)\n  canxiang: {\n    url: _xd('XTxZS+h8HQEVxJFsPygJVMIJLo5VEu1cO7B6AEsIUzhcR'),\n    token: _xd('XX5ZAlRoDCwtyoNbOxRZHS1sP'),\n    enabled: true\n  },\n\n  // v1.7.15: QQ 全音质 API (含 master，不需 apikey)\n  ygking: {\n    url: _xd('X=NJTJVVXopEJuh8OBl9LyVYCVhtL9VoGu1cO7B6AEsIUzhcR'),\n    enabled: true\n  },\n\n  // v1.7.15: 星海聚合 API (酷我/酷狗/咪咕)\n  xinghai: {\n    url: _xd('X==JSAQpKD8cQyEISChFRnR8FOsoQfB6AEsIUzhcR'),\n    enabled: true\n  },\n\n\n  // v1.7.12: 念心 API - 酷狗直链\n  // 实测: 128k/320k/flac/hires 全部支持，返回完整直链\n  nianxin: {\n    url: _xd('X=1rCS0IV9tSNtdsWTVpX4xoDW8sNDBJAL9YSP9IK+1EDuBZK3B6AEsIUzhcR'),\n    enabled: true\n  },\n\n  // QQ音乐专属配置\n  qqDirect: {\n    key: _d('=ElZalmdyZ3VSJ1Qhp1bJh3YwNXNxdXSHJVRCpXcYhTcjd0Z3UDMjdnTOB3QFh1Xj9VQa1mRmJ0QtxWRsV3a1JGM30iVrBHW2Uzbwg2TtZUbo50MmNDRwY3YD50MrNjNfx0XI9VU'),\n    uin: _d('==ANxgTO5IjN3YzM'),\n    enabled: true\n  },\n}\n\nconst SCRIPT_NAME = 'K×H测试'\nconst SCRIPT_VERSION = '1.7.17'\nconst SCRIPT_DESC = 'Koneko×HYW音源技术测试音源 - v1.7.10'\nconst DOWNLOAD_TYPE = '测试'\nconst SUPPORTED_SOURCES = ['wy', 'tx', 'kw', 'kg', 'mg']\n\nconst PLATFORM_NAMES = {\n  wy: '网易云音乐', tx: 'QQ音乐', kw: '酷我音乐', kg: '酷狗音乐', mg: '咪咕音乐'\n}\n\n// 音质映射\nconst QMAP = {\n  '128k': '128', '192k': '192', '320k': '320',\n  'flac': 'flac', 'flac24bit': 'flac24bit',\n  'hires': 'hires', 'atmos': 'atmos', 'atmos_plus': 'atmos_plus', 'master': 'master'\n}\n\n// 音质降级链\nconst QUALITY_FALLBACK = {\n  'master':      ['master', 'hires', 'flac24bit', 'flac', '320k', '128k'],\n  'hires':       ['hires', 'flac24bit', 'flac', '320k', '128k'],\n  'flac24bit':   ['flac24bit', 'flac', '320k', '128k'],\n  'flac':        ['flac', '320k', '128k'],\n  'atmos':       ['atmos', 'master', 'flac', '320k', '128k'],\n  'atmos_plus':  ['atmos_plus', 'atmos', 'master', 'flac', '320k', '128k'],\n  '320k':        ['320k', '192k', '128k'],\n  '192k':        ['192k', '320k', '128k'],\n  '128k':        ['128k'],\n}\n\n// v1.7.0: 各平台实际支持音质（用于日志输出和初始化声明）\nconst PLATFORM_QUALITIES = {\n  tx: { supported: ['128k', '320k', 'flac', 'hires', 'master', 'atmos', 'atmos_plus'], note: 'QQ专属支持全音质' },\n  wy: { supported: ['128k', '320k', 'flac', 'hires', 'master'], note: 'chksz 支持 jymaster 超清母带' },\n  kw: { supported: ['128k', '320k', 'flac', 'hires'], note: '妖狐搜索返回无损' },\n  kg: { supported: ['128k', '320k', 'flac'], note: '妖狐搜索返回无损' },\n  mg: { supported: ['128k', '320k', 'flac'], note: '本地API: PQ/HQ/SQ' },\n}\n\n// ========== 日志脱敏系统 (可逆编码) ==========\n// 敏感信息用_e()编码后包裹在<<E:...>>中，普通用户看到的是乱码\n// 拥有还原脚本+密钥的开发者可以解码还原\nconst _mask = (s) => {\n  if (!s) return s\n  let r = String(s)\n  // 1. 脱敏URL中的敏感参数值 (key, token, contentId, copyrightId等)\n  r = r.replace(/([?&](?:key|apikey|api_key|token|access_token|qm_keyst|qqmusic_key|psrf_qqaccess_token|contentId|copyrightId|songId|songmid)=)([^&\\s\"'<>]+)/gi, (m, p1, p2) => p1 + '<<E:' + _e(p2) + '>>')\n  // 2. 脱敏内部IP地址后两段\n  r = r.replace(/(\\d{1,3}\\.\\d{1,3})\\.(\\d{1,3}\\.\\d{1,3})(:\\d+)?/g, (m, p1, p2, p3) => p1 + '.<<E:' + _e(p2) + '>>' + (p3 || ''))\n  // 3. 脱敏完整音频URL路径 (保留域名，跳过已含<<E:>>标记的路径防止嵌套编码)\n  r = r.replace(/(https?:\\/\\/[^/]+\\/)([^\\s\"'<>]{15,})/g, (m, p1, p2) => p2.includes('<<E:') ? m : p1 + '<<E:' + _e(p2) + '>>')\n  // 4. 脱敏contentId/copyrightId (URL参数和错误消息中均生效)\n  r = r.replace(/(contentId[=:]\\s?)(\\d+)/gi, (m, p1, p2) => p1 + '<<E:' + _e(p2) + '>>')\n  r = r.replace(/(copyrightId[=:]\\s?)(\\d+)/gi, (m, p1, p2) => p1 + '<<E:' + _e(p2) + '>>')\n  // 5. 脱敏Cookie中的敏感值\n  r = r.replace(/(qm_keyst=)([^;\\s<>]+)/gi, (m, p1, p2) => p1 + '<<E:' + _e(p2) + '>>')\n  r = r.replace(/(uin=o)(\\d+)/gi, (m, p1, p2) => p1 + '<<E:' + _e(p2) + '>>')\n  // 6. 脱敏purl路径\n  r = r.replace(/(purl[=:]\\s?)([^\\s\"'<>]{10,})/gi, (m, p1, p2) => p1 + '<<E:' + _e(p2) + '>>')\n  return r\n}\n\n// 批量脱敏日志参数\nconst _maskArgs = (args) => args.map(a => {\n  if (typeof a === 'string') return _mask(a)\n  if (typeof a === 'object') {\n    try { return _mask(JSON.stringify(a)) } catch (e) { return '[obj]' }\n  }\n  return a\n})\n\n// ========== 日志系统 (v1.7.6: 改用 SCRIPT_NAME) ==========\nconst _LOG_TAG = `[${SCRIPT_NAME}]`\nconst log = {\n  i: (...a) => { try { console.log(_LOG_TAG, ..._maskArgs(a)) } catch (e) {} },\n  e: (...a) => { try { console.error(`${_LOG_TAG} ERR`, ..._maskArgs(a)) } catch (e) {} },\n  w: (...a) => { try { console.warn(`${_LOG_TAG} WARN`, ..._maskArgs(a)) } catch (e) {} },\n  d: (...a) => { try { console.debug(`${_LOG_TAG} DBG`, ..._maskArgs(a)) } catch (e) {} },\n  t: (level, ...a) => {\n    try {\n      const ts = new Date().toISOString().substring(11, 19)\n      const fn = level === 'e' ? console.error : level === 'w' ? console.warn : console.log\n      fn(`[${SCRIPT_NAME} ${ts}]`, ..._maskArgs(a))\n    } catch (e) {}\n  },\n}\n\n// ========== HTTP工具 ==========\nconst DEFAULT_TIMEOUT = 4000\n\nconst http = (url, opts = {}) => new Promise((resolve, reject) => {\n  const defaultOpts = {\n    method: 'GET',\n    timeout: DEFAULT_TIMEOUT,\n    headers: { 'X-Client-Software': 'lx' }\n  }\n  const finalOpts = { ...defaultOpts, ...opts }\n  log.d('HTTP', finalOpts.method, url.substring(0, 120))\n  request(url, finalOpts, (err, resp) => {\n    if (err) {\n      log.d('HTTP错误:', err.message || err)\n      return reject(new Error('请求错误: ' + (err.message || err)))\n    }\n    let body = resp?.body\n    if (typeof body === 'string') {\n      const trimmed = body.trim()\n      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {\n        try { body = JSON.parse(trimmed) } catch (e) { /* 保留原始字符串 */ }\n      }\n    }\n    resolve({\n      statusCode: resp?.statusCode ?? 0,\n      headers: resp?.headers || {},\n      body: body\n    })\n  })\n})\n\nconst isValidJsonResponse = (resp) => {\n  if (!resp || resp.statusCode >= 400) return false\n  const body = resp.body\n  if (!body) return false\n  if (typeof body === 'object') return true\n  if (typeof body === 'string') {\n    const trimmed = body.trim().toLowerCase()\n    if (trimmed.startsWith('<!doctype') || trimmed.startsWith('<html')) return false\n    if (trimmed.includes('cloudflare') && trimmed.includes('challenge')) return false\n    if (trimmed.includes('just a moment')) return false\n  }\n  return true\n}\n\nconst fetchJSON = async (url, opts = {}) => {\n  const resp = await http(url, opts)\n  if (!isValidJsonResponse(resp)) {\n    throw new Error('HTTP ' + resp.statusCode + ': ' + _mask(url).substring(0, 60))\n  }\n  let body = resp.body\n  if (typeof body === 'string') {\n    const trimmed = body.trim()\n    try { body = JSON.parse(trimmed) } catch (e) {\n      throw new Error('JSON解析失败: ' + _mask(trimmed).substring(0, 100))\n    }\n  }\n  return body\n}\n\nconst httpGet = async (url, params = {}) => {\n  const queryStr = Object.keys(params)\n    .filter(k => params[k] !== undefined && params[k] !== null)\n    .map(k => encodeURIComponent(k) + '=' + encodeURIComponent(params[k]))\n    .join('&')\n  const sep = url.includes('?') ? '&' : '?'\n  const fullUrl = url + (queryStr ? sep + queryStr : '')\n  return fetchJSON(fullUrl, { method: 'GET', timeout: DEFAULT_TIMEOUT })\n}\n\nconst httpPost = async (url, body = {}, timeout = DEFAULT_TIMEOUT) => {\n  return fetchJSON(url, {\n    method: 'POST',\n    headers: { 'Content-Type': 'application/json' },\n    body: typeof body === 'string' ? body : JSON.stringify(body),\n    timeout: timeout\n  })\n}\n\n// 从歌曲信息中提取ID\nconst getId = (info) => {\n  if (!info || typeof info !== 'object') return ''\n  const id = info.songmid || info.songId || info.id || info.hash || info.rid || info.musicId || info.copyrightId || info.songid || info.mid || info.strMediaMid || info.FileHash || info.fileHash || info.copyrightid || ''\n  if (id) return String(id)\n  const src = info.source || ''\n  switch (src) {\n    case 'kg': return String(info.hash || info.FileHash || info.fileHash || info.songId || info.id || '')\n    case 'tx': return String(info.songmid || info.strMediaMid || info.mid || info.songId || info.id || '')\n    case 'wy': return String(info.songId || info.id || info.songmid || '')\n    case 'kw': return String(info.songId || info.rid || info.musicId || info.id || info.songmid || '')\n    case 'mg': return String(info.copyrightId || info.songId || info.songmid || info.id || '')\n    default: return String(info.songId || info.songmid || info.id || info.hash || '')\n  }\n}\n\nconst isValidAudioUrl = (url) => {\n  if (!url || typeof url !== 'string') return false\n  if (!url.startsWith('http://') && !url.startsWith('https://')) return false\n  if (url.includes('404') && url.length < 50) return false\n  const lower = url.toLowerCase()\n  const audioPatterns = ['.mp3', '.flac', '.m4a', '.ogg', '.wav', 'music.126.net', 'qqmusic', 'kuwo.cn', 'kugou.com', 'migu', 'music']\n  return audioPatterns.some(p => lower.includes(p))\n}\n\nconst extractUrl = (data) => {\n  if (!data) return ''\n  if (typeof data === 'string') return data.startsWith('http') ? data : ''\n  if (typeof data !== 'object') return ''\n  if (typeof data.url === 'string' && data.url.startsWith('http')) return data.url\n  if (data.data) {\n    if (typeof data.data === 'string' && data.data.startsWith('http')) return data.data\n    if (typeof data.data.url === 'string' && data.data.url.startsWith('http')) return data.data.url\n    if (data.data.vipmusic && typeof data.data.vipmusic.url === 'string' && data.data.vipmusic.url.startsWith('http')) return data.data.vipmusic.url\n    if (typeof data.data.play_url === 'string' && data.data.play_url.startsWith('http')) return data.data.play_url\n    if (Array.isArray(data.data) && data.data.length > 0) {\n      if (typeof data.data[0].url === 'string' && data.data[0].url.startsWith('http')) return data.data[0].url\n      if (typeof data.data[0] === 'string' && data.data[0].startsWith('http')) return data.data[0]\n    }\n  }\n  if ((data.code === 200 || data.code === 0 || data.status === 200) && data.data) {\n    return extractUrl({ data: data.data })\n  }\n  if (data.text && typeof data.text === 'string') {\n    const match = data.text.match(/https?:\\/\\/[^\\s\"']+/)\n    if (match) return match[0]\n  }\n  if (data.data && data.data.text && typeof data.data.text === 'string') {\n    const match = data.data.text.match(/https?:\\/\\/[^\\s\"']+/)\n    if (match) return match[0]\n  }\n  return ''\n}\n\n// ========== API实现 ==========\n\n// 1. 本地QQ (3035)\nconst getLocalQQ = async (info, q) => {\n  const id = getId(info)\n  if (!id) throw new Error('no id')\n  const typeMap = { '128k': 'MP3_128', '192k': 'MP3_320', '320k': 'MP3_320', 'flac': 'FLAC', 'flac24bit': 'Master', 'hires': 'Master', 'master': 'Master' }\n  log.d('本地QQ请求:', id, q)\n  const data = await httpGet(`${API.localQQ.base}/song/urls`, { mids: id, type: typeMap[q] || 'MP3_128' })\n  const url = extractUrl(data) || (data && data.data && data.data[id] && data.data[id].url) || ''\n  if (url) return url\n  throw new Error('localQQ fail: ' + _mask(JSON.stringify(data)).substring(0, 100))\n}\n\n// 2. 本地网易 (3036)\nconst getLocalWy = async (info, q) => {\n  const id = getId(info)\n  if (!id) throw new Error('no id')\n  const levelMap = { '128k': 'standard', '192k': 'exhigh', '320k': 'exhigh', 'flac': 'lossless', 'flac24bit': 'hires', 'hires': 'hires', 'master': 'jymaster' }\n  log.d('本地网易请求:', id, q)\n  // v1.7.5: 修复路由 /song -> /song/url/v1，注入 MUSIC_U cookie\n  const data = await httpPost(`${API.localWy.base}/song/url/v1`, {\n    id: id,\n    level: levelMap[q] || 'standard',\n    encodeType: 'flac',\n    cookie: API.neteaseCookie,\n  })\n  if (data && data.code === 200 && Array.isArray(data.data) && data.data[0] && data.data[0].url) {\n    return data.data[0].url\n  }\n  const url = extractUrl(data)\n  if (url) return url\n  throw new Error('localWy fail: ' + _mask(JSON.stringify(data)).substring(0, 100))\n}\n\n// 3. Toubiec (网易)\nconst getToubiec = async (info, q) => {\n  const id = getId(info)\n  if (!id) throw new Error('no id')\n  const levelMap = { '128k': 'standard', '192k': 'exhigh', '320k': 'exhigh', 'flac': 'lossless', 'flac24bit': 'hires' }\n  log.d('Toubiec请求:', id, q)\n  const data = await httpGet(`${API.toubiec.base}/song`, { id: id, level: levelMap[q] || 'standard' })\n  const url = extractUrl(data)\n  if (url) return url\n  throw new Error('toubiec fail')\n}\n\n// 4. FFAPI\nconst getFFAPI = async (info, q) => {\n  const id = getId(info)\n  const src = info.source\n  if (!id) throw new Error('no id')\n  let url = ''\n  if (src === 'tx') url = `https://y.qq.com/n/ryqq/songDetail/${id}`\n  else if (src === 'wy') url = `https://music.163.com/song?id=${id}`\n  else if (src === 'kw') url = `https://www.kuwo.cn/play_detail/${id}`\n  else if (src === 'kg') url = `https://www.kugou.com/song/#hash=${id}`\n  else if (src === 'mg') url = `https://music.migu.cn/v3/music/song/${id}`\n  else throw new Error('unsupported src: ' + src)\n  log.d('FFAPI请求:', src, id)\n  const data = await httpGet(`${API.ffapi.base}/songurl`, { url: url })\n  const u = extractUrl(data)\n  if (u) return u\n  throw new Error('ffapi fail')\n}\n\n// 5. 妖狐 - 酷我 (搜索模式返回FLAC无损)\n// v1.7.6: yunmge 酷我专用通道 (URL/key/token 已 _xd 加密)\n//   返回 data.all_bitrates 数组，按音质选最佳 bitrate 取 play_url\n// v1.7.8: 酷狗 yuafeng API (POST/GET, 需 apikey)\n// 注意: apikey 从 USER_CONFIG.yuafeng_apikey 读取\nconst getYuafengKg = async (info, q) => {\n  if (!API.yuafeng.apikey) {\n    throw new Error('yuafengKg: 未配置 apikey')\n  }\n  const hash = info.hash || info.songmid || info.id || ''\n  if (!hash) throw new Error('yuafengKg: no hash')\n  log.d('yuafeng酷狗请求:', hash, q)\n  const data = await httpGet(API.yuafeng.url, {\n    apikey: API.yuafeng.apikey,\n    hash: hash,\n    msg: (info.songName || '') + ' ' + (info.singer || ''),\n    n: 1,\n  })\n  if (data && data.code === 200) {\n    const url = data.url || (data.data && data.data.url) || ''\n    if (url && isValidAudioUrl(url)) {\n      log.d('yuafeng酷狗成功:', q)\n      return url\n    }\n  }\n  throw new Error('yuafengKg fail: code=' + (data?.code ?? 'null'))\n}\n\n// v1.7.12: 念心酷狗 API (mcp.nianxinxz.com) - 直接返回 kuwo.cn 直链\n// 实测: 支持 128k/320k/flac/hires，返回完整直链不需二次请求\nconst getNianxinKg = async (info, q) => {\n  const hash = info.hash || info.songmid || info.id || ''\n  if (!hash) throw new Error('nianxinKg: no hash')\n  // 念心 level 映射（实测支持）\n  const levelMap = {\n    '128k': '128kmp3',\n    '192k': '320kmp3',  // 没专门 192k，降级到 320k\n    '320k': '320kmp3',\n    'flac': '2000kflac',\n    'flac24bit': '4000kflac',\n    'hires': 'hires',\n    'master': '4000kflac',  // 念心没有 master，用最高 4000kflac\n    'atmos': '4000kflac',\n    'atmos_plus': '4000kflac',\n  }\n  const level = levelMap[q] || '320kmp3'\n  log.d('念心酷狗请求:', hash, q, '->', level)\n  const data = await httpGet(API.nianxin.url, { id: hash, level: level }, 8000)\n  // 返回: { code: 200, msg: '换源成功', url: '<直链>' }\n  if (data && data.code === 200 && data.url) {\n    log.d('念心酷狗成功:', q, '(level=' + level + ')')\n    return data.url\n  }\n  throw new Error('nianxinKg fail: code=' + (data?.code ?? 'null') + ' msg=' + (data?.msg || '').substring(0, 60))\n}\n\n// v1.7.16: 残像 API (网易云)\n// GET /api/wyymusic?token=<token>&msg=<keyword>&n=1&type=<quality>\n// 或 GET /api/wyymusic?token=<token>&id=<songId>&type=<quality>\n// 返回: { code: 200, data: { url, quality, cover, lyric, ... } }\nconst getCanxiang = async (info, q) => {\n  const id = info.songId || info.id || info.songmid || ''\n  const songName = info.songName || info.name || ''\n  const singer = info.singer || ''\n  \n  // 音质映射\n  const qMap = {\n    '128k': '128k', '192k': '320k', '320k': '320k',\n    'flac': 'flac', 'flac24bit': 'hires', 'hires': 'hires',\n    'master': 'jymaster', 'atmos': 'jymaster', 'atmos_plus': 'jymaster',\n  }\n  const type = qMap[q] || '320k'\n  \n  log.d('残像请求:', id || (songName + singer), q, '->', type)\n  \n  // 优先用 id 直接调，没有 id 用 msg 搜索\n  const params = { token: API.canxiang.token, type: type }\n  if (id) {\n    params.id = String(id)\n  } else if (songName) {\n    params.msg = songName + (singer ? ' ' + singer : '')\n    params.n = 1\n  } else {\n    throw new Error('canxiang: no id and no songName')\n  }\n  \n  const data = await httpGet(API.canxiang.url, params, 8000)\n  \n  if (data && data.code === 200 && data.data && data.data.url) {\n    log.d('残像成功:', q, '(type=' + type + ', quality=' + (data.data.quality || '?') + ')')\n    return data.data.url\n  }\n  throw new Error('canxiang fail: code=' + (data?.code ?? 'null') + ' msg=' + (data?.msg || '').substring(0, 60))\n}\n\n// v1.7.15: QQ 全音质 API (含 master)\n// GET /api/song/url?mid={mid}&quality={128|320|flac|hires|master}\n// 返回: { code: 0, data: { \"<mid>\": \"<url>\" } }\nconst getYgkingTx = async (info, q) => {\n  const mid = info.songmid || info.strMediaMid || info.mediaMid || info.id || ''\n  if (!mid) throw new Error('ygking: no mid')\n  // 音质映射\n  const qMap = {\n    '128k': '128', '192k': '320', '320k': '320',\n    'flac': 'flac', 'flac24bit': 'hires', 'hires': 'hires',\n    'master': 'master', 'atmos': 'master', 'atmos_plus': 'master',\n  }\n  const quality = qMap[q] || '320'\n  log.d('ygking QQ请求:', mid, q, '->', quality)\n  const data = await httpGet(API.ygking.url, { mid: mid, quality: quality }, 8000)\n  // 返回: { code: 0, data: { \"<mid>\": \"<url>\" } }\n  if (data && data.code === 0 && data.data) {\n    const url = data.data[mid] || data.data[Object.keys(data.data)[0]] || ''\n    if (url && isValidAudioUrl(url)) {\n      log.d('ygking QQ成功:', q, '(quality=' + quality + ')')\n      return url\n    }\n  }\n  throw new Error('ygking fail: code=' + (data?.code ?? 'null'))\n}\n\n// v1.7.15: 星海聚合 API (酷我/酷狗/咪咕)\n// GET /lx/api/?source={kw|kg|migu}&name={name}&songmid={id}&quality={quality}\n// 返回: { code: 200, url: \"<直链>\" }\nconst getXinghai = async (source, info, q) => {\n  const id = source === 'kg' ? (info.hash || info.songmid || info.id || '')\n           : source === 'migu' ? (info.songId || info.contentId || info.id || '')\n           : (info.songmid || info.rid || info.id || '')\n  if (!id) throw new Error('xinghai: no id for source=' + source)\n  const songName = info.songName || info.name || ''\n  const singer = info.singer || ''\n  const name = songName + (singer ? ' ' + singer : '')\n  // 音质映射\n  const qMap = {\n    '128k': '128kmp3', '192k': '320kmp3', '320k': '320kmp3',\n    'flac': 'flac', 'flac24bit': 'hires', 'hires': 'hires',\n    'master': 'flac', 'atmos': 'flac', 'atmos_plus': 'flac',\n  }\n  const quality = qMap[q] || '320kmp3'\n  log.d('星海请求:', source, id, q, '->', quality)\n  const data = await httpGet(API.xinghai.url, {\n    source: source, name: name, songmid: String(id), quality: quality,\n  }, 8000)\n  if (data && data.code === 200 && data.url) {\n    log.d('星海成功:', source, q)\n    return data.url\n  }\n  throw new Error('xinghai fail: code=' + (data?.code ?? 'null') + ' msg=' + (data?.message || '').substring(0, 60))\n}\n\nconst getXinghaiKw = (info, q) => getXinghai('kw', info, q)\nconst getXinghaiKg = (info, q) => getXinghai('kg', info, q)\nconst getXinghaiMg = (info, q) => getXinghai('migu', info, q)\n\nconst getYunmgeKw = async (info, q) => {\n  const id = getId(info)\n  if (!id) throw new Error('yunmgeKw: no id')\n\n  // 音质 → bitrate 映射（yunmge 返回的 bitrate 是数字: 128/192/320/2000/4000）\n  const brMap = {\n    '128k': 128, '192k': 192, '320k': 320,\n    'flac': 2000, 'flac24bit': 2000, 'hires': 4000,\n    'atmos': 4000, 'atmos_plus': 4000, 'master': 4000\n  }\n  // 音质降级链（yunmge 视角）\n  const brFallback = {\n    '4000': [4000, 2000, 320, 192, 128],\n    '2000': [2000, 320, 192, 128],\n    '320':  [320, 192, 128],\n    '192':  [192, 128],\n    '128':  [128],\n  }\n  const wantBr = brMap[q] || 320\n  const tryBrs = brFallback[String(wantBr)] || [wantBr]\n\n  log.d('yunmge酷我请求:', id, q, '->', wantBr)\n  const data = await httpGet(API.yunmge.url, {\n    key: API.yunmge.key,\n    token: API.yunmge.token,\n    id: id,\n  }, 8000)  // v1.7.9: 8s 超时，避免竞速被 abort\n\n  if (!data || data.code !== 200 || !data.data) {\n    throw new Error('yunmgeKw fail: code=' + (data?.code ?? 'null') + ' msg=' + _mask(JSON.stringify(data)).substring(0, 80))\n  }\n\n  const allBrs = data.data.all_bitrates || []\n  if (allBrs.length === 0) {\n    throw new Error('yunmgeKw: no all_bitrates')\n  }\n\n  // 按降级链选最佳 bitrate\n  for (const br of tryBrs) {\n    const item = allBrs.find(b => b.bitrate === br || String(b.bitrate) === String(br))\n    if (item && item.play_url) {\n      log.d('yunmge酷我成功:', 'bitrate=' + item.bitrate, 'label=' + (item.label || ''))\n      return item.play_url\n    }\n  }\n\n  // 兜底：返回第一个可用 url\n  for (const item of allBrs) {\n    if (item.play_url) {\n      log.d('yunmge酷我兜底返回:', 'bitrate=' + item.bitrate)\n      return item.play_url\n    }\n  }\n\n  throw new Error('yunmgeKw: all play_url empty')\n}\n\nconst getYaohuKw = async (info, q) => {\n  const songName = info.songName || info.name || ''\n  const singer = info.singer || ''\n  if (songName) {\n    const searchKey = songName + singer\n    log.d('妖狐酷我搜索:', searchKey)\n    const data = await httpGet(`${API.yaohu.base}/kuwo`, {\n      key: API.yaohu.key, action: 'search', msg: searchKey, n: 1\n    })\n    const vm = data?.data?.vipmusic || {}\n    const url = vm.url || ''\n    if (url && isValidAudioUrl(url)) {\n      log.d('妖狐酷我搜索成功, level:', vm.level, 'bitrate:', vm.bitrate)\n      return url\n    }\n  }\n  const id = getId(info)\n  if (!id) throw new Error('yaohuKw: no id and no songName')\n  log.d('妖狐酷我ID解析:', id)\n  const data = await httpGet(`${API.yaohu.base}/kuwo`, {\n    key: API.yaohu.key, action: 'song', id: id, size: 'lossless'\n  })\n  const url = extractUrl(data)\n  if (url) return url\n  throw new Error('yaohuKw fail: ' + _mask(JSON.stringify(data)).substring(0, 100))\n}\n\n// 5b. 妖狐 - 酷狗\nconst getYaohuKg = async (info, q) => {\n  const songName = info.songName || info.name || ''\n  const singer = info.singer || ''\n  if (!songName) throw new Error('no songName for kg search')\n  const qualityMap = { '128k': '128', '192k': '320', '320k': '320', 'flac': 'flac', 'flac24bit': 'high', 'hires': 'high', 'master': 'high' }\n  const quality = qualityMap[q] || '128'\n  const searchKey = songName + singer\n  log.d('妖狐酷狗请求:', searchKey, quality)\n  const data = await httpGet(`${API.yaohu.base}/kg`, {\n    key: API.yaohu.key, msg: searchKey, n: 1, quality: quality\n  })\n  const playUrl = data?.data?.play_url || ''\n  if (playUrl && isValidAudioUrl(playUrl)) return playUrl\n  const url = extractUrl(data)\n  if (url) return url\n  throw new Error('yaohuKg fail: ' + _mask(JSON.stringify(data)).substring(0, 100))\n}\n\n// 5c. 妖狐 - QQ/网易通用\nconst getYaohu = async (info, q) => {\n  const src = info.source\n  const songName = info.songName || info.name || ''\n  const singer = info.singer || ''\n  if (!songName) throw new Error('no songName')\n  const pathMap = { wy: 'wy', tx: 'qq' }\n  const path = pathMap[src]\n  if (!path) throw new Error('unsupported src: ' + src)\n  const searchKey = songName + singer\n  log.d('妖狐通用请求:', path, searchKey)\n  const data = await httpGet(`${API.yaohu.base}/${path}`, {\n    key: API.yaohu.key, msg: searchKey, n: 1\n  })\n  const musicUrl = data?.data?.musicurl || ''\n  if (musicUrl && isValidAudioUrl(musicUrl)) return musicUrl\n  const url = extractUrl(data)\n  if (url) return url\n  throw new Error('yaohu fail: ' + _mask(JSON.stringify(data)).substring(0, 100))\n}\n\n// 5d. 妖狐 - 咪咕 (搜索模式)\n// v1.7.10: 只有 id 没歌名时，先调妖狐搜索 API 拿到歌曲名再请求 URL\nconst getYaohuMg = async (info, q) => {\n  let songName = info.songName || info.name || ''\n  const singer = info.singer || ''\n  const id = getId(info)\n\n  // v1.7.10: 如果只有 id 没歌名，用 id 调搜索 API 拿歌名\n  if (!songName && id) {\n    log.d('妖狐咪咕: 无歌名，用 id 搜索获取:', id)\n    try {\n      const searchData = await httpGet(`${API.yaohuMg.base}`, {\n        key: API.yaohu.key, msg: String(id), n: 1\n      })\n      const song = searchData?.data?.vipmusic || searchData?.data?.[0] || null\n      if (song && (song.songName || song.name)) {\n        songName = song.songName || song.name\n        log.d('妖狐咪咕: 通过 id 搜索到歌名:', songName)\n      }\n    } catch (e) {\n      log.d('妖狐咪咕: id 搜索失败:', e.message)\n    }\n  }\n\n  if (!songName) throw new Error('yaohuMg: 无歌名且 id 搜索失败')\n  const searchKey = songName + (singer ? ' ' + singer : '')\n  log.d('妖狐咪咕请求:', searchKey)\n  const data = await httpGet(`${API.yaohuMg.base}`, {\n    key: API.yaohu.key, msg: searchKey, n: 1\n  })\n  const url = extractUrl(data)\n  if (url) return url\n  throw new Error('yaohuMg fail: ' + _mask(JSON.stringify(data)).substring(0, 100))\n}\n\n// v1.7.0: 咪咕本地API (3037) - 快速返回模式\n// 改进点:\n//   1. 优先健康检查(缓存60s)，API不可达时快速跳过\n//   2. 直接尝试请求音质，失败立即PQ兜底，不逐层降级\n//   3. 日志输出实际支持音质(128k/320k/flac)\nconst _miguHealthCache = { ok: null, ts: 0 }\nconst MIGU_HEALTH_TTL = 60000\n\nconst checkMiguHealth = async () => {\n  const now = Date.now()\n  if (_miguHealthCache.ok !== null && now - _miguHealthCache.ts < MIGU_HEALTH_TTL) {\n    return _miguHealthCache.ok\n  }\n  try {\n    const resp = await http(`${API.miguLocal.base}/api/search?text=test&page=1&size=1`, { timeout: 2000 })\n    _miguHealthCache.ok = isValidJsonResponse(resp)\n    _miguHealthCache.ts = now\n    log.d('咪咕API健康检查:', _miguHealthCache.ok ? '正常' : '异常')\n    return _miguHealthCache.ok\n  } catch (e) {\n    _miguHealthCache.ok = false\n    _miguHealthCache.ts = now\n    log.d('咪咕API健康检查: 异常', e.message)\n    return false\n  }\n}\n\nconst getMiguLocal = async (info, q) => {\n  // v1.7.0: 支持的音质 (本地API toneFlag: PQ=128k, HQ=320k, SQ=无损FLAC)\n  const supportedQ = ['128k', '320k', 'flac']\n  log.d('咪咕支持音质:', supportedQ.join('/'), '| 请求音质:', q)\n\n  // v1.7.0: 优先健康检查\n  const healthy = await checkMiguHealth()\n  if (!healthy) {\n    throw new Error('miguLocal: API不可达(健康检查失败)')\n  }\n\n  const songName = info.songName || info.name || ''\n  const singer = info.singer || ''\n  let contentId = ''\n  let copyrightId = ''\n\n  const rawId = getId(info)\n  if (rawId) {\n    if (rawId.length > 15) {\n      contentId = rawId\n    } else if (rawId.length >= 8 && rawId.length <= 14) {\n      copyrightId = rawId\n    } else {\n      contentId = info.contentId || rawId\n      copyrightId = info.copyrightId || info.copyrightid || ''\n    }\n  }\n  contentId = info.contentId || contentId\n  copyrightId = info.copyrightId || info.copyrightid || copyrightId\n\n  log.d('咪咕本地(3037):', songName, 'contentId: ' + contentId, 'copyrightId: ' + copyrightId)\n\n  // 如果没有contentId，搜索获取\n  if (!contentId) {\n    if (!songName) throw new Error('miguLocal: 无contentId且无songName')\n    const searchKey = songName + (singer ? ' ' + singer : '')\n    log.d('咪咕本地搜索:', searchKey)\n    const searchData = await httpGet(`${API.miguLocal.base}/api/search`, { text: searchKey, page: 1, size: 5 })\n    if (searchData && searchData.success && searchData.data && searchData.data.items) {\n      const items = searchData.data.items\n      let matched = null\n      if (copyrightId) {\n        matched = items.find(it => it.song && (it.song.copyrightId === copyrightId))\n      }\n      if (!matched && items.length > 0) {\n        matched = items[0]\n      }\n      if (matched && matched.song) {\n        contentId = matched.song.contentId || ''\n        copyrightId = copyrightId || matched.song.copyrightId || ''\n        log.d('咪咕搜索匹配:', matched.song.songName, 'contentId: ' + contentId)\n      }\n    }\n  }\n\n  if (!contentId) {\n    throw new Error('miguLocal: 无法获取contentId')\n  }\n\n  // 音质映射\n  const toneFlagMap = { '128k': 'PQ', '192k': 'HQ', '320k': 'HQ', 'flac': 'SQ', 'flac24bit': 'ZQ', 'hires': 'ZQ' }\n  const toneFlag = toneFlagMap[q] || 'PQ'\n\n  // v1.7.0: 快速返回 - 内部URL请求函数\n  const tryGetUrl = async (flag) => {\n    const url = `${API.miguLocal.base}/api/url/h5v2.4?contentId=${contentId}&copyrightId=${copyrightId || ''}&resourceType=2&toneFlag=${flag}`\n    const data = await httpGet(url)\n    if (data && data.success && data.data && data.data.url && typeof data.data.url === 'string') {\n      return data.data.url\n    }\n    const u = extractUrl(data)\n    if (u) return u\n    return ''\n  }\n\n  // v1.7.0: 直接尝试请求音质\n  let url = await tryGetUrl(toneFlag)\n  if (url) {\n    log.d('咪咕本地成功:', q, '(toneFlag=' + toneFlag + ')', url.substring(0, 60))\n    return url\n  }\n\n  // v1.7.0: 快速兜底 - 直接尝试PQ(128k)，不走逐层降级\n  if (q !== '128k') {\n    log.d('咪咕快速兜底: 请求音质', q, '失败，直接尝试PQ(128k)')\n    url = await tryGetUrl('PQ')\n    if (url) {\n      log.d('咪咕兜底成功(PQ/128k):', url.substring(0, 60))\n      return url\n    }\n  }\n\n  throw new Error(_mask('miguLocal fail: contentId=' + contentId + ' toneFlag=' + toneFlag))\n}\n\n// 6. 溯音QQ\nconst getSuyinQQ = async (info, q) => {\n  const id = getId(info)\n  if (!id) throw new Error('no id')\n  const brMap = { '128k': 7, '192k': 5, '320k': 5, 'flac': 4, 'hires': 3, 'flac24bit': 1, 'master': 1 }\n  log.d('溯音QQ请求:', id, q)\n  const data = await httpGet(API.suyinQQ.base, { key: API.suyinQQ.key, type: 'json', br: brMap[q] || 7, n: 1, mid: id })\n  const url = extractUrl(data)\n  if (url) return url\n  throw new Error('suyinQQ fail')\n}\n\n// 7. 溯音网易\nconst getSuyinWy = async (info, q) => {\n  const id = getId(info)\n  if (!id) throw new Error('no id')\n  const levelMap = { '128k': 'standard', '192k': 'exhigh', '320k': 'exhigh', 'flac': 'lossless', 'flac24bit': 'hires', 'hires': 'hires', 'master': 'jymaster' }\n  log.d('溯音网易请求:', id, q)\n  const data = await httpGet(API.suyinWy.base, { key: API.suyinWy.key, type: 'json', level: levelMap[q] || 'standard', n: 1, id: id })\n  const url = extractUrl(data)\n  if (url) return url\n  throw new Error('suyinWy fail')\n}\n\n// 8. 溯音酷我\nconst getSuyinKw = async (info, q) => {\n  const id = getId(info)\n  if (!id) throw new Error('no id')\n  const brMap = { '128k': 7, '192k': 5, '320k': 5, 'flac': 1, 'flac24bit': 1, 'hires': 1 }\n  log.d('溯音酷我请求:', id, q)\n  const data = await httpGet(API.suyinKw.base, { key: API.suyinKw.key, type: 'json', br: brMap[q] || 7, n: 1, id: id })\n  const url = extractUrl(data)\n  if (url) return url\n  throw new Error('suyinKw fail')\n}\n\n// 10. cyapi (迟言API)\nconst getCyapi = async (info, q) => {\n  const src = info.source\n  const id = getId(info)\n  if (!id && src !== 'wy') throw new Error('cyapi: no id')\n\n  if (src === 'tx') {\n    log.d('cyapi QQ请求 mid:', id)\n    const data = await httpGet(API.cyapi.qq, { apikey: API.cyapi.key, type: 'json', mid: id })\n    if (data && data.url && typeof data.url === 'string' && data.url.startsWith('http')) {\n      return data.url\n    }\n    throw new Error('cyapi QQ fail: no url field')\n  } else if (src === 'wy') {\n    const songName = info.songName || info.name || ''\n    const singer = info.singer || ''\n    if (!songName) throw new Error('cyapi WY: no songName')\n    const searchKey = songName + (singer ? ' ' + singer : '')\n    log.d('cyapi 网易请求:', searchKey)\n    const data = await httpGet(API.cyapi.wy, { apikey: API.cyapi.key, msg: searchKey, n: 1, type: 'json' })\n    if (data && data.url && typeof data.url === 'string' && data.url.startsWith('http')) {\n      return data.url\n    }\n    throw new Error('cyapi WY fail: no url field')\n  }\n  throw new Error('cyapi: unsupported src: ' + src)\n}\n\n// 12. chksz (v1.7.11: 修复路径 + level 映射，支持 master)\n// 玉宁熙音源同款用法\n// level: standard/exhigh/lossless/hires/jymaster(超清母带)\nconst getChksz = async (info, q) => {\n  const id = getId(info)\n  if (!id) throw new Error('no id')\n  // v1.7.11: 完整的网易云 level 映射（含 master/jymaster）\n  const levelMap = {\n    '128k': 'standard',\n    '192k': 'exhigh',\n    '320k': 'exhigh',\n    'flac': 'lossless',\n    'flac24bit': 'hires',\n    'hires': 'hires',\n    'master': 'jymaster',     // 超清母带\n    'atmos': 'jymaster',\n    'atmos_plus': 'jymaster',\n  }\n  const level = levelMap[q] || 'standard'\n  log.d('chksz请求:', id, q, '->', level)\n  // v1.7.11: 路径 /music/wy -> /api/163_music (玉宁熙用法)\n  const data = await httpGet(`${API.chksz.base}/api/163_music`, { id: id, level: level })\n  // 返回结构: { code: 200, data: { url: '...' } }\n  if (data && data.code === 200 && data.data && data.data.url) {\n    log.d('chksz成功:', q, '(level=' + level + ')')\n    return data.data.url\n  }\n  // 兼容旧结构\n  const url = extractUrl(data)\n  if (url) return url\n  throw new Error('chksz fail: code=' + (data?.code ?? 'null'))\n}\n\n// 17. fish-music\nconst getFish = async (info, q) => {\n  const id = getId(info)\n  const src = info.source\n  if (!id) throw new Error('no id')\n  log.d('fish请求:', src, id)\n  const data = await httpGet(`${API.fish.base}/${src}/song`, { id: id })\n  const url = extractUrl(data)\n  if (url) return url\n  throw new Error('fish fail')\n}\n\n// 18. HYWmusic\nconst getHYW = async (info, q) => {\n  const id = getId(info)\n  if (!id) throw new Error('no id')\n  log.d('HYW请求:', id)\n  const data = await httpGet(`${API.hywmusic.base}/api/music`, { mid: id })\n  const url = extractUrl(data)\n  if (url) return url\n  throw new Error('hyw fail')\n}\n\n// 20. 玉宁熙 (yuafeng/枫雨API)\nconst getYuafeng = async (info, q) => {\n  const src = info.source\n  const songName = info.songName || info.name || ''\n  const singer = info.singer || ''\n  if (!songName) throw new Error('yuafeng: no songName')\n\n  const endpointMap = {\n    wy: 'wymusic', tx: 'qqmusic', kw: 'kwmusic',\n    kg: 'kgmusic', mg: 'mgmusic'\n  }\n  const endpoint = endpointMap[src]\n  if (!endpoint) throw new Error('yuafeng: unsupported src: ' + src)\n\n  const typeMap = {\n    '128k': '1', '192k': '2', '320k': '2',\n    'flac': '4', 'flac24bit': '4', 'hires': '4',\n    'master': '4', 'atmos': '4', 'atmos_plus': '4'\n  }\n  const type = typeMap[q] || '1'\n\n  const searchKey = songName + (singer ? ' ' + singer : '')\n  log.d('玉宁熙请求:', endpoint, searchKey, 'type=' + type)\n\n  const data = await httpGet(`${API.yuningxi.base}/API/${endpoint}.php`, {\n    apikey: API.yuningxi.key, msg: searchKey, n: 1, type: type\n  })\n\n  if (data && data.code === 0 && data.data) {\n    const musicUrl = data.data.music\n    if (musicUrl && typeof musicUrl === 'string' && musicUrl.startsWith('http')) {\n      log.d('玉宁熙成功:', endpoint, musicUrl.substring(0, 60))\n      return musicUrl\n    }\n    if (src === 'mg' && data.data.copyrightId && data.data.id) {\n      log.d('玉宁熙咪咕: 搜索成功但直链空, copyrightId=' + data.data.copyrightId)\n      throw new Error(_mask('yuafeng mg: 直链为空 copyrightId=' + String(data.data.copyrightId)))\n    }\n  }\n\n  throw new Error('yuafeng fail: code=' + (data?.code ?? 'null') + ' msg=' + (data?.msg || '').substring(0, 60))\n}\n\n// v1.7.0: QQ音乐专属接口 - 3重策略\n//   策略A: ut.y.qq.com (测试网关) CgiGetHotVkey/GetEVkey - 无VIP校验\n//   策略B: u.y.qq.com (生产网关) platform=23 + 双songmid - VIP校验宽松\n//   策略C: ut.y.qq.com 带Cookie+guid增强版\nconst getQQExploit = async (info, q) => {\n  const songmid = getId(info)\n  if (!songmid) throw new Error('QQ专属: no songmid')\n\n  const mediaMid = info.mediaMid || info.strMediaMid || info.media_mid || info.strmediamid || ''\n\n  // 音质前缀映射\n  const qualityPrefix = {\n    '128k': 'M500', '192k': 'M800', '320k': 'M800',\n    'flac': 'F000', 'flac24bit': 'RS01', 'hires': 'RS01',\n    'atmos': 'atmosphere', 'atmos_plus': 'atmosphere',\n    'master': 'AIM00'\n  }\n  const prefix = qualityPrefix[q] || 'M800'\n\n  // 文件扩展名\n  const extMap = {\n    'M500': 'mp3', 'M800': 'mp3',\n    'F000': 'flac', 'RS01': 'flac', 'RS02': 'flac',\n    'AIM00': 'mflac', 'atmosphere': 'flac'\n  }\n  const ext = extMap[prefix] || 'mp3'\n\n  // filename中的mid: 优先用mediaMid(命中率更高), 没有则用songmid\n  const midForFile = mediaMid || songmid\n  const qqKey = API.qqDirect.key\n  const qqUin = API.qqDirect.uin\n\n  // v1.7.2: 构建完整Cookie，携带uin+qm_keyst+pgv_pvid等字段，提高专属成功率\n  const pgv_pvid = Math.floor(Math.random() * 10000000000).toString()\n  const qqCookie = `qm_keyst=${qqKey}; uin=o${qqUin}; pgv_pvid=${pgv_pvid}; qqmusic_key=${qqKey}; qqmusic_uin=o${qqUin}; psrf_qqaccess_token=${qqKey}; ts_uid=${pgv_pvid}; psi=${pgv_pvid}`\n\n  // ========== 策略A: ut.y.qq.com 专属 (CgiGetHotVkey/GetEVkey) ==========\n  const filenameA = `${prefix}${midForFile}.${ext}`\n  const bodyA = {\n    comm: { ct: 19, cv: 0, guid: pgv_pvid, tmeAppID: 'qqmusic', qq: qqUin },\n    hot: {\n      method: 'CgiGetHotVkey',\n      module: 'music.vkey.GetEVkey',\n      param: { filename: [filenameA], songmid: [songmid] }\n    },\n    ekey: {\n      method: 'GetEkey',\n      module: 'music.vkey.GetEVkey',\n      param: { finfo: [{ filename: filenameA, mid: midForFile || '0' }] }\n    }\n  }\n\n  try {\n    log.d('QQ专属(ut)请求:', songmid, prefix, filenameA)\n    const resp = await http('https://ut.y.qq.com/cgi-bin/musicu.fcg', {\n      method: 'POST',\n      timeout: DEFAULT_TIMEOUT,\n      headers: {\n        'Content-Type': 'application/json',\n        'Referer': 'https://y.qq.com/',\n        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',\n        'Cookie': qqCookie\n      },\n      body: JSON.stringify(bodyA)\n    })\n\n    if (isValidJsonResponse(resp)) {\n      const data = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body\n      const urls = data?.hot?.data?.urls || []\n      if (urls.length > 0 && urls[0].purl) {\n        const sip = 'https://dl.stream.qqmusic.qq.com/'\n        log.d('QQ专属(ut)成功:', prefix, 'purl=' + urls[0].purl.substring(0, 60))\n        return `${sip}${urls[0].purl}`\n      }\n      log.d('QQ专属(ut)无purl:', JSON.stringify(data?.hot?.data || {}).substring(0, 100))\n    }\n  } catch (e) {\n    log.d('QQ专属(ut)失败:', e.message)\n  }\n\n  // ========== 策略B: u.y.qq.com platform=23 绕过 (CgiGetVkey) ==========\n  // v1.7.2: 新增专属uin变体，携带完整Cookie\n  const variants = [\n    { name: '双songmid+专属uin', filename: `${prefix}${songmid}${songmid}.${ext}`, uin: qqUin, loginflag: 1 },\n    { name: '单songmid+专属uin', filename: `${prefix}${songmid}.${ext}`, uin: qqUin, loginflag: 1 },\n    { name: '双songmid+空uin', filename: `${prefix}${songmid}${songmid}.${ext}`, uin: '', loginflag: 1 },\n    { name: '单songmid+空uin', filename: `${prefix}${songmid}.${ext}`, uin: '', loginflag: 1 },\n  ]\n\n  for (const v of variants) {\n    try {\n      const param = {\n        filename: [v.filename],\n        songmid: [songmid],\n        songtype: [0],\n        uin: v.uin,\n        loginflag: v.loginflag,\n        platform: '23',\n        firstlogin: 1,\n        newver: 1,\n        nohash: 0,\n        cms: 0,\n      }\n      const apiData = JSON.stringify({\n        comm: { uin: v.uin ? parseInt(v.uin) : 0, format: 'json', ct: 23, cv: 0, ...(v.uin ? { qq: v.uin } : {}) },\n        req_0: { module: 'vkey.GetVkeyServer', method: 'CgiGetVkey', param }\n      })\n      const url = `https://u.y.qq.com/cgi-bin/musicu.fcg?format=json&data=${encodeURIComponent(apiData)}`\n      log.d('QQ专属(u,p23)请求:', v.name, songmid, prefix)\n      const resp = await http(url, {\n        method: 'GET',\n        timeout: DEFAULT_TIMEOUT,\n        headers: {\n          'Referer': 'https://y.qq.com/',\n          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',\n          'Cookie': qqCookie\n        }\n      })\n\n      if (isValidJsonResponse(resp)) {\n        const data = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body\n        const songInfo = data?.req_0?.data?.midurlinfo?.[0]\n        if (data?.code === 0 && songInfo?.purl) {\n          const sip = data.req_0?.data?.sip?.[0] || 'https://dl.stream.qqmusic.qq.com/'\n          log.d('QQ专属(u,p23)成功:', v.name, prefix)\n          return `${sip}${songInfo.purl}`\n        }\n      }\n    } catch (e) {\n      log.d(`QQ专属(u,p23) ${v.name}失败:`, e.message)\n    }\n  }\n\n  // ========== 策略C: ut.y.qq.com 带Cookie+guid专属 (增强版) ==========\n  const bodyC = {\n    comm: {\n      ct: 19, cv: 0,\n      guid: pgv_pvid,\n      tmeAppID: 'qqmusic', qq: qqUin\n    },\n    hot: {\n      method: 'CgiGetHotVkey',\n      module: 'music.vkey.GetEVkey',\n      param: { filename: [filenameA], songmid: [songmid] }\n    }\n  }\n\n  try {\n    log.d('QQ专属(ut+key)请求:', songmid, prefix)\n    const resp = await http('https://ut.y.qq.com/cgi-bin/musicu.fcg', {\n      method: 'POST',\n      timeout: DEFAULT_TIMEOUT,\n      headers: {\n        'Content-Type': 'application/json',\n        'Referer': 'https://y.qq.com/',\n        'User-Agent': 'Mozilla/5.0 QQMusic/2201',\n        'Cookie': qqCookie\n      },\n      body: JSON.stringify(bodyC)\n    })\n\n    if (isValidJsonResponse(resp)) {\n      const data = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body\n      const urls = data?.hot?.data?.urls || []\n      if (urls.length > 0 && urls[0].purl) {\n        const sip = 'https://dl.stream.qqmusic.qq.com/'\n        log.d('QQ专属(ut+key)成功:', prefix)\n        return `${sip}${urls[0].purl}`\n      }\n    }\n  } catch (e) {\n    log.d('QQ专属(ut+key)失败:', e.message)\n  }\n\n  throw new Error('QQ专属全部失败: ' + _mask(songmid) + ' ' + prefix)\n}\n\n// ========== API分组与优先级配置 ==========\nconst API_GROUPS = {\n  // QQ音乐 (v1.7.15: ygking 优先)\n  tx: [\n    // Group 0: QQ 全音质 (v1.7.15, 最高优先级，含 master)\n    [\n      { name: 'ygkingQQ', fn: getYgkingTx },\n    ],\n    // Group 1: QQ专属接口(最高优先级)\n    [\n      { name: 'QQ专属', fn: getQQExploit },\n    ],\n    // Group 2: 快速第三方API（并行）\n    [\n      { name: 'cyapi QQ', fn: getCyapi },\n      { name: '溯音QQ', fn: getSuyinQQ },\n      { name: 'FFAPI', fn: getFFAPI },\n    ],\n    // Group 3: 搜索型API（并行）\n    [\n      { name: '妖狐QQ', fn: getYaohu },\n      { name: '玉宁熙TX', fn: getYuafeng },\n    ],\n    // Group 4: 本地API兜底\n    [\n      { name: '本地QQ(3035)', fn: getLocalQQ },\n      { name: 'HYW', fn: getHYW },\n      { name: 'fish', fn: getFish },\n    ],\n  ],\n  // 网易云 (v1.7.16: 残像提到第一组，支持 master)\n  wy: [\n    [\n      { name: '残像WY', fn: getCanxiang },  // v1.7.16: 残像，支持 master/jymaster\n      { name: 'chksz', fn: getChksz },\n      { name: '本地网易(3036+cookie)', fn: getLocalWy },\n      { name: '妖狐WY', fn: getYaohu },\n      { name: 'cyapi 网易', fn: getCyapi },\n      { name: '溯音网易', fn: getSuyinWy },\n      { name: 'Toubiec', fn: getToubiec },\n    ],\n    [\n      { name: '玉宁熙WY', fn: getYuafeng },\n      { name: 'FFAPI', fn: getFFAPI },\n    ],\n    [\n      { name: 'HYW', fn: getHYW },\n      { name: 'fish', fn: getFish },\n    ],\n  ],\n  // 酷我 (v1.7.15: 星海)\n  kw: [\n    [\n      { name: '星海酷我', fn: getXinghaiKw },  // v1.7.15: 星海\n      { name: 'yunmge酷我', fn: getYunmgeKw },\n      { name: '妖狐酷我', fn: getYaohuKw },\n      { name: '溯音酷我', fn: getSuyinKw },\n    ],\n    [\n      { name: '玉宁熙KW', fn: getYuafeng },\n      { name: 'FFAPI', fn: getFFAPI },\n    ],\n    [\n      { name: 'fish', fn: getFish },\n    ],\n  ],\n  // 酷狗 (v1.7.15: 星海)\n  kg: [\n    [\n      { name: '星海酷狗', fn: getXinghaiKg },  // v1.7.15: 星海\n      { name: '念心酷狗', fn: getNianxinKg },\n      { name: 'yuafeng酷狗', fn: getYuafengKg },\n      { name: '妖狐酷狗', fn: getYaohuKg },\n    ],\n    [\n      { name: '玉宁熙KG', fn: getYuafeng },\n      { name: 'FFAPI', fn: getFFAPI },\n    ],\n    [\n      { name: 'fish', fn: getFish },\n    ],\n  ],\n  // 咪咕 (v1.7.15: 星海提到第一组)\n  mg: [\n    [\n      { name: '星海咪咕', fn: getXinghaiMg },  // v1.7.15: 星海\n      { name: '咪咕本地(3037)', fn: getMiguLocal },\n    ],\n    // Group 2: 兜底\n    [\n      { name: '妖狐咪咕', fn: getYaohuMg },\n      { name: 'FFAPI', fn: getFFAPI },\n      { name: 'fish', fn: getFish },\n    ],\n  ],\n}\n\n// 并行竞速\nconst raceApis = async (apis, info, quality) => {\n  if (!apis || apis.length === 0) return null\n\n  return new Promise((resolve) => {\n    let remaining = apis.length\n    let settled = false\n\n    apis.forEach(async (api) => {\n      try {\n        const url = await api.fn(info, quality)\n        if (url && isValidAudioUrl(url)) {\n          if (!settled) {\n            settled = true\n            resolve({ url, name: api.name })\n          }\n          return\n        }\n      } catch (e) {\n        log.d(`[竞速] ${api.name} 失败:`, e.message)\n      }\n      remaining--\n      if (remaining === 0 && !settled) {\n        settled = true\n        resolve(null)\n      }\n    })\n  })\n}\n\n// ========== 聚合获取URL ==========\nconst getMusicUrl = async (source, musicInfo, quality) => {\n  log.t('i', '=== 获取URL开始 v1.7.1 ===')\n  log.t('i', '平台:', PLATFORM_NAMES[source] || source, '| 请求音质:', quality, '| 歌曲ID:', getId(musicInfo))\n\n  // v1.7.0: 输出平台支持音质\n  const pq = PLATFORM_QUALITIES[source]\n  if (pq) {\n    log.t('i', '平台支持音质:', pq.supported.join('/'), '(' + pq.note + ')')\n  }\n\n  if (!SUPPORTED_SOURCES.includes(source)) {\n    log.t('e', '不支持的平台:', source)\n    throw new Error('不支持的平台: ' + source)\n  }\n\n  // 获取音质降级链\n  const fallbackChain = QUALITY_FALLBACK[quality] || [quality]\n  log.t('i', '音质降级链:', fallbackChain.join(' -> '))\n\n  const groups = API_GROUPS[source]\n  if (!groups || groups.length === 0) {\n    throw new Error('未配置API组: ' + source)\n  }\n\n  // v1.7.0: 咪咕快速返回优化\n  // 对于咪咕，不使用逐层降级，直接尝试请求音质+PQ兜底\n  if (source === 'mg') {\n    log.t('i', '咪咕快速模式: 不逐层降级，直接尝试+PQ兜底')\n    for (let gi = 0; gi < groups.length; gi++) {\n      const group = groups[gi]\n      log.t('i', `[音质${quality}] 组${gi+1}/${groups.length} 并行尝试 ${group.length} 个API: ${group.map(a => a.name).join(', ')}`)\n      const result = await raceApis(group, musicInfo, quality)\n      if (result && result.url) {\n        log.t('i', `✓ 成功! 来源:${result.name} -> ${result.url.substring(0, 80)}...`)\n        return result.url\n      }\n      log.t('w', `[音质${quality}] 组${gi+1} 全部失败`)\n    }\n    log.t('e', '=== 咪咕所有API均失败 ===')\n    throw new Error('咪咕所有API均失败 (v1.7.1 快速模式)')\n  }\n\n  // 其他平台: 按音质降级链逐档尝试\n  for (let qi = 0; qi < fallbackChain.length; qi++) {\n    const currentQ = fallbackChain[qi]\n    const isLastQuality = (qi === fallbackChain.length - 1)\n\n    if (qi > 0) {\n      log.t('w', `音质 ${fallbackChain[qi-1]} 全部失败，降级到 ${currentQ}`)\n    }\n\n    for (let gi = 0; gi < groups.length; gi++) {\n      const group = groups[gi]\n      const isLocalGroup = (gi === groups.length - 1)\n\n      if (isLocalGroup && !isLastQuality && qi > 0) {\n        continue\n      }\n\n      log.t('i', `[音质${currentQ}] 组${gi+1}/${groups.length} 并行尝试 ${group.length} 个API: ${group.map(a => a.name).join(', ')}`)\n\n      const result = await raceApis(group, musicInfo, currentQ)\n      if (result && result.url) {\n        log.t('i', `✓ 成功! 音质:${currentQ} 来源:${result.name} -> ${result.url.substring(0, 80)}...`)\n        if (currentQ !== quality) {\n          log.t('w', `⚠ 用户请求 ${quality}，已降级到 ${currentQ}`)\n        }\n        return result.url\n      }\n\n      log.t('w', `[音质${currentQ}] 组${gi+1} 全部失败`)\n    }\n  }\n\n  log.t('e', '=== 所有API + 所有音质档 均失败 ===')\n  throw new Error('所有API均失败 (v1.7.1 已尝试音质降级)')\n}\n\n// ========== 歌词 ==========\nconst getLyric = async (source, musicInfo) => {\n  const id = getId(musicInfo)\n  if (!id) {\n    log.w('歌词: 无歌曲ID')\n    return { lyric: '', tlyric: '', rlyric: '', lxlyric: '' }\n  }\n\n  log.t('i', '获取歌词:', PLATFORM_NAMES[source] || source, id)\n\n  try {\n    if (source === 'wy') {\n      // v1.7.5: /song?type=lyric -> /lyric\n      const data = await httpPost(`${API.localWy.base}/lyric`, { id: id, cookie: API.neteaseCookie })\n      if (data && (data.status === 200 || data.code === 200) && data.data) {\n        log.t('i', '歌词获取成功(网易)')\n        return {\n          lyric: data.data.lrc?.lyric || '',\n          tlyric: data.data.tlyric?.lyric || '',\n          rlyric: data.data.romalrc?.lyric || '',\n          lxlyric: ''\n        }\n      }\n    } else if (source === 'tx') {\n      const data = await httpGet(`${API.localQQ.base}/song/lyric`, { mid: id, decode: 1 })\n      if (data && data.code === 0 && data.data) {\n        log.t('i', '歌词获取成功(QQ)')\n        return {\n          lyric: data.data.lyric || '',\n          tlyric: data.data.trans || '',\n          rlyric: data.data.roma || '',\n          lxlyric: ''\n        }\n      }\n    }\n  } catch (e) {\n    log.t('e', '歌词获取失败:', e.message)\n  }\n\n  log.w('歌词: 无结果')\n  return { lyric: '', tlyric: '', rlyric: '', lxlyric: '' }\n}\n\n// ========== 封面 ==========\nconst getPic = async (source, musicInfo) => {\n  const id = getId(musicInfo)\n  if (!id) {\n    log.w('封面: 无歌曲ID')\n    return ''\n  }\n\n  log.t('i', '获取封面:', PLATFORM_NAMES[source] || source, id)\n\n  try {\n    if (source === 'wy') {\n      // v1.7.5: /song?type=json -> /song/detail\n      const data = await httpPost(`${API.localWy.base}/song/detail`, { ids: id, cookie: API.neteaseCookie })\n      if (data && (data.status === 200 || data.code === 200) && data.data && data.data.pic) {\n        log.t('i', '封面获取成功(网易)')\n        return data.data.pic\n      }\n    } else if (source === 'tx') {\n      const data = await httpGet(`${API.localQQ.base}/song/detail`, { mids: id })\n      if (data && data.code === 0 && data.data && data.data.length > 0) {\n        const pic = data.data[0].album?.cover || ''\n        if (pic) log.t('i', '封面获取成功(QQ)')\n        return pic\n      }\n    }\n  } catch (e) {\n    log.t('e', '封面获取失败:', e.message)\n  }\n\n  log.w('封面: 无结果')\n  return ''\n}\n\n// ========== 事件注册 ==========\non(EVENT_NAMES.request, ({ source, action, info }) => {\n  log.t('d', '事件:', action, PLATFORM_NAMES[source] || source)\n\n  switch (action) {\n    case 'musicUrl':\n      return getMusicUrl(source, info.musicInfo, info.type)\n        .then(url => {\n          log.t('i', 'musicUrl 返回成功')\n          return url\n        })\n        .catch(err => {\n          log.t('e', 'musicUrl 返回失败:', err.message)\n          throw err\n        })\n    case 'lyric':\n      return getLyric(source, info.musicInfo)\n    case 'pic':\n      return getPic(source, info.musicInfo)\n    default:\n      log.w('未知事件:', action)\n      return Promise.reject(new Error('未知事件: ' + action))\n  }\n})\n\n// ========== 初始化 ==========\nsend(EVENT_NAMES.inited, {\n  openDevTools: false,\n  meta: {\n    name: SCRIPT_NAME,\n    desc: SCRIPT_DESC,\n    version: SCRIPT_VERSION,\n    author: 'HYW & Koneko',\n    downloadType: DOWNLOAD_TYPE,\n    homepage: 'https://github.com/Miao-moe'\n  },\n  sources: {\n    wy: {\n      name: '网易云音乐',\n      type: 'music',\n      actions: ['musicUrl'],\n      qualitys: ['128k', '192k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],\n      meta: { downloadType: 'test', desc: SCRIPT_DESC }\n    },\n    tx: {\n      name: 'QQ音乐',\n      type: 'music',\n      actions: ['musicUrl'],\n      qualitys: ['128k', '192k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],\n      meta: { downloadType: 'test', desc: SCRIPT_DESC }\n    },\n    kw: {\n      name: '酷我音乐',\n      type: 'music',\n      actions: ['musicUrl'],\n      qualitys: ['128k', '192k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],\n      meta: { downloadType: 'test', desc: SCRIPT_DESC, primary: 'yunmge' }\n    },\n    kg: {\n      name: '酷狗音乐',\n      type: 'music',\n      actions: ['musicUrl'],\n      qualitys: ['128k', '192k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],\n      meta: { downloadType: 'test', desc: SCRIPT_DESC }\n    },\n    mg: {\n      name: '咪咕音乐',\n      type: 'music',\n      actions: ['musicUrl'],\n      qualitys: ['128k', '192k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],\n      meta: { downloadType: 'test', desc: SCRIPT_DESC }\n    }\n  }\n})\n\nlog.t('i', '========================================')\nlog.t('i', `${SCRIPT_NAME} v${SCRIPT_VERSION} 初始化完成`)\nlog.t('i', `描述: ${SCRIPT_DESC}`)\nlog.t('i', `下载方式: ${DOWNLOAD_TYPE}`)\nlog.t('i', '支持平台: 网易云/QQ/酷我/酷狗/咪咕')\nlog.t('i', '支持音质: 128k/192k/320k/flac/flac24bit/hires/atmos/atmos_plus/master')\nlog.t('i', 'v1.7.17: 清除 ikun + 海棠')\nlog.t('i', '【酷狗提示】未配置 yuafeng apikey，酷狗高音质不可用。请在脚本顶部 USER_CONFIG.yuafeng_apikey 填入 apikey')\nlog.t('i', 'v1.7.6: yunmge酷我通道 + 日志修复 + 新加密系统(_xd) + 下载方式: 测试')\nlog.t('i', 'v1.7.5: 网易云MUSIC_U注入 + /song/url/v1路由修复 + 本地网易提权')\nlog.t('i', '咪咕支持音质: 128k(PQ)/320k(HQ)/flac(SQ)')\nlog.t('i', '========================================')";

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
            console.warn("[K×H音源-酷我音乐] LX 音源初始化失败:", e && e.message);
        });
    }
    return __lxBootPromise;
}

module.exports = {
    platform: "K×H音源-酷我音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/lx2musicfree/K%C3%97H%E9%9F%B3%E6%BA%90/%E9%85%B7%E6%88%91%E9%9F%B3%E4%B9%90/index.js",
    description: "酷我音乐 · LX 音源「K×H测试」移植(搜索=官方接口,取源=LX脚本)",
    supportedSearchType: ["music"],

    async search(query, page, type) {
        if (type !== "music") return { isEnd: true, data: [] };
        return PlatformSearch["kw"].searchMusic(query, page);
    },

    async getMediaSource(musicItem, quality) {
        const lx = await ensureLx();
        const supported = lx.getSupportedQualitys("kw");
        const chain = QUALITY_CHAIN[quality] || QUALITY_CHAIN.low;
        const lxQuality = chain.find((q) => supported.includes(q));
        if (!lxQuality) return null;
        const info = PlatformSearch.toLxMusicInfo("kw", musicItem);
        const url = await lx.getMusicUrl("kw", info, lxQuality);
        return {
            url,
            headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36" },
            maxAge: 600,
        };
    },
};
