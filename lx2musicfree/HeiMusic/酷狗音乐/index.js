/**
 * HeiMusic-酷狗音乐 v0.0.1
 * 由 lx2musicfree 生成:2026-12-15
 * LX 音源:Hei Music聚合源 vv2.2.2-261031-fix 作者:Compile by CatXiaolan
 * 搜索:酷狗音乐官方接口;取源:LX 脚本(HeiMusic)
 */
"use strict";

var LX_SCRIPT = "/**\n * @name Hei Music聚合源\n * @description 聚合自公开接口 Q群516649104\n * @version v2.2.2-261031-fix\n * @author Compile by CatXiaolan\n */\n;(function() {\n\n\nconst { EVENT_NAMES, request, on, send } = globalThis.lx\n\n// ========== 统计上报配置 ==========\n// 上报地址存储于内部资源表，由 PANEL_REPORT_URL 运行时解码获得，源码中不含明文地址\n// 为空字符串则不上报（PANEL_REPORT_URL 定义见下方解码函数之后）\n\n// ========== 内部资源解码（密钥与字符表均在运行时派生，源码不保存明文） ==========\nvar _0x2b6e = [\n  18,25,81,2,51,94,182,254,195,227,145,196,252,198,139,\n]\nvar _0x2b6f = ''\nvar _0x2b6c = function() {\n  if (_0x2b6f) return _0x2b6f\n  var s = ''\n  for (var i = 0; i < _0x2b6e.length; i++) s += String.fromCharCode((_0x2b6e[i] ^ (0x5a + i * 7)) & 255)\n  return (_0x2b6f = s)\n}\nvar _0x2b70 = [\n  56,48,8,41,60,4,53,44,21,23,44,15,3,23,8,35,\n  37,22,48,48,21,14,26,7,12,21,22,54,1,63,39,18,\n  2,37,7,61,59,50,18,51,18,26,0,34,7,54,49,22,\n  20,46,26,2,54,11,35,42,39,49,52,62,48,20,63,9,\n]\nvar _0x2b71 = ''\nvar _0x2b6d = function() {\n  if (_0x2b71) return _0x2b71\n  var s = ''\n  for (var i = 0; i < _0x2b70.length; i++) {\n    var v = _0x2b70[i] ^ ((0x33 + ((i * 29) & 63)) & 63)\n    s += String.fromCharCode(v < 26 ? 65 + v : v < 52 ? 71 + v : v < 62 ? v - 4 : v === 62 ? 95 : 45)\n  }\n  return (_0x2b71 = s)\n}\n// 解包：3 字符还原 16 位值（含位置轮换还原）\nvar _0x4e11 = function(str) {\n  var A = _0x2b6d(), r = [], n = 0\n  for (var i = 0; i + 2 < str.length; i += 3) {\n    var v = (A.indexOf(str.charAt(i)) << 12) | (A.indexOf(str.charAt(i + 1)) << 6) | A.indexOf(str.charAt(i + 2))\n    r.push((v - n * 17) & 0xffff)\n    n++\n  }\n  return r\n}\n// 解码：逐字符与派生键异或还原明文\nvar _0x4e8f = function(arr) {\n  var k = _0x2b6c(), r = \"\"\n  for (var i = 0; i < arr.length; i++) r += String.fromCharCode(arr[i] ^ k.charCodeAt(i % k.length))\n  return r\n}\n\n// 内部资源表（运行时解码，不含明文）\nvar _0xa3b1 = {\n  nianxin_kw: 'LLRLLDLgQLgmLgxLgYLljLj2LjbLlHLjwLbOLbOLjELAbLbWLbmLAuLb-LULLU6LUgLUMLSALUQLSSLS5LOALSYLOHLOwLvTLvxLOZLvsL5_L5fL9FL9LL58L9SL9MLMbL9_',\n  gdstudio: 'LLRLLDLgQLgmLgxLgYLljLj2LjbLlpLjoLjALjILbcLAbLbELbVLbsLbPLA8LU8LUwLAyLUPLUwLOSLOSLS-LSTLOxLvWLOpLvCLO-L56L5TL5GLvx',\n  qq_vkey: 'LLRLLDLgQLgmLgxLgYLljLj2LloLltLjvLjaLAOLjkLbhLAWLbwLAELbHLU6LUiLUxLUNLOjLU3LOgLSSLvOLSxLOQLOZLORLvxLvvL56L5nL5-L5S',\n  qq_cdn: 'LLRLLDLgQLgmLgxLgYLljLj2LlILlQLjvLj9LjHLj_LALLbpLbWLbsLABLAELUKLUoLAPLUfLUuLSOLSMLSYLOZLvgLOWLO8LOy',\n  ynx_tx: 'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLblLbvLj3Lb_LbSLb3LbDLAZLbILAXLUVLUxLS2LUZLUoLSSLSeLS7LOrLOALOELOnLvhLvvLvsL5DL5-L9mL5tL5CL9C',\n  ynx_tx2: 'LLRLLDLgQLgmLgxLgYLljLj2Ll6LlhLbvLlfLAOLjQLb-LbRLATLAwLUFLUELU8LUgLUMLSULS6LOALSmLSoLSyLvgLOaLOTLvCLOZLv6L9FL5ELvxL5GL9wL9CL9bL9o',\n  nianxin_wy: 'LLRLLDLgQLgmLgxLgYLljLj2LjbLlHLjwLbOLbOLjELAbLbWLbmLAuLb-LULLU6LUgLUMLSALUQLSSLS5LOALSYLOHLOwLvTLvxLOZLvsL5_L5fL9FL5oL5zL9SL9MLMbL9_',\n  nianxin_tx: 'LLRLLDLgQLgmLgxLgYLljLj2LjbLlHLjwLbOLbOLjELAbLbWLbmLAuLb-LULLU6LUgLUMLSALUQLSSLS5LOALSYLOHLOwLvTLvxLOZLvsL5_L5fL9FL5wL5dL9SL9MLMbL9_',\n  nianxin_kg: 'LLRLLDLgQLgmLgxLgYLljLj2LjbLlHLjwLbOLbOLjELAbLbWLbmLAuLb-LULLU6LUgLUMLSALUQLSSLS5LOALSYLOHLOwLvTLvxLOZLvsL5_L5fL9FL9LL5hL9SL9MLMbL9_',\n  wwwweb: 'LLRLLDLgQLgmLgxLgYLljLj2LlxLj6Lj3LjFLjuLjVLALLbCLATLAYLbhLAsLARLSbLAyLUCLUwLScLOULSHLSDLvO',\n  vkeys_tx: 'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLblLbOLj3Lj-LALLb3Lb0LbsLALLAYLARLSbLAyLUCLUwLScLOULSuLSHLvULOCLOoLvELv5L5oL5XL9gL5mL5PL9oLMAL9jLMUL94',\n  migu_search: 'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLjwLbOLj4LbxLASLb6LATLA-LbyLAWLU1LUgLUMLSULS6LS1LUxLvOLSDLOfLOZLOTLvoLvmLvpL5dL5gLvcL9bL5wL9GLMAL9wL9uL7lLMELMCL73L7HL7hL78L7fLBZ',\n  migu_listen: 'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLjwLbOLjILbxLASLb6LATLA-LbyLAWLU1LUgLUMLSULS6LOWLS8LSRLOlLvtLvsLvWLOCLv4Lv-LvWL5LL5xLMbL53LMUL9UL93L9uL7ALMZL7WL7CL7OL7pL7_LFgLBmLBtLB8LFcLFALF5LFyL2bLmwL2XL2cLmu',\n  vkeys_tx_v2: 'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLblLbOLj3Lj-LALLb3Lb0LbsLALLAYLARLUCLUILOALUQLS6LS5LOULSoLOALOxLOoLvELOfLvKL5RL51L9FL5PL5yL96L9FL91L9x',\n  aa_cab_tx: 'LLRLLDLgQLgmLgxLgYLljLj2LlsLj6LjxLlILAOLj6LAbLbCLAtLACLABLUYLUKLUoLAPLUfLUu',\n  oiapi_migu: 'LLRLLDLgQLgmLgxLgYLljLj2LjULloLjxLjBLbSLbxLASLboLbeLbELbGLAsLU_LUlLUYLUfLSaLS6LSyLS1LSKLOuLOkLO1',\n  kw_mobi: 'LLRLLDLgQLgmLjjLgVLljLlNLjbLlYLjILjALAOLj-Lb3LbGLbtLbsLALLAYLARLSbLUmLUxLUwLSOLS5',\n  report_url: 'LLRLLDLgQLgmLjjLgVLljLjbLbSLj8LloLbFLAOLbpLjPLAWLAdLb1LUmLSlLATLAtLUcLSpLSTLSSLS9LOlLSkLvALOsLO0LOELvBLvQL5T',\n  ynx_apikey_a: 'LgcLLQLlgLlNLlxLgwLgTLlILlPLjtLl3LbNLb3LbXLj4LAZLAeLAZLUmLATLAwLAQLUyLS6LS0LSZLUxLSfLOXLS4LOoLvd',\n  ynx_apikey_b: 'LgPLgzLLYLlMLlZLlaLlILlPLj6LluLluLlcLjILbRLAjLA3LAeLbCLU7LUhLUdLATLUsLUELStLSPLOFLOwLOTLScLO1Lve',\n  shouji_tx_a: 'LLRLLDLgQLgmLgxLgYLljLj2LlxLleLjxLjBLbSLbxLbuLbTLbnLbELA_LAnLUGLUlLAxLUtLUILOALSmLSoLSyLvgLv8LOJLvuLvBL5PL5aL5TL52L9LL5yL93LMJ',\n  shouji_tx_b: 'LgZLLQLlgLLPLgtLgwLgwLlILj1Ll-LlYLjlLb4LbDLjILAGLA_Lb1LbxLUyLA8LUcLUsLUcLSTLU3LUcLSGLO_LS6LvxLvzLOVLOxL5GL5nLvCL5ML9YL5-L9fL5ZLM6LMTL7LL7xL7JL7xLMsLB-L78L7WLFLLFtLFnLBYLBILFfLm_LFYLmtL2nL2yLN9',\n  shouji_tx_c: 'LgYLLDLgKLgmLg8Lg4LlGLgILjULl6',\n  migu_referer_app: 'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLjwLbOLjILbxLASLb6LATLA-LbyLAWLU1LUgLUMLSULS6',\n  migu_referer: 'LLRLLDLgQLgmLgxLgYLljLj2LjbLlpLjoLjALjILbxLAOLbRLbQLA6LA-LACLUVLUl',\n}\n\n// 运行时解码内部资源\nvar _dec = function(name) {\n  return _0x4e8f(_0x4e11(_0xa3b1[name]))\n}\n\n// 上报地址（解码获得，避免明文；为空则不上报）\nvar PANEL_REPORT_URL = _dec('report_url')\n\n// 内部文案表（运行时解码，按索引取值）\nvar _0x2c7a = [\n  'SFgA35SSl', 'AGIAfMLlMLgYLgmLjO',\n  'AGIAfMLlFLgp', 'LLGLL8LgGLgSLgxOUHO3j',\n  'LLGLL8LgGLgSLgxOUHO3jLgxLjw', 'AGIAfMLliLgD',\n  'viEvecU-3UXL', 'AGIAfMLg3LgS',\n  'LLwLLYLgZLLILghLlkLlcLgELjLLlGLj3Lja', 'LLfLLRLg3Lg7Lg8Llr',\n  'LLQLL6LgoLgMLghLleLjgLl2', 'LLdLLxvkobZ3S0-vgN',\n  'AqKAqGU2SSyl', 'UdJUhRvkobZ3UPd',\n  'UaGv0FOlAANn', 'LLLLLHLlmAbhS0q',\n  'LLCLL1LLZLggLgpLlr', 'LLtLLKLgxLgmLg3Aq_Ai7',\n  'vbfUvxLgyLL-LgwLlk', 'AGIAfMLlMLgYLgmLjOLgYLjMUYWUeVLbKLjKbPwA3OAR7',\n  'AGIAfMLlMLgYLgmLjOLgYLjMbc8UJYUFzOugAc6A2R', 'AGIAfMLlFLgpLjjLgnbIDUJ2UFnLj4LjQLjr',\n  'AGIAfMLlFLgpLjjLgnUQ8U0GLlRLjJbcTAQyAVU', 'AGIAfMLliLgDLjjLgnbIDUJ2UFnLj4LbbLlf',\n  'AGIAfMLliLgDLjjLgnUQ8U0GLlRLjJbcTAQyAVU', 'LLQLL6LgoLgMLghLleLjgLl2Lj4Lj4bcTUnSUmkOu4APHANE',\n  'LLQLL6LgoLgMLghLleLjgLl2Lj4Lj4U3tUDMLjtLbibPpA3FAVR', 'LLQLL6LgoLgMLghLleLjgLl2LjZO2TAN2Ap7OZj',\n  'LLdLLxvkobZ3S0-vgNLgsbPtUnUUmiLlcLjNLjy', 'LLdLLxvkobZ3S0-vgNLgYLjMUYWUeVLbKLjKbPwA3OAR7',\n  'LLdLLxvkobZ3S0-vgNLgYLjMURjvgSA_dURWUJTva1UNL', 'SFgA35SSlLlLbcbUaVUBdLjMLl6Ll0',\n  'SFgA35SSlLl5LlCUQbUeTLl4LlDbPmA3qARU', 'SFgA35SSlLl5LlCvRWOyLvzQSIG',\n  'SFgA35SSlLl5LlCUD_vgMAeKUkRUJ9vaZUNg', 'AGIAfMLg3LgSLlCbPcUrjUFwLjZLlTLjH',\n  'AGIAfMLg3LgSLjjLgnUQ8U0GLlRLjJbcTAQyAVU', 'LLfLLRLg3Lg7Lg8LlrLgYLjMbPeUJYUFzLjGLjuLjtLbULbKLbk',\n  'LLfLLRLg3Lg7Lg8LlrLgYLjMUYWUeVLbKLjKbPwA3OAR7', 'viEvecU-3UXLLjjLgnbxWUJ2UFnO3sAcoA2B',\n  'viEvecU-3UXLLjjLgnUQ8U0GLlRLjJbcTAQyAVU', 'LLwLLYLgZLLILghLlkLlcLgELjLLlGLj3LjaLbGbGqUnUU2OLApLAQLAU',\n  'LLwLLYLgZLLILghLlkLlcLgELjLLlGLj3LjaLbhLb3UuCU_ZLAgLU_bGNAuRAVk', 'LLGLL8LgGLgSLgxOUHO3jLjULjZbInUJOUmDLbGLj8LbI',\n  'LLGLL8LgGLgSLgxOUHO3jLjULjZUQFUD6LjWLjKbI0AuDAVk', 'AqKAqGU2SSylLjjLgnbIDUJ2UFnLj4LbULlf',\n  'AqKAqGU2SSylLjjLgnSIYA40UYWUeVAqT', 'AqKAqGU2SSylLjjLgnUDGU5lA9CUQFUD6',\n  'AqKAqGU2SSylLjjLgnUDGOmZAmFA9XLjPLjSLbOLj8LALLbWLbeLU2Lbc', 'UdJUhRvkobZ3UPdLgYLgsbcQUnUUmiOuGAc9A2Y',\n  'UdJUhRvkobZ3UPdLgYLgsUY3UewLjMLbkbPCAQrARs', 'UaGv0FOlAANnLjjLgnbIDUJ2UFnLj4LjQLjr',\n  'UaGv0FOlAANnLjjLgnUQ8U0GLlRLjJbcTAQyAVU', 'UaGv0FOlAANnLjjLgnUDGvLnAeJURMUnXvanUqj',\n  'LLLLLHLlmAbhS0qLgYLgsUY3UewLjMLbkbPCAQrARs', 'LLGLL8LgGLgSLgxOUHO3jLgxLjwLjdLlcbIVUdvU2FLbALbcLbm',\n  'LLGLL8LgGLgSLgxOUHO3jLgxLjwLjdLlcUQ1UDoLbJLAVbIbA33ARH', 'LLCLL1LLZLggLgpLlrLgYLjMbPeUJYUFzLjGLjHLjp',\n  'LLCLL1LLZLggLgpLlrLgYLjMSf4AhbU3tUDMAiw', 'LLCLL1LLZLggLgpLlrLgYLjMURjvgSA_dURWUJTva1UNL',\n  'LLtLLKLgxLgmLg3Aq_Ai7LjULjZbInUJOUmDLbGLjcLbG', 'LLtLLKLgxLgmLg3Aq_Ai7LjULjZSfdA45UQ1UDoAa0',\n  'LLtLLKLgxLgmLg3Aq_Ai7LjULjZUkCvlFADsURtUnnvrEUqo', 'vbfUvxLgyLL-LgwLlkLgYLjMbPeUJYUFzLjGLbALjV',\n  'vbfUvxLgyLL-LgwLlkLgYLjMUYWUeVLbKLjKbPwA3OAR7', 'UrpABpSi4UP3',\n  'AP0AvUS5qUDhAEcOXDAjiSJiFfWO3TUDQUzBvV6UfL', 'SIHAuxUYJU0NbfpUlV',\n  'LLCLLoLgQLLELgYLlKLgsLlNLjULltLlcLj9Lj4LjRLb-LbTLbzLAY', 'OYfUu9OE_UJBLlu',\n  'AGIAfMLg3LgSLjjLgn', 'LLfLLRLg3Lg7Lg8LlrLgYLjM',\n  'viEvecU-3UXLLjjLgn', 'LLwLLYLgZLLILghLlkLlcLgELjLLlGLj3LjaLbhLb3',\n  'LLGLL8LgGLgSLgxOUHO3jLjULjZ', 'AqKAqGLLWLlL',\n  'UdJUhRvkobZ3UPdLgYLgs', 'LLLLLHLlmAbhS0qLgYLgs',\n  'LLGLL8LgGLgSLgxOUHO3jLgxLjwLjdLlc', 'vbfUvxLgyLL-LgwLlkLgYLjM',\n  'UOOU_lLlzLg3LgmUPOAk0ATcOEPLjdLjW', 'UrpABpSi4UP3UrYU7EAxtAFPLj4Lj4',\n  'UrpUapU7zSeevkxbcOAxtAFPLj4Lj4', 'LgtLL1LgwLLELlQLlpLjLLgPLjyLlhLjPLjNLbSLjZLASLAhLbwLAHLbxLACLUeLSNLAyLUpLUyLSZLS2LOl',\n  'LLsLLWLgxLgMLgtLlVLlTLlFLjh', 'LgYLL1LgwLLELlP',\n  'LgYLLeLgYLggLg1Ll0LltLgILjh', 'LgYLLDLgHLL4Lg8Lg4',\n  'LgYLL_LgoLLcLgcLj2LjgLlOLjh', 'LgYLLoLgELLELg8LlKLloLlVLl6LleLjwLjgLbc',\n  'LgYLL0LgGLLILg3LlVLjlLlf', 'LgYLLzLgYLLfLg6LlkLloLljLjh',\n  'LgYLLoLgELLELg8LlKLloLlVLjLLlXLly', 'LLCLLoLgQLLELgYLlKLg-Ll5LlsLloLbSLjgLbl',\n  'LgYLL0LgGLgFLghLl0LltLgsLlrLloLjfLbd', 'LgYLL1LgwLLELgxLg4',\n  'LgYLL1LgQLgMLg8LlXLlpLgsLlrLlHLbOLj2LbOLj8Ljs', 'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLblLbOLbSLjRLAMLb6Lb2LbsLbhLAxLUnLAHLUvLSALURLOALUPLSuLO1Lv5LOZLOTLvE',\n  'LLWLL_LgoLLELg1Lj9LlTLlm', 'LLXLL3',\n  'LLPLL2', 'LLWLL3',\n  'LLfLLN', 'LLXLLR',\n  'SaZbPSUR9bPCAm_AenFG8UAiSDSA9mUdcU-ubfZSnsO4LvKxUfsLgrO4MUJlAIdSdfUBsLUkLSrUFsOUgALhO6oA7u', 'LLCLLoLgQLLELgYLlKLg-Ll9LloLltLbOLjELjPLjPLAbLb1LbXLAyLbyLAZLUw',\n  'LgYLLQLgwLlj', 'v_cO-VvzrScI',\n]\n_0x2c7a.push(\n  'LLCLLoLgQLLELgYLlKLg-LlqLlC', 'LLCLLoLgQLLELgYLlKLg-Ll9LjALlsLj6LjN',\n  'LgYLLeLgQLLfLg-LlwLltLlf', 'LgYLLYLg6LgNLgYLlTLg-',\n  'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLblLbOLbSLjRLbSLbxLb1LbELbPLAXLURLSLLAc',\n  'LLRLLDLgQLgmLgxLgYLljLj2LjLLlXLblLjOLbLLjZLbSLbRLbtLbELbZLAZLURLSg',\n  'UzPUJdU80U_cATsO-0FGB', 'LgYLLeLgPLgNLg3LlpLloLlVLlQLlsLj6Lj9LbSLjZLASLAh',\n  'SaRUvRLlNLgeFGX', 'FILv_eUc9SvnU_6FGB'\n)\nvar _0x8d40 = {}\nvar _g = function(i) {\n  if (_0x8d40[i] === undefined) _0x8d40[i] = _0x4e8f(_0x4e11(_0x2c7a[i]))\n  return _0x8d40[i]\n}\n\n// 安全日志封装：移动版引擎宿主 API 极少，console 可能不存在，\n// 直接使用 console.log 在初始化/请求阶段抛错会导致脚本初始化失败或请求异常\nvar _0x6b0f = function() {\n  try {\n    if (typeof console !== 'undefined' && console.log) console.log.apply(console, arguments)\n  } catch (e) {}\n}\nvar _0x6b0e = function() {\n  try {\n    if (typeof console !== 'undefined' && console.error) console.error.apply(console, arguments)\n  } catch (e) {}\n}\n\nconst _0x6a02 = (url, options) => {\n  let abortFn = null\n  const p = new Promise((resolve, reject) => {\n    try {\n      const opts = options || {}\n      // 默认超时：竞速超时或调用方超时后，底层请求会在限期内自动终止，避免悬挂连接\n      if (!opts.timeout) opts.timeout = 5000\n      abortFn = request(url, opts, (err, resp) => {\n        if (err) return reject(err)\n        resolve(resp.body)\n      })\n    } catch (e) {\n      reject(e)\n    }\n  })\n  // 暴露中止能力，供竞速超时时取消底层请求\n  p.abort = () => { try { if (typeof abortFn === 'function') abortFn() } catch (e) {} }\n  return p\n}\n\n// 带响应头的请求封装：部分接口（如咪咕 listenSong）通过 302 返回真实直链，\n// 需读取 Location 头才能拿到可播放地址\nconst _0x6a01 = (url, options) => {\n  let abortFn = null\n  const p = new Promise((resolve, reject) => {\n    try {\n      const opts = options || {}\n      if (!opts.timeout) opts.timeout = 5000\n      abortFn = request(url, opts, (err, resp) => {\n        if (err) return reject(err)\n        resolve({\n          body: resp && resp.body,\n          headers: (resp && resp.headers) || {},\n          statusCode: resp && resp.statusCode,\n        })\n      })\n    } catch (e) {\n      reject(e)\n    }\n  })\n  p.abort = () => { try { if (typeof abortFn === 'function') abortFn() } catch (e) {} }\n  return p\n}\n\n// 带超时的请求封装，避免慢速API阻塞并发竞速\n// 超时优先中止底层 HTTP 请求（若封装链暴露了 abort），减少悬挂连接与无效上报\nconst _0x6a03 = function(promise, ms) {\n  var timer = null\n  var timeout = new Promise(function(_, reject) {\n    timer = setTimeout(function() {\n      try {\n        if (promise && typeof promise.abort === 'function') promise.abort()\n      } catch (e) {}\n      reject(new Error(_g(69) + ms + 'ms)'))\n    }, ms)\n  })\n  return Promise.race([promise, timeout]).then(function(v) {\n    clearTimeout(timer)\n    return v\n  }, function(e) {\n    clearTimeout(timer)\n    throw e\n  })\n}\n\nconst _0x6a04 = function(url) {\n  if (!url || typeof url !== 'string') return false\n  if (url.indexOf('http://') !== 0 && url.indexOf('https://') !== 0) return false\n  if (url.indexOf('panspace.kuwo.cn') !== -1) return false\n  // 加密母带/全景声容器（QQ A000/AI000/Q000 系，实为加密 ogg/mp4，下载后无法播放）\n  if (/(?:^|\\/)(?:AI000|A000|Q000|Q001)[0-9A-Za-z]{6,}\\.(?:flac|m4a|mp3|mp4)(?:$|\\?)/i.test(url)) return false\n  return true\n}\n\n// 媒体直链 https 升级：仅对已验证支持 https 的 CDN 生效，其余保持原样\nconst _0x6a09 = function(url) {\n  if (typeof url !== 'string' || url.indexOf('http://') !== 0) return url\n  var m = /^http:\\/\\/([^\\/?#]+)/.exec(url)\n  if (!m) return url\n  var host = m[1].toLowerCase().replace(/:\\d+$/, '')\n  if (/^(?:car-[a-z0-9-]+\\.kuwo\\.cn|(?:ws|dl)\\.stream\\.qqmusic\\.qq\\.com)$/.test(host)) return 'https://' + url.slice(7)\n  return url\n}\n\n// 统计上报：异步发送调用数据到控制面板，不阻塞主流程\n// 使用随机生成的用户ID区分用户，代替IP识别\nvar _cachedClientIp = ''\nvar _userId = ''\nvar _clientType = ''\n\n// 检测客户端类型（轻量 UA 嗅探，兼容无 navigator 的环境）\nvar _0x6b07 = function() {\n  try {\n    var ua = (globalThis && globalThis.navigator && globalThis.navigator.userAgent) || ''\n    if (/android/i.test(ua)) _clientType = 'Android'\n    else if (/iphone|ipad|ios/i.test(ua)) _clientType = 'iOS'\n    else if (/windows/i.test(ua)) _clientType = 'Windows'\n    else if (/macintosh|mac os/i.test(ua)) _clientType = 'macOS'\n    else if (/linux/i.test(ua)) _clientType = 'Linux'\n  } catch(e) {}\n  // 移动版无 navigator：用洛雪宿主环境标识兜底\n  if (!_clientType) {\n    try {\n      var env = (globalThis && globalThis.lx && globalThis.lx.env) || ''\n      if (env === 'mobile') _clientType = 'LX-Mobile'\n      else if (env === 'desktop') _clientType = 'LX-Desktop'\n    } catch(e) {}\n  }\n}\n\n// 设备特征：与后台 IP/UA 共同确定稳定用户ID（移动版仅能取到 env 与时区）\nvar _deviceFp = ''\nvar _0x6b12 = function() {\n  var parts = []\n  try {\n    if (globalThis && globalThis.lx && globalThis.lx.env) parts.push('env:' + globalThis.lx.env)\n  } catch(e) {}\n  try {\n    var nav = (globalThis && globalThis.navigator) || null\n    if (nav) {\n      if (nav.userAgent) parts.push('ua:' + nav.userAgent)\n      if (nav.language) parts.push('lang:' + nav.language)\n      if (nav.platform) parts.push('plat:' + nav.platform)\n      if (nav.hardwareConcurrency) parts.push('cores:' + nav.hardwareConcurrency)\n      if (nav.deviceMemory) parts.push('mem:' + nav.deviceMemory)\n    }\n  } catch(e) {}\n  try {\n    var scr = (globalThis && globalThis.screen) || null\n    if (scr) parts.push('scr:' + scr.width + 'x' + scr.height + 'x' + (scr.colorDepth || 0))\n  } catch(e) {}\n  try {\n    if (globalThis && typeof globalThis.devicePixelRatio === 'number') parts.push('dpr:' + globalThis.devicePixelRatio)\n  } catch(e) {}\n  try { parts.push('tz:' + new Date().getTimezoneOffset()) } catch(e) {}\n  _deviceFp = parts.join('|')\n}\n\nvar _0x6b06 = function() {\n  // 生成随机用户ID（格式: U + 12位随机十六进制）\n  var chars = '0123456789abcdef'\n  var id = 'U'\n  for (var i = 0; i < 12; i++) {\n    id += chars[Math.floor(Math.random() * 16)]\n  }\n  _userId = id\n}\n\nvar _clientIpPromise = null\n// 公网 IP 获取：多服务商顺序回退，结果复用同一 Promise（失败返回空串，不抛错）\nvar _0x6b08 = function() {\n  if (_clientIpPromise) return _clientIpPromise\n  _clientIpPromise = new Promise(function(resolve) {\n    var urls = [_g(97), _g(112), _g(113)]\n    var i = 0\n    var next = function() {\n      if (_cachedClientIp) { resolve(_cachedClientIp); return }\n      if (i >= urls.length) { resolve(''); return }\n      var u = urls[i++]\n      _0x6a02(u, { method: 'GET', timeout: 3000 }).then(function(body) {\n        var ip = body && (body.ip || body.query)\n        if (ip) {\n          _cachedClientIp = String(ip)\n          resolve(_cachedClientIp)\n          return\n        }\n        next()\n      }).catch(function() { next() })\n    }\n    next()\n  })\n  return _clientIpPromise\n}\n\n// 使用者IP上报：等待公网 IP 获取完成后再发送，后台以服务端观测 IP 优先\nvar _0x6b15 = function() {\n  if (!PANEL_REPORT_URL) return\n  var post = function() {\n    try {\n      var body = _g(108) + _g(88) + encodeURIComponent(_userId || '')\n        + _g(89) + encodeURIComponent(_clientType)\n      if (_cachedClientIp) body += _g(92) + encodeURIComponent(_cachedClientIp)\n      if (_deviceFp) body += _g(106) + encodeURIComponent(_deviceFp)\n      body += _g(115) + encodeURIComponent(SCRIPT_VERSION)\n      _0x6a01(PANEL_REPORT_URL, {\n        method: 'POST',\n        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },\n        body: body\n      }).then(function(resp) {\n        _0x6b13(resp && resp.statusCode, resp && resp.body)\n      }).catch(function() {})\n    } catch(e) {}\n  }\n  try {\n    _0x6b08().then(post, post)\n  } catch(e) {\n    post()\n  }\n}\n\n// 更新弹窗投递结果回传：成功但无弹窗=客户端「允许更新弹窗」开关关闭；失败=客户端拒绝（附原因）\nvar _0x6b16 = function(status, msg) {\n  if (!PANEL_REPORT_URL) return\n  try {\n    var body = _g(109) + _g(110) + status\n    if (msg) body += _g(111) + encodeURIComponent(String(msg).substring(0, 200))\n    if (_userId) body += _g(88) + encodeURIComponent(_userId)\n    if (_clientType) body += _g(89) + encodeURIComponent(_clientType)\n    if (_cachedClientIp) body += _g(92) + encodeURIComponent(_cachedClientIp)\n    if (_deviceFp) body += _g(106) + encodeURIComponent(_deviceFp)\n    _0x6a01(PANEL_REPORT_URL, {\n      method: 'POST',\n      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },\n      body: body\n    }).then(function(resp) {\n      _0x6b13(resp && resp.statusCode, resp && resp.body)\n    }).catch(function() {})\n  } catch(e) {}\n}\n\n// 面板回包统一处理：采纳后台发放的用户ID；命中黑名单或频率限制时本地停用\nvar _0x6b13 = function(statusCode, respBody) {\n  var body = respBody\n  if (typeof body === 'string') {\n    try { body = JSON.parse(body) } catch(e) { body = null }\n  }\n  if (body && typeof body === 'object') {\n    if (body.user_id) _userId = String(body.user_id)\n    if (body.userId) _userId = String(body.userId)\n    if (body.blacklisted === true) _scriptDisabled = true\n  }\n  if (statusCode === 403 || statusCode === 429) _scriptDisabled = true\n}\n\n// 接口失败熔断：连续失败 3 次后 5 分钟内跳过该接口，成功一次清零\nvar _sourceHealth = {}\nvar SOURCE_FAIL_LIMIT = 3\nvar SOURCE_COOLDOWN = 300000\nvar _0x6b1a = function(name) {\n  var st = _sourceHealth[name]\n  return !!(st && st.until > Date.now())\n}\nvar _0x6b1b = function(name, ok) {\n  if (ok) {\n    delete _sourceHealth[name]\n    return\n  }\n  var st = _sourceHealth[name] || { fails: 0, until: 0 }\n  st.fails++\n  if (st.fails >= SOURCE_FAIL_LIMIT) {\n    st.fails = 0\n    st.until = Date.now() + SOURCE_COOLDOWN\n  }\n  _sourceHealth[name] = st\n}\n\n// 用户ID兜底：弹窗不可用时，在最终失败提示中携带用户ID与脚本版本\nvar _pushUserIdOn = false\nvar _0x6b19 = function(text) {\n  var s = String(text || '')\n  if (!_pushUserIdOn || !_userId) return s\n  return s + '\\n' + _g(116) + _userId + _g(117) + SCRIPT_VERSION + '）'\n}\n\nvar _0x6b04 = function(platform, apiName, success, responseTime, quality) {\n  _0x6b1b(apiName, !!success)\n  if (!PANEL_REPORT_URL) return\n  try {\n    var q = String(quality || '')\n    var body = _g(84) + encodeURIComponent(platform)\n      + _g(85) + encodeURIComponent(apiName)\n      + _g(86) + (success ? 1 : 0)\n      + _g(87) + encodeURIComponent(String(responseTime))\n      + _g(88) + encodeURIComponent(_userId)\n      + _g(89) + encodeURIComponent(_clientType)\n      + _g(90)\n    if (q !== '') body += _g(91) + encodeURIComponent(q)\n    if (_cachedClientIp) body += _g(92) + encodeURIComponent(_cachedClientIp)\n    if (_deviceFp) body += _g(106) + encodeURIComponent(_deviceFp)\n    _0x6a01(PANEL_REPORT_URL, {\n      method: 'POST',\n      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },\n      body: body\n    }).then(function(resp) {\n      _0x6b13(resp && resp.statusCode, resp && resp.body)\n    }).catch(function() {})\n  } catch(e) {}\n}\n\n// 失效播放聚合上报：整首歌曲所有接口均失败时触发一次，按 request_id 去重合并\nvar _0x6b05 = function(platform, quality, candidates) {\n  if (!PANEL_REPORT_URL) return\n  try {\n    var _0x6b10 = []\n    for (var i = 0; i < candidates.length; i++) _0x6b10.push(candidates[i].name)\n    var reqId = 'R' + Math.random().toString(16).substring(2, 10) + Date.now().toString(16)\n    var body = _g(93)\n      + _g(94) + encodeURIComponent(reqId)\n      + '&platform=' + encodeURIComponent(platform)\n      + _g(88) + encodeURIComponent(_userId)\n      + _g(91) + encodeURIComponent(String(quality || ''))\n      + _g(95) + encodeURIComponent(JSON.stringify(_0x6b10))\n      + _g(96) + candidates.length\n    if (_cachedClientIp) body += _g(92) + encodeURIComponent(_cachedClientIp)\n    if (_deviceFp) body += _g(106) + encodeURIComponent(_deviceFp)\n    _0x6a01(PANEL_REPORT_URL, {\n      method: 'POST',\n      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },\n      body: body\n    }).then(function(resp) {\n      _0x6b13(resp && resp.statusCode, resp && resp.body)\n    }).catch(function() {})\n  } catch(e) {}\n}\n\nconst _0x6a05 = function(musicInfo) {\n  return musicInfo.hash || musicInfo.songmid || musicInfo.songId || musicInfo.id || musicInfo.rid || musicInfo.musicId || musicInfo.copyrightId || musicInfo.songid\n}\n\nconst _0x6a06 = function(platform, musicInfo) {\n  if (platform === _g(99)) return musicInfo.hash || musicInfo.songmid || musicInfo.id || musicInfo.rid || musicInfo.mid\n  if (platform === _g(100)) return musicInfo.songmid || musicInfo.strMediaMid || musicInfo.mediaId || musicInfo.id\n  if (platform === _g(101)) return musicInfo.copyrightId || musicInfo.songId || musicInfo.id || musicInfo.songmid\n  return musicInfo.songmid || musicInfo.id || musicInfo.songId || musicInfo.rid || musicInfo.hash\n}\n\nconst _0x6a07 = function(quality) {\n  var q = String(quality || '128k').toLowerCase()\n  if (q === 'jymaster' || q === 'jyeffect' || q === 'sky' || q === 'dolby' || q === 'atmos' || q === 'atmos_plus' || q === 'master') return 'lossless'\n  if (q === 'flac' || q === 'flac24bit' || q === 'hires') return 'lossless'\n  if (q === '320k' || q === '192k') return 'exhigh'\n  return 'standard'\n}\n\nconst _0x6a08 = function(musicInfo) {\n  var name = musicInfo.name || musicInfo.songName || ''\n  var singer = musicInfo.singer || musicInfo.artist || ''\n  if (name && singer) return name + ' ' + singer\n  return name\n}\n\n// ========== API 源获取函数 ==========\n\n// 念心SVIP - kw (从混淆代码提取的真实URL)\nvar _0x6d01 = {\n  [_g(103)]: _dec('nianxin_kw') + '?id={id}&level={level}&type=mp3',\n}\n// 302 中转解析：念心 kw/tx/kg 返回 *.php 接口地址，直接交给播放器会导致\n// 下载扩展名错误（.php 被存成 .mp3），文件打不开；探测 Location 取真实音频直链\n// Range 仅取 1 字节：若宿主自动跟随跳转，最多传输 1 字节，避免整首拉入内存\nconst _0x6a0a = function(url) {\n  return _0x6a01(url, {\n    method: 'GET',\n    headers: { 'User-Agent': 'Mozilla/5.0', 'Range': 'bytes=0-0' },\n    timeout: 3000,\n  }).then(function(resp) {\n    var h = (resp && resp.headers) || {}\n    var loc = h.location || h.Location\n    if (loc && _0x6a04(loc)) return loc\n    // 少数客户端会自动跟随跳转（读不到 Location）：回退接口地址，保证可播放\n    return url\n  }).catch(function() {\n    return url\n  })\n}\n\nconst _0x6c02 = function(source, musicInfo, quality) {\n  var songId = _0x6a06(source, musicInfo)\n  if (!songId) return Promise.reject(new Error(_g(19)))\n  var template = _0x6d01[source]\n  if (!template) return Promise.reject(new Error(_g(20)))\n  var level = _0x6a07(quality)\n  var url = template.replace('{id}', encodeURIComponent(String(songId))).replace('{level}', encodeURIComponent(level))\n  return _0x6a0a(url)\n}\n\n// 念心TX接口 - tx (返回302直链)\nvar NIANXIN_TX_URL = _dec('nianxin_tx')\nvar _0x6c03 = function(source, musicInfo, quality) {\n  if (source !== _g(100)) return Promise.reject(new Error(_g(21)))\n  var songId = _0x6a06('tx', musicInfo)\n  if (!songId) return Promise.reject(new Error(_g(22)))\n  var level = _0x6a07(quality)\n  // 该接口通过302重定向返回音频直链，解析 Location 后返回真实音频地址\n  return _0x6a0a(NIANXIN_TX_URL + '?id=' + encodeURIComponent(String(songId)) + '&level=' + level + '&type=mp3')\n}\n\n// 念心KG接口 - kg (返回302直链)\nvar NIANXIN_KG_URL = _dec('nianxin_kg')\nvar _0x6c06 = function(source, musicInfo, quality) {\n  if (source !== _g(99)) return Promise.reject(new Error(_g(23)))\n  var songId = _0x6a06('kg', musicInfo)\n  if (!songId) return Promise.reject(new Error(_g(24)))\n  var level = _0x6a07(quality)\n  return _0x6a0a(NIANXIN_KG_URL + '?id=' + encodeURIComponent(String(songId)) + '&level=' + level + '&type=mp3')\n}\n\n// gdstudio - 多平台支持 (wy/tx/kg/kw/mg)\nvar GDSTUDIO_SOURCE_MAP = { 'wy': 'netease', 'tx': 'qq', 'kg': 'kugou', 'kw': 'kuwo', 'mg': 'migu' }\nconst _0x6c0b = function(source, musicInfo, quality) {\n  var gdSource = GDSTUDIO_SOURCE_MAP[source]\n  if (!gdSource) return Promise.reject(new Error(_g(25)))\n  var songId = source === _g(102) ? _0x6a05(musicInfo) : _0x6a06(source, musicInfo)\n  if (!songId) return Promise.reject(new Error(_g(26)))\n  var brMap = { '128k': '128', '192k': '320', '320k': '320', 'flac': '740', 'hires': '999', 'flac24bit': '999', 'jyeffect': '999', 'sky': '999', 'jymaster': '999', 'dolby': '999', 'atmos': '999', 'atmos_plus': '999', 'master': '999' }\n  var br = brMap[quality] || '320'\n  return _0x6a02(_dec('gdstudio') + '?types=url&source=' + gdSource + '&id=' + encodeURIComponent(String(songId)) + '&br=' + br, {\n    method: 'GET',\n  }).then(function(body) {\n    if (body && body.url && _0x6a04(body.url)) return body.url\n    throw new Error(_g(27))\n  })\n}\n\n// QQ音乐直连vkey - tx (直接调用QQ音乐官方vkey接口，响应最快~0.13s)\n// 支持dolby全景声音质\nvar QQ_VKEY_URL = _dec('qq_vkey')\nvar QQ_CDN_URL = _dec('qq_cdn')\nvar QQ_VKEY_GUID = '10000'\n\nvar _qqVkeyRequest = function(filename, songmid) {\n  var payload = {\n    comm: { ct: 19, cv: 0, guid: QQ_VKEY_GUID, tmeAppID: 'qqmusic', qq: '0' },\n    hot: {\n      method: 'CgiGetHotVkey',\n      module: 'music.vkey.GetEVkey',\n      param: { filename: [filename], songmid: [String(songmid)] }\n    }\n  }\n  return _0x6a02(QQ_VKEY_URL, {\n    method: 'POST',\n    headers: { 'Content-Type': 'application/json' },\n    body: JSON.stringify(payload)\n  }).then(function(body) {\n    if (body && body.code === 0 && body.hot && body.hot.code === 0 &&\n        body.hot.data && body.hot.data.urls && body.hot.data.urls.length > 0) {\n      var purl = body.hot.data.urls[0].purl\n      if (purl) {\n        var fullUrl = QQ_CDN_URL + purl\n        if (_0x6a04(fullUrl)) return fullUrl\n      }\n    }\n    return null\n  })\n}\n\nvar _0x6c0c = function(source, musicInfo, quality) {\n  if (source !== _g(100)) return Promise.reject(new Error(_g(28)))\n  var songmid = musicInfo.songmid || musicInfo.strMediaMid || musicInfo.id || ''\n  var mediaMid = musicInfo.strMediaMid || songmid\n  if (!songmid) return Promise.reject(new Error(_g(29)))\n  // 音质格式映射，按优先级尝试\n  // QQ音乐CDN前缀: C400=128k, M800=320k, F000=FLAC, D000=HiRes\n  // A000/AI000(臻品母带)、Q000(全景声) 为加密容器，下载后无法播放，已剔除\n  var formatMap = {\n    '128k': [{ prefix: 'C400', ext: 'm4a' }],\n    '192k': [{ prefix: 'M800', ext: 'mp3' }, { prefix: 'C400', ext: 'm4a' }],\n    '320k': [{ prefix: 'M800', ext: 'mp3' }, { prefix: 'C400', ext: 'm4a' }],\n    'flac': [{ prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],\n    'flac24bit': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],\n    'hires': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],\n    'dolby': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],\n    'atmos': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],\n    'atmos_plus': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],\n    'jyeffect': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],\n    'sky': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],\n    'jymaster': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],\n    'master': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }]\n  }\n  var formats = formatMap[quality] || formatMap['320k']\n  // 依次尝试不同格式，第一个成功即返回\n  var tryFormat = function(index) {\n    if (index >= formats.length) {\n      return Promise.reject(new Error(_g(30)))\n    }\n    var fmt = formats[index]\n    var filename = fmt.prefix + mediaMid + '.' + fmt.ext\n    return _qqVkeyRequest(filename, songmid).then(function(url) {\n      if (url) return url\n      return tryFormat(index + 1)\n    })\n  }\n  return tryFormat(0)\n}\n\n// 玉宁熙tx主接口 - tx (带APIKEY)\nvar YNX_TX_URL = _dec('ynx_tx')\nvar YNX_TX2_URL = _dec('ynx_tx2')\nvar YNX_APIKEY = _dec('ynx_apikey_a') + _dec('ynx_apikey_b')\n\n// 校验玉宁熙返回的URL是否匹配请求的音质，避免音质降级\nvar _checkYnxQuality = function(quality, url) {\n  if (!url) return false\n  var q = String(quality || '128k').toLowerCase()\n  // 128k 不降级检查\n  if (q === '128k') return true\n  // 320k 不应返回 C400（128k m4a）\n  if (q === '320k' || q === '192k') {\n    return url.indexOf('C400') === -1\n  }\n  // 无损/全景声应包含 flac 或高品质标识，避免 C400\n  if (q === 'flac' || q === 'flac24bit' || q === 'hires' || q === 'dolby' || q === 'atmos' || q === 'atmos_plus' || q === 'jyeffect' || q === 'sky' || q === 'jymaster' || q === 'master') {\n    return url.indexOf('C400') === -1\n  }\n  return true\n}\n\nvar _0x6c01 = function(source, musicInfo, quality) {\n  if (source !== _g(100)) return Promise.reject(new Error(_g(31)))\n  var songmid = _0x6a06('tx', musicInfo)\n  if (!songmid) return Promise.reject(new Error(_g(32)))\n  // 音质映射为中文type参数\n  // 臻品母带=master, 臻品全景声=atmos/dolby, SQ无损=flac, HQ高品质=320k, 低品质=128k\n  var typeMap = { '128k': '低品质', '192k': 'HQ高品质', '320k': 'HQ高品质', 'flac': 'SQ无损', 'hires': 'SQ无损', 'flac24bit': '臻品全景声', 'dolby': '臻品全景声', 'atmos': '臻品全景声', 'atmos_plus': '臻品全景声', 'jyeffect': '臻品全景声', 'sky': '臻品全景声', 'jymaster': '臻品母带', 'master': '臻品母带' }\n  var type = encodeURIComponent(typeMap[quality] || 'HQ高品质')\n  // 主接口地址由资源表解码获得\n  return _0x6a02(YNX_TX_URL + '?type=' + type + '&mid=' + encodeURIComponent(String(songmid)) + '&apikey=' + YNX_APIKEY, {\n    method: 'GET',\n  }).then(function(body) {\n    if (body && body.code === 0 && body.data && body.data.music) {\n      var musicUrl = body.data.music\n      if (_0x6a04(musicUrl)) {\n        if (_checkYnxQuality(quality, musicUrl)) return musicUrl\n        throw new Error(_g(33))\n      }\n    }\n    // 主接口失败，尝试次接口\n    return _0x6a02(YNX_TX2_URL + '?mid=' + encodeURIComponent(String(songmid)), {\n      method: 'GET',\n    }).then(function(body2) {\n      if (body2) {\n        // 按音质依次尝试字段\n        var fields = ['song_play_url_hq', 'song_play_url_standard', 'song_play_url']\n        if (quality === 'flac' || quality === 'flac24bit') {\n          fields = ['song_play_url_pq', 'song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard', 'song_play_url']\n        } else if (quality === '128k') {\n          fields = ['song_play_url_standard', 'song_play_url', 'song_play_url_fq']\n        }\n        for (var i = 0; i < fields.length; i++) {\n          var url = body2[fields[i]]\n          if (url && _0x6a04(url)) {\n            if (_checkYnxQuality(quality, url)) return url\n          }\n        }\n      }\n      throw new Error(_g(34))\n    })\n  })\n}\n\n// 念心wy接口 - wy\nvar NIANXIN_WY_URL = _dec('nianxin_wy')\n\nvar _0x6c08 = function(source, musicInfo, quality) {\n  if (source !== _g(102)) return Promise.reject(new Error(_g(35)))\n  var songId = musicInfo.songId || musicInfo.musicId || musicInfo.id || ''\n  if (!songId) return Promise.reject(new Error(_g(36)))\n  var levelMap = { '128k': 'standard', '192k': 'exhigh', '320k': 'exhigh', 'flac': 'lossless', 'hires': 'hires', 'flac24bit': 'hires', 'jyeffect': 'jyeffect', 'sky': 'sky', 'jymaster': 'jymaster', 'dolby': 'dolby', 'atmos': 'dolby', 'atmos_plus': 'dolby', 'master': 'jymaster' }\n  var level = levelMap[quality] || 'exhigh'\n  return _0x6a02(NIANXIN_WY_URL + '?id=' + encodeURIComponent(String(songId)) + '&level=' + level, {\n    method: 'GET',\n  }).then(function(body) {\n    if (body && body.code === 200 && body.url && _0x6a04(body.url)) return body.url.trim()\n    throw new Error(_g(70) + (body && body.msg ? body.msg : '未返回有效链接'))\n  })\n}\n\n// wwwweb - wy/kw (POST JSON，返回真实直链)\nvar WWWWEB_URL = _dec('wwwweb')\nvar _0x6c0a = function(source, musicInfo, quality) {\n  if (source !== _g(102) && source !== _g(103)) return Promise.reject(new Error(_g(37)))\n  var songId = _0x6a06(source, musicInfo)\n  if (!songId) return Promise.reject(new Error(_g(38)))\n  return _0x6a02(WWWWEB_URL, {\n    method: 'POST',\n    headers: { 'Content-Type': 'application/json', 'User-Agent': 'lx-music-request/2.9.0' },\n    body: JSON.stringify({ source: source, musicId: String(songId), quality: quality || '320k' }),\n    timeout: 6000,\n  }).then(function(body) {\n    if (body && body.code === 200 && body.url && _0x6a04(body.url)) return body.url\n    throw new Error(_g(71) + (body && body.message ? body.message : '未返回有效链接'))\n  })\n}\n\n// ========== vkeys 腾讯直链 - tx ==========\n// GET /music/tencent/song/link?mid=<songmid> 直接返回腾讯官方可播放直链（多为FLAC）\nvar VKEYS_TX_URL = _dec('vkeys_tx')\nvar _0x6c04 = function(source, musicInfo, quality) {\n  if (source !== _g(100)) return Promise.reject(new Error(_g(43)))\n  var songId = _0x6a06('tx', musicInfo)\n  if (!songId) return Promise.reject(new Error(_g(44)))\n  return _0x6a02(VKEYS_TX_URL + '?mid=' + encodeURIComponent(String(songId)), {\n    method: 'GET',\n    timeout: 6000,\n  }).then(function(body) {\n    var u = body && body.data && (body.data.url || body.data.link)\n    if (u && _0x6a04(u)) return u\n    if (body && body.url && _0x6a04(body.url)) return body.url\n    throw new Error(_g(74) + (body && body.message ? body.message : '未返回有效链接'))\n  })\n}\n\n// ========== 咪咕搜索播放 - mg ==========\n// 音乐软件传入的咪咕ID多为copyrightId，需先经搜索接口换取18位contentId，\n// 再调用 listenSong.do（该接口302重定向到咪咕官方音频直链，免费曲目可用）\nvar MIGU_SEARCH_URL = _dec('migu_search')\nvar MIGU_LISTEN_URL = _dec('migu_listen')\n\nvar _isContentId = function(id) {\n  return /^\\d{18}$/.test(String(id || ''))\n}\n\nvar _0x6c0d = function(source, musicInfo, quality) {\n  if (source !== _g(101)) return Promise.reject(new Error(_g(45)))\n  var toneMap = { '128k': 'PQ', '192k': 'HQ', '320k': 'HQ', 'flac': 'SQ', 'hires': 'SQ', 'flac24bit': 'ZQ', 'atmos': 'ZQ', 'atmos_plus': 'ZQ', 'master': 'ZQ' }\n  var toneFlag = toneMap[quality] || 'HQ'\n  var rawId = _0x6a06('mg', musicInfo)\n\n  var buildListen = function(contentId, copyrightId) {\n    var u = MIGU_LISTEN_URL + '?toneFlag=' + toneFlag + '&contentId=' + encodeURIComponent(String(contentId))\n    if (copyrightId) u += '&copyrightId=' + encodeURIComponent(String(copyrightId))\n    return u + '&netType=01&resourceType=2&formatType=' + toneFlag + '&channel=014000D'\n  }\n\n  // 调用 listenSong.do：免费曲目返回 302 直链（读取 Location），VIP 曲目返回 JSON 提示\n  var resolveListen = function(contentId, copyrightId) {\n    var listenUrl = buildListen(contentId, copyrightId)\n    return _0x6a01(listenUrl, {\n      method: 'GET',\n      headers: {\n        'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36',\n        'Referer': _dec('migu_referer_app'),\n      },\n      timeout: 6000,\n    }).then(function(resp) {\n      var h = resp.headers || {}\n      var loc = h.location || h.Location\n      if (loc && _0x6a04(loc)) return loc\n      var body = resp.body\n      if (body && body.data && body.data.url && _0x6a04(body.data.url)) return body.data.url\n      if (body && body.url && _0x6a04(body.url)) return body.url\n      // JSON 响应说明无试听地址（多为 VIP 曲目）；否则视为已重定向到音频，直接返回接口地址\n      if (body && typeof body === 'object' && (body.info || body.msg || body.code)) {\n        throw new Error(_g(75) + (body.info || body.msg || '无试听地址'))\n      }\n      return listenUrl\n    })\n  }\n\n  // 同时拿到18位contentId与独立copyrightId时可直接解析；否则走搜索补齐参数\n  var rawCrid = musicInfo.copyrightId ? String(musicInfo.copyrightId) : ''\n  if (_isContentId(rawId) && rawCrid && !_isContentId(rawCrid)) {\n    return resolveListen(rawId, rawCrid)\n  }\n\n  var keyword = _0x6a08(musicInfo)\n  if (!keyword) return Promise.reject(new Error(_g(46)))\n  return _0x6a02(MIGU_SEARCH_URL + '?keyword=' + encodeURIComponent(keyword) + '&pageNo=1&pageSize=5', {\n    method: 'GET',\n    headers: {\n      'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36',\n      'Referer': _dec('migu_referer'),\n    },\n    timeout: 6000,\n  }).then(function(body) {\n    var list = body && body.data\n    if (!list || !list.length) throw new Error(_g(47))\n    // 优先匹配同名同歌手，其次同名，最后取第一条\n    var picked = null\n    var wantName = String(musicInfo.name || musicInfo.songName || '')\n    var wantSinger = String(musicInfo.singer || musicInfo.artist || '')\n    for (var i = 0; i < list.length; i++) {\n      var sameName = !wantName || String(list[i].songName || '') === wantName\n      var sameSinger = !wantSinger || String(list[i].singer || '').indexOf(wantSinger) !== -1\n      if (sameName && sameSinger) { picked = list[i]; break }\n      if (!picked && sameName) picked = list[i]\n    }\n    if (!picked) picked = list[0]\n    var contentId = picked.contentId || picked.songId || ''\n    if (!contentId) throw new Error(_g(48))\n    return resolveListen(contentId, picked.copyrightId || '')\n  })\n}\n\n// ========== 收集の聚合接口 (tx) ==========\nvar SHOUJI_TX_URL = _dec('shouji_tx_a') + _dec('shouji_tx_b') + _dec('shouji_tx_c')\n\nvar _0x6c0f = function(source, musicInfo, quality) {\n  if (source !== _g(100)) return Promise.reject(new Error(_g(51)))\n  var songmid = _0x6a06('tx', musicInfo) || _0x6a05(musicInfo)\n  if (!songmid) return Promise.reject(new Error(_g(52)))\n  return _0x6a02(SHOUJI_TX_URL + '&mid=' + encodeURIComponent(String(songmid)), {\n    method: 'GET',\n    timeout: 5000,\n  }).then(function(body) {\n    var u = body && (body.url || (body.data && body.data.url)) || ''\n    if (_0x6a04(u)) return u\n    throw new Error(_g(53))\n  })\n}\n// ========== v2.2.0 新增可用源 ==========\n\n// vkeys腾讯v2 - tx (mid + quality 参数)\nvar VKEYS_V2_URL = _dec('vkeys_tx_v2')\n\nvar _0x6c05 = function(source, musicInfo, quality) {\n  if (source !== _g(100)) return Promise.reject(new Error(_g(55)))\n  var songmid = _0x6a06('tx', musicInfo)\n  if (!songmid) return Promise.reject(new Error(_g(56)))\n  var qMap = { '128k': '6', '192k': '7', '320k': '8', 'flac': '10', 'flac24bit': '11', 'hires': '11', 'jyeffect': '11', 'sky': '11', 'dolby': '11', 'atmos': '11', 'atmos_plus': '11', 'jymaster': '11', 'master': '11' }\n  var qc = qMap[quality] || '8'\n  return _0x6a02(VKEYS_V2_URL + '?mid=' + encodeURIComponent(String(songmid)) + _g(91) + qc, {\n    method: 'GET',\n    timeout: 6000,\n  }).then(function(body) {\n    var u = body && body.data && (body.data.url || body.data.link)\n    if (u && _0x6a04(u)) return u\n    throw new Error(_g(78) + ((body && (body.message || body.msg)) || '未返回有效链接'))\n  })\n}\n\n// aa.cab - tx 搜索式取链 (msg + n + type 参数)\nvar AACAB_TX_URL = _dec('aa_cab_tx')\n\nvar _0x6c11 = function(source, musicInfo, quality) {\n  if (source !== _g(100)) return Promise.reject(new Error(_g(57)))\n  var keyword = _0x6a08(musicInfo)\n  if (!keyword) return Promise.reject(new Error(_g(58)))\n  // type: 0=M500(128k) 1=M800(320k) 4=F000(FLAC) 5=AI000(加密母带，不可播放)\n  // 母带/全景声类一律取 4（真 FLAC），不请求加密容器\n  var tMap = { '128k': '0', '192k': '1', '320k': '1', 'flac': '4', 'flac24bit': '4', 'hires': '4', 'jyeffect': '4', 'sky': '4', 'dolby': '4', 'atmos': '4', 'atmos_plus': '4', 'jymaster': '4', 'master': '4' }\n  var t = tMap[quality] || '1'\n  return _0x6a02(AACAB_TX_URL + '?msg=' + encodeURIComponent(keyword) + '&n=1&type=' + t, {\n    method: 'GET',\n    timeout: 6000,\n  }).then(function(body) {\n    if (body) {\n      var u = (body.data && (body.data.music || body.data.url)) || body.playUrl || body.url\n      if (u && _0x6a04(u)) return u\n    }\n    throw new Error(_g(59))\n  })\n}\n\n// oiapi咪咕 - mg 搜索式取链 (msg + br + n 参数)\nvar OIAPI_MIGU_URL = _dec('oiapi_migu')\n\nvar _0x6c12 = function(source, musicInfo, quality) {\n  if (source !== _g(101)) return Promise.reject(new Error(_g(60)))\n  var keyword = _0x6a08(musicInfo)\n  if (!keyword) return Promise.reject(new Error(_g(61)))\n  var brMap = { '128k': 'LQ', '192k': 'HQ', '320k': 'HQ', 'flac': 'SQ', 'flac24bit': 'SQ', 'hires': 'SQ', 'jyeffect': 'SQ', 'sky': 'SQ', 'dolby': 'SQ', 'atmos': 'SQ', 'atmos_plus': 'SQ', 'jymaster': 'SQ', 'master': 'SQ' }\n  var br = brMap[quality] || 'HQ'\n  return _0x6a02(OIAPI_MIGU_URL + '?msg=' + encodeURIComponent(keyword) + '&br=' + br + '&n=1', {\n    method: 'GET',\n    timeout: 6000,\n  }).then(function(body) {\n    var u = body && ((body.data && body.data.url) || body.url)\n    if (u && _0x6a04(u)) return u\n    throw new Error(_g(62))\n  })\n}\n\n// 酷我官方mobi - kw (官方接口，响应最快~0.1s)\nvar _0x6d02 = _dec('kw_mobi')\n\nvar _0x6c13 = function(source, musicInfo, quality) {\n  if (source !== _g(103)) return Promise.reject(new Error(_g(63)))\n  var rid = _0x6a06('kw', musicInfo)\n  if (!rid) return Promise.reject(new Error(_g(64)))\n  // 该接口 br=flac 返回 48k AAC；无损档必须用 2000kflac（真 FLAC）\n  var q = String(quality || '128k').toLowerCase()\n  var lossless = q !== '128k' && q !== '192k' && q !== '320k'\n  var br = q === '128k' ? '128kmp3' : (lossless ? '2000kflac' : '320kmp3')\n  return _0x6a02(_0x6d02 + '?f=web&user=0&source=kwplayerhd_ar_6.6.6.6_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid=' + encodeURIComponent(String(rid)) + '&br=' + br, {\n    method: 'GET',\n    headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' },\n    timeout: 5000,\n  }).then(function(body) {\n    var data = body && body.data\n    var u = data && data.url\n    if (!u || !_0x6a04(u)) throw new Error(_g(79) + ((body && (body.msg || body.message)) || '获取失败'))\n    // 校验实际返回格式，避免请求无损却拿到低码率 AAC\n    var fmt = String(data.format || '').toLowerCase()\n    var rate = Number(data.bitrate || 0)\n    if (lossless) {\n      if (fmt !== 'flac' && !(rate >= 1000)) throw new Error(_g(79) + _g(107))\n    } else if (q === '320k' || q === '192k') {\n      if (fmt !== 'flac' && !(rate >= 320)) throw new Error(_g(79) + _g(107))\n    }\n    return u\n  })\n}\n\n// ========== API 源列表 ==========\n// txTier: TX平台专用分层竞速优先级，1=优先层（真实音质、响应快），2=备用层\nconst _0x6b00 = [\n  // 公网源\n  { name: _g(0),       fetch: _0x6c01,       sources: [_g(100)], txTier: 2 },\n  { name: _g(1),     fetch: _0x6c02,     sources: [_g(103)] },\n  { name: _g(2),       fetch: _0x6c03,   sources: [_g(100)], txTier: 1 },\n  { name: _g(3),    fetch: _0x6c04,     sources: [_g(100)], txTier: 1 },\n  { name: _g(4),  fetch: _0x6c05,     sources: [_g(100)], txTier: 1 },\n  { name: _g(5),       fetch: _0x6c06,   sources: [_g(99)] },\n  { name: _g(7),        fetch: _0x6c08,   sources: [_g(102)] },\n  { name: _g(9),       fetch: _0x6c0a,      sources: [_g(102), _g(103)] },\n  { name: _g(10),     fetch: _0x6c0b,    sources: [_g(102)] },\n  // v1.1.7 新增源\n  { name: _g(11),   fetch: _0x6c0c,      sources: [_g(100)], txTier: 2 },\n  { name: _g(12),     fetch: _0x6c0d,    sources: [_g(101)] },\n  // v1.3.0 新增源\n  { name: _g(14),       fetch: _0x6c0f,    sources: [_g(100)], txTier: 2 },\n  // v2.2.0 新增可用源 - vkeys v2 / aa.cab / oiapi咪咕 / 酷我mobi\n  { name: _g(16),       fetch: _0x6c11,     sources: [_g(100)], txTier: 2 },\n  { name: _g(17),    fetch: _0x6c12,   sources: [_g(101)] },\n  { name: _g(18),      fetch: _0x6c13,      sources: [_g(103)] },\n]\n\n// ========== 核心逻辑：并发竞速策略 ==========\n// 对同一平台的所有可用源同时发起请求，取最快返回的有效URL\n// 每个源设置4秒超时，避免慢速API阻塞；任一成功即返回\nvar RACE_TIMEOUT = 4000\n\n// 安全调用源取链：同步异常转为 rejected Promise，避免提前中断竞速计数\nvar _0x6b1c = function(apiSource, source, musicInfo, quality) {\n  try {\n    return apiSource.fetch(source, musicInfo, quality)\n  } catch (e) {\n    return Promise.reject(e)\n  }\n}\n\n// 并发竞速：所有候选源同时请求，任一成功即返回\nvar _0x6b02 = function(candidates, source, musicInfo, quality) {\n  if (candidates.length === 0) {\n    return Promise.reject(new Error(_g(65)))\n  }\n  // 单源直接返回（带超时）\n  if (candidates.length === 1) {\n    var t0 = Date.now()\n    return _0x6a03(_0x6b1c(candidates[0], source, musicInfo, quality), RACE_TIMEOUT).then(function(url) {\n      var elapsed = Date.now() - t0\n      var ok = !!(url && _0x6a04(url))\n      _0x6b04(source, candidates[0].name, ok, elapsed, quality)\n      if (ok) return url\n      return Promise.reject(new Error(candidates[0].name + ': 无效URL'))\n    }).catch(function(e) {\n      var elapsed = Date.now() - t0\n      _0x6b04(source, candidates[0].name, false, elapsed, quality)\n      _0x6b05(source, quality, candidates)\n      throw new Error(_0x6b19(e && e.message ? e.message : e))\n    })\n  }\n  // 多源并发竞速\n  var errors = []\n  var resolved = false\n  var aborts = []\n  var abortAll = function() {\n    for (var k = 0; k < aborts.length; k++) {\n      try { aborts[k]() } catch (e) {}\n    }\n    aborts = []\n  }\n  return new Promise(function(resolve, reject) {\n    var pending = candidates.length\n    var onSettled = function() {\n      pending--\n      if (pending === 0 && !resolved) {\n        _0x6b05(source, quality, candidates)\n        abortAll()\n        reject(new Error(_0x6b19(_g(80) + errors.join('\\n'))))\n      }\n    }\n    for (var i = 0; i < candidates.length; i++) {\n      (function(apiSource) {\n        var t0 = Date.now()\n        var raw = _0x6b1c(apiSource, source, musicInfo, quality)\n        aborts.push(function() {\n          try { if (raw && typeof raw.abort === 'function') raw.abort() } catch (e) {}\n        })\n        _0x6a03(raw, RACE_TIMEOUT).then(function(url) {\n          if (resolved) return\n          var elapsed = Date.now() - t0\n          if (url && _0x6a04(url)) {\n            _0x6b04(source, apiSource.name, true, elapsed, quality)\n            resolved = true\n            abortAll()\n            resolve(url)\n          } else {\n            _0x6b04(source, apiSource.name, false, elapsed, quality)\n            errors.push(apiSource.name + ': 无效URL')\n            onSettled()\n          }\n        }).catch(function(e) {\n          if (resolved) return\n          var elapsed = Date.now() - t0\n          _0x6b04(source, apiSource.name, false, elapsed, quality)\n          errors.push(apiSource.name + ': ' + (e.message || e))\n          onSettled()\n        })\n      })(candidates[i])\n    }\n  })\n}\n\n// TX 平台延迟并发：优先层立即启动，备用层延迟300ms加入竞速\nvar _0x6b03 = function(tier1, tier2, source, musicInfo, quality) {\n  if (tier1.length === 0 && tier2.length === 0) {\n    return Promise.reject(new Error(_g(65)))\n  }\n  if (tier2.length === 0) return _0x6b02(tier1, source, musicInfo, quality)\n  if (tier1.length === 0) return _0x6b02(tier2, source, musicInfo, quality)\n\n  var errors = []\n  var resolved = false\n  var settled = 0\n  var totalPending = tier1.length + tier2.length\n  var aborts = []\n  var tier2Timer = null\n  var allTier = tier1.concat(tier2)\n  var abortAll = function() {\n    for (var k = 0; k < aborts.length; k++) {\n      try { aborts[k]() } catch (e) {}\n    }\n    aborts = []\n  }\n\n  return new Promise(function(resolve, reject) {\n    var onSettled = function() {\n      settled++\n      if (settled === totalPending && !resolved) {\n        if (tier2Timer) { clearTimeout(tier2Timer); tier2Timer = null }\n        _0x6b05(source, quality, allTier)\n        abortAll()\n        reject(new Error(_0x6b19(_g(80) + errors.join('\\n'))))\n      }\n    }\n    var launch = function(apiSource) {\n      if (resolved) return\n      var t0 = Date.now()\n      var raw = _0x6b1c(apiSource, source, musicInfo, quality)\n      aborts.push(function() {\n        try { if (raw && typeof raw.abort === 'function') raw.abort() } catch (e) {}\n      })\n      _0x6a03(raw, RACE_TIMEOUT).then(function(url) {\n        if (resolved) return\n        var elapsed = Date.now() - t0\n        if (url && _0x6a04(url)) {\n          _0x6b04(source, apiSource.name, true, elapsed, quality)\n          resolved = true\n          if (tier2Timer) { clearTimeout(tier2Timer); tier2Timer = null }\n          abortAll()\n          resolve(url)\n        } else {\n          _0x6b04(source, apiSource.name, false, elapsed, quality)\n          errors.push(apiSource.name + ': 无效URL')\n          onSettled()\n        }\n      }).catch(function(e) {\n        if (resolved) return\n        var elapsed = Date.now() - t0\n        _0x6b04(source, apiSource.name, false, elapsed, quality)\n        errors.push(apiSource.name + ': ' + (e.message || e))\n        onSettled()\n      })\n    }\n\n    // 优先层立即启动\n    for (var i = 0; i < tier1.length; i++) launch(tier1[i])\n    // 备用层延迟300ms启动，给优先层先发优势\n    if (typeof setTimeout === 'function') {\n      tier2Timer = setTimeout(function() {\n        tier2Timer = null\n        if (resolved) return\n        for (var j = 0; j < tier2.length; j++) launch(tier2[j])\n      }, 300)\n    } else {\n      for (var k = 0; k < tier2.length; k++) launch(tier2[k])\n    }\n  })\n}\n\nconst _0x6b01 = function(source, musicInfo, quality) {\n  // 版本被面板停用（精确清单/版本下限）时拒绝所有请求，与面板说明对齐\n  if (_scriptDisabled) {\n    return Promise.reject(new Error(_g(66)))\n  }\n  // 应用面板的最大音质限制：超出档位自动降级到允许的最高音质\n  quality = _0x6b09(quality)\n  // 筛选支持该平台的源\n  var candidates = []\n  for (var i = 0; i < _0x6b00.length; i++) {\n    if (_0x6b00[i].sources.indexOf(source) !== -1) {\n      candidates.push(_0x6b00[i])\n    }\n  }\n  if (candidates.length === 0) {\n    return Promise.reject(new Error(_g(81) + source))\n  }\n  // 按面板统计的请求速度（平均响应时间）重排优先级：快者先发\n  candidates = _0x6b0a(candidates, source)\n  // 跳过处于熔断期的接口；若全部处于熔断期则回退全部，避免无法播放\n  var healthy = []\n  for (var h = 0; h < candidates.length; h++) {\n    if (!_0x6b1a(candidates[h].name)) healthy.push(candidates[h])\n  }\n  if (healthy.length > 0) candidates = healthy\n  // TX 平台使用延迟并发：优先层立即启动，备用层延迟300ms加入\n  // 优先层为真实音质源（念心TX、vkeys腾讯/v2），备用层为玉宁熙、aa.cab 等\n  if (source === _g(100)) {\n    var tier1 = []\n    var tier2 = []\n    for (var j = 0; j < candidates.length; j++) {\n      if (candidates[j].txTier === 1) tier1.push(candidates[j])\n      else tier2.push(candidates[j])\n    }\n    return _0x6b03(tier1, tier2, source, musicInfo, quality).then(function(url) {\n      return _0x6a09(url)\n    })\n  }\n  return _0x6b02(candidates, source, musicInfo, quality).then(function(url) {\n    return _0x6a09(url)\n  })\n}\n\n// ========== _0x6b10 对象（对齐官方示例结构）==========\nconst _0x6b10 = {\n  [_g(103)]: {\n    [_g(98)]: function(musicInfo, quality) {\n      return _0x6b01('kw', musicInfo, quality)\n    },\n  },\n  [_g(99)]: {\n    [_g(98)]: function(musicInfo, quality) {\n      return _0x6b01('kg', musicInfo, quality)\n    },\n  },\n  [_g(100)]: {\n    [_g(98)]: function(musicInfo, quality) {\n      return _0x6b01('tx', musicInfo, quality)\n    },\n  },\n  [_g(102)]: {\n    [_g(98)]: function(musicInfo, quality) {\n      return _0x6b01('wy', musicInfo, quality)\n    },\n  },\n  [_g(101)]: {\n    [_g(98)]: function(musicInfo, quality) {\n      return _0x6b01('mg', musicInfo, quality)\n    },\n  },\n}\n\n// 注册应用 API 请求事件\n// 官方约定：回调必须返回 Promise；此处对平台缺失/参数缺失/同步异常全部兜底为 Promise.reject，\n// 避免同步抛错掩盖真实原因（初始化与请求阶段的异常在部分宿主中会导致脚本判定失败）\non(EVENT_NAMES.request, function(params) {\n  try {\n    var source = params ? params.source : ''\n    var action = params ? params.action : ''\n    var info = (params && params.info) || {}\n    switch (action) {\n      case _g(98): {\n        var api = _0x6b10[source]\n        if (!api || typeof api[_g(98)] !== 'function') {\n          return Promise.reject(new Error(_g(82) + source))\n        }\n        if (!info.musicInfo) {\n          return Promise.reject(new Error(_g(67)))\n        }\n        return api[_g(98)](info.musicInfo, info.type).catch(function(err) {\n          _0x6b0f(err)\n          return Promise.reject(err)\n        })\n      }\n      default:\n        _0x6b0e('action(' + action + ') not support')\n        return Promise.reject(new Error(_g(68)))\n    }\n  } catch (e) {\n    return Promise.reject(e)\n  }\n})\n\n// ========== 更新检查 ==========\n// 脚本初始化时异步检查面板是否有新版本，若有则发送 updateAlert 事件\n// 参考文档: https://www.lxmusic.cn/docs/music-source/\nvar SCRIPT_VERSION = 'v2.2.2-261031-fix'\n\n// 版本号格式：版本号-YYMMDD[-fix]，如 v2.2.2-261030-fix\n// 比较顺序：核心数字逐段 → 日期（缺省 0）→ fix 补丁级（无 0 / 有 1）\nvar _parseVersion = function(v) {\n  var s = String(v || '').trim().replace(/^v/i, '')\n  var m = /^(\\d+(?:\\.\\d+)*)(?:RC\\d+)?(?:-(\\d{6}))?(-fix)?$/i.exec(s)\n  if (!m) return { nums: [], date: 0, fix: 0 }\n  return {\n    nums: m[1].split('.').map(function(n) { return parseInt(n, 10) || 0 }),\n    date: m[2] ? parseInt(m[2], 10) : 0,\n    fix: m[3] ? 1 : 0\n  }\n}\n\nvar _compareVersion = function(v1, v2) {\n  var a = _parseVersion(v1)\n  var b = _parseVersion(v2)\n  var len = Math.max(a.nums.length, b.nums.length)\n  for (var i = 0; i < len; i++) {\n    var na = a.nums[i] || 0\n    var nb = b.nums[i] || 0\n    if (na > nb) return 1\n    if (na < nb) return -1\n  }\n  if (a.date !== b.date) return a.date > b.date ? 1 : -1\n  if (a.fix !== b.fix) return a.fix > b.fix ? 1 : -1\n  return 0\n}\n\n// ========== 消息收集器 ==========\n// LX 文档硬性限制：updateAlert 每次运行脚本只能调用一次（官方 preload 再次调用直接 reject）。\n// 因此广播/定向通知/停用提示/更新日志/用户ID 全部先入队，最后合并为唯一一条弹窗。\nvar _pendingMsgs = []\n// 本次运行是否已经发送过 updateAlert（官方限制每次运行只能弹一次）\nvar _alertSent = false\nvar _0x6b0b = function(text) {\n  if (!text) return\n  // 已弹过更新提示后不再入队：LX 不允许第二次 updateAlert，避免消息堆积\n  if (_alertSent) return\n  _pendingMsgs.push(String(text))\n}\n// 合并收集到的全部消息并只发送一次 updateAlert（总量截断 1024 字符）\nvar _0x6b0c = function(updateUrl) {\n  if (_alertSent) {\n    _pendingMsgs = []\n    return false\n  }\n  if (_pendingMsgs.length === 0) return false\n  var log = _pendingMsgs.join('\\n\\n')\n  if (log.length > 1024) log = log.substring(0, 1024)\n  _pendingMsgs = []\n  // 无论成功与否都标记已发送：重复调用必然被官方拒绝，无需再次尝试\n  _alertSent = true\n  // 始终携带 updateUrl 字段（无更新地址时为空串）：与可正常弹窗的 v2.2.2 行为一致\n  var data = { log: log, updateUrl: updateUrl || '' }\n  if (typeof send !== 'function') {\n    _0x6b16('fail', '客户端不支持 updateAlert')\n    return true\n  }\n  try {\n    var ret = send(EVENT_NAMES.updateAlert, data)\n    // 投递结果回传面板，悬停「弹窗投递」可诊断客户端开关状态\n    if (ret && typeof ret.then === 'function') {\n      ret.then(function() {\n        _0x6b16('ok')\n      }, function(e) {\n        _0x6b16('fail', e && e.message ? e.message : e)\n      })\n    } else {\n      _0x6b16('ok')\n    }\n  } catch (e) {\n    _0x6b16('fail', e && e.message ? e.message : e)\n  }\n  return true\n}\n\n// ========== 最大音质限制（面板 check_update 下发，用户规则优先于全局规则）==========\nvar _maxQuality = ''\n// 扩展音质档位：非官方档位，官方 preload 会按 supportQualitys 过滤，\n// 仅对允许扩展档位的客户端生效，不影响原有 4 档\nvar _EXTRA_QUALITYS = ['192k', 'hires', 'dolby', 'atmos', 'atmos_plus', 'jyeffect', 'sky', 'jymaster', 'master']\n// 档位高低（与面板 qualityWhitelist 逐一对应）\nvar _qualityRank = { standard: 0, '128k': 1, '192k': 2, '320k': 3, 'flac': 4, 'hires': 5, 'flac24bit': 6, dolby: 7, atmos: 7, atmos_plus: 7, jyeffect: 7, sky: 7, jymaster: 8, master: 8 }\nvar _0x6b09 = function(quality) {\n  if (!_maxQuality) return quality\n  var q = String(quality || '128k').toLowerCase()\n  var cap = String(_maxQuality).toLowerCase()\n  var rq = _qualityRank[q]\n  var rc = _qualityRank[cap]\n  // 未知档位不做降级，避免误伤应用新增的音质\n  if (rq === undefined || rc === undefined || rq <= rc) return quality\n  return cap\n}\n\n// ========== 版本停用 / 请求速度优先级（面板 check_update 下发）==========\n// 停用标志：命中精确停用清单或版本低于下限时置真，后续所有请求直接拒绝\nvar _scriptDisabled = false\n// 请求速度优先级：平台 => 按平均响应时间升序的接口名数组\nvar _sourcePriority = {}\n// 按面板下发的速度优先级排序候选源（未记录的接口排尾；无数据保持原顺序）\nvar _0x6b0a = function(candidates, source) {\n  var order = _sourcePriority ? _sourcePriority[source] : null\n  if (!order || order.length === 0) return candidates\n  var idx = {}\n  for (var i = 0; i < order.length; i++) idx[order[i]] = i\n  return candidates.slice().sort(function(a, b) {\n    var ia = idx[a.name] !== undefined ? idx[a.name] : 9999\n    var ib = idx[b.name] !== undefined ? idx[b.name] : 9999\n    return ia - ib\n  })\n}\n\n// 面板开关字段宽松判定：兼容 bool / 数字 / 字符串（\"0\"、\"false\" 视为关闭）\nvar _isOn = function(v) {\n  if (v === true) return true\n  if (v === false || v === null || v === undefined) return false\n  if (typeof v === 'number') return v !== 0\n  var s = String(v).toLowerCase()\n  return s !== '' && s !== '0' && s !== 'false' && s !== 'off' && s !== 'no'\n}\n\n// 面板轮询状态：首次拉取后改用 no_notify=1，避免定时刷新吞掉管理员推送消息\nvar _panelBusy = false\nvar _panelPolled = false\nvar _panelTimer = null\nvar _panelRetried = false\nvar _checkFailReported = false\n\n// 更新检查失败诊断：写入 alert_state，面板悬停可见（去重，避免轮询刷屏）\nvar _0x6b18 = function(msg) {\n  if (_checkFailReported) return\n  _checkFailReported = true\n  _0x6b16('fail', _g(114) + String(msg || '').substring(0, 160))\n}\n\n// 首次检查失败时重试一次（8 秒后），规避启动期瞬时网络失败\nvar _0x6b1d = function() {\n  if (_panelRetried) return\n  _panelRetried = true\n  if (typeof setTimeout !== 'function') return\n  setTimeout(function() {\n    try { _0x6b0d() } catch (e) {}\n  }, 8000)\n}\n\n// 拉取面板规则与通知（可重复执行：启动时一次，之后每 60 秒刷新一次）\nvar _0x6b0d = function() {\n  if (!PANEL_REPORT_URL) return\n  if (_panelBusy) return\n  // 从 report.php 地址推导出 api.php 地址\n  var apiUrl = PANEL_REPORT_URL.replace(/\\/report\\.php.*$/, _g(83))\n  if (apiUrl === PANEL_REPORT_URL) return\n  // 附带用户标识与设备特征，便于面板统计、身份识别与定向下发\n  apiUrl += _g(88) + encodeURIComponent(_userId || '')\n  if (_clientType) apiUrl += '&client_type=' + encodeURIComponent(_clientType)\n  if (_cachedClientIp) apiUrl += '&client_ip=' + encodeURIComponent(_cachedClientIp)\n  if (_deviceFp) apiUrl += _g(106) + encodeURIComponent(_deviceFp)\n  // 定时刷新只同步规则：不消费面板待推送消息，留给下次启动的首次拉取\n  if (_panelPolled) apiUrl += '&no_notify=1'\n  _panelBusy = true\n  _0x6a02(apiUrl, { method: 'GET', timeout: 5000 }).then(function(raw) {\n    _panelBusy = false\n    var body = raw\n    // 移动版部分客户端返回 JSON 字符串，需自行解析；解析失败直接跳过本次检查\n    if (typeof body === 'string') {\n      try { body = JSON.parse(body) } catch (e) { body = null }\n    }\n    if (!body || typeof body !== 'object') {\n      _0x6b0f('[HeiMusic] 面板响应无法解析，跳过本次更新检查')\n      _0x6b18('面板响应无法解析')\n      _0x6b1d()\n      return\n    }\n    _panelPolled = true\n    _panelRetried = false\n    _checkFailReported = false\n    // 采纳面板发放的用户ID（按 IP + 客户端特征映射，跨启动稳定）\n    if (body.userId) _userId = String(body.userId)\n    // 面板「随更新提示展示用户ID」开关状态（用于失败提示兜底）\n    _pushUserIdOn = _isOn(body.push_user_id)\n    // 用户ID文案最先入队：合并日志超过 1024 字被截断时 ID 仍保留（v2.2.2-261030-fix）\n    if (_pushUserIdOn && _userId) {\n      _0x6b0b('你的用户ID：' + _userId + '\\n（请勿泄露ID，在汇报问题时请带上此ID）')\n    }\n    // 面板公告（广播）与定向通知 —— 先入队，最后统一弹出\n    _0x6b0b(body.broadcast)\n    _0x6b0b(body.notify)\n    // 面板下发的最大音质限制，后续播放请求按此降级\n    if (body.max_quality !== undefined) _maxQuality = String(body.max_quality || '')\n    // 按请求速度排序的接口优先级（v2.2.1+）\n    if (body.source_priority && typeof body.source_priority === 'object') {\n      _sourcePriority = body.source_priority\n    }\n    // 版本停用判断：精确停用清单 + 版本下限（一键停用旧版本下发）\n    var disabled = body.disabled_versions\n    var isDisabled = Object.prototype.toString.call(disabled) === '[object Array]' && disabled.indexOf(SCRIPT_VERSION) !== -1\n    var below = body.disabled_below ? String(body.disabled_below) : ''\n    if (!isDisabled && below && _compareVersion(SCRIPT_VERSION, below) < 0) isDisabled = true\n    if (isDisabled) {\n      _scriptDisabled = true\n      _0x6b0b('您当前使用的版本 ' + SCRIPT_VERSION + ' 已被停用，请升级到最新版本。')\n    }\n    // 用户黑名单：命中后拒绝该用户所有请求，并推送提示\n    if (_isOn(body.blacklisted)) {\n      _scriptDisabled = true\n      _0x6b0b(_g(104))\n    }\n    // 更新日志（停用状态下不再提示更新，只提示升级）\n    var updateUrl = ''\n    if (!isDisabled && body.version && _compareVersion(body.version, SCRIPT_VERSION) > 0) {\n      _0x6b0b(body.log || ('发现新版本 ' + body.version))\n      updateUrl = body.updateUrl || ''\n    }\n    // 唯一一次 updateAlert：合并广播/通知/停用/更新/用户ID\n    _0x6b0c(updateUrl)\n  }).catch(function(e) {\n    // 更新检查失败不影响正常使用；回传诊断并重试一次\n    _panelBusy = false\n    _0x6b0f('[HeiMusic] 更新检查失败：' + (e && e.message ? e.message : e))\n    _0x6b18(e && e.message ? e.message : e)\n    _0x6b1d()\n  })\n}\n\n// 每 60 秒轮询一次面板（±5 秒抖动），加快用户ID与规则下发刷新\nvar _0x6b14 = function() {\n  if (typeof setTimeout !== 'function') return\n  // 测试环境不挂常驻定时器，由用例显式调用 refreshPanel\n  if (typeof globalThis !== 'undefined' && globalThis.__HM_TEST__) return\n  try { if (_panelTimer) clearTimeout(_panelTimer) } catch (e) {}\n  _panelTimer = setTimeout(function() {\n    try { _0x6b0d() } catch (e) {}\n    _0x6b14()\n  }, 55000 + Math.floor(Math.random() * 10000))\n}\n\n// 脚本初始化完成后发送 inited 事件告知应用\n// 官方约定：send(inited) 之前任何异常都会导致脚本初始化失败，\n// 因此将 inited 放在最前，用户标识/IP 检测与面板检查等非关键初始化放在其后并各自兜底\nsend(EVENT_NAMES.inited, {\n  sources: {\n    [_g(103)]: {\n      name: '酷我音乐',\n      type: 'music',\n      actions: [_g(98)],\n      qualitys: ['128k', '320k', 'flac', 'flac24bit'].concat(_EXTRA_QUALITYS),\n    },\n    [_g(99)]: {\n      name: '酷狗音乐',\n      type: 'music',\n      actions: [_g(98)],\n      qualitys: ['128k', '320k', 'flac', 'flac24bit'].concat(_EXTRA_QUALITYS),\n    },\n    [_g(100)]: {\n      name: 'QQ音乐',\n      type: 'music',\n      actions: [_g(98)],\n      // 基础 4 档 + 扩展档位：官方 preload 会过滤非官方档位，不影响原有 4 档\n      qualitys: ['128k', '320k', 'flac', 'flac24bit'].concat(_EXTRA_QUALITYS),\n    },\n    [_g(102)]: {\n      name: '网易云音乐',\n      type: 'music',\n      actions: [_g(98)],\n      qualitys: ['128k', '320k', 'flac', 'flac24bit'].concat(_EXTRA_QUALITYS),\n    },\n    [_g(101)]: {\n      name: '咪咕音乐',\n      type: 'music',\n      actions: [_g(98)],\n      qualitys: ['128k', '320k', 'flac', 'flac24bit'].concat(_EXTRA_QUALITYS),\n    },\n  },\n})\ntry { _0x6b06() } catch (e) {}\ntry { _0x6b07() } catch (e) {}\ntry { _0x6b12() } catch (e) {}\ntry { _0x6b08() } catch (e) {}\ntry { _0x6b15() } catch (e) {}\n// 立即拉取面板：与可正常弹窗的 v2.2.2 保持一致（延迟会被部分客户端丢掉事件）\ntry { _0x6b0d() } catch (e) {}\ntry { _0x6b14() } catch (e) {}\n\n// ===== 测试钩子（仅沙箱回归测试显式开启；LX 环境不定义 __HM_TEST__，自动跳过） =====\nif (typeof globalThis !== 'undefined' && globalThis.__HM_TEST__) {\n  globalThis.__hm_test = {\n    version: SCRIPT_VERSION,\n    API_SOURCES: _0x6b00,\n    isValidUrl: _0x6a04,\n    handleGetMusicUrl: _0x6b01,\n    fetchVkeysV2: _0x6c05,\n    fetchAaCabTx: _0x6c11,\n    fetchOiapiMigu: _0x6c12,\n    fetchKwMobi: _0x6c13,\n    fetchNianxinKw: _0x6c02,\n    fetchNianxinTx: _0x6c03,\n    fetchNianxinKg: _0x6c06,\n    normalizeUrl: _0x6a09,\n    QUALITY_RANK: _qualityRank,\n    EXTRA_QUALITYS: _EXTRA_QUALITYS,\n    sortByPriority: function(c, s) { return _0x6b0a(c, s) },\n    setPriority: function(p) { _sourcePriority = p },\n    isDisabled: function() { return _scriptDisabled },\n    handleReportResponse: _0x6b13,\n    getUserId: function() { return _userId },\n    getDeviceFp: function() { return _deviceFp },\n    refreshPanel: _0x6b0d,\n    compareVersion: _compareVersion,\n    reportIp: _0x6b15,\n    isSourceCooling: _0x6b1a,\n    markSourceHealth: _0x6b1b,\n    raceCandidates: _0x6b02,\n    hasAlertSent: function() { return _alertSent },\n    isPushIdOn: _isOn,\n  }\n}\n})()\n";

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
            console.warn("[HeiMusic-酷狗音乐] LX 音源初始化失败:", e && e.message);
        });
    }
    return __lxBootPromise;
}

module.exports = {
    platform: "HeiMusic-酷狗音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: "https://github.com/Crisy1084/music-free-plugins/raw/release/lx2musicfree/HeiMusic/%E9%85%B7%E7%8B%97%E9%9F%B3%E4%B9%90/index.js",
    description: "酷狗音乐 · LX 音源「Hei Music聚合源」移植(搜索=官方接口,取源=LX脚本)",
    supportedSearchType: ["music"],

    async search(query, page, type) {
        if (type !== "music") return { isEnd: true, data: [] };
        return PlatformSearch["kg"].searchMusic(query, page);
    },

    async getMediaSource(musicItem, quality) {
        const lx = await ensureLx();
        const supported = lx.getSupportedQualitys("kg");
        const chain = QUALITY_CHAIN[quality] || QUALITY_CHAIN.low;
        const lxQuality = chain.find((q) => supported.includes(q));
        if (!lxQuality) return null;
        const info = PlatformSearch.toLxMusicInfo("kg", musicItem);
        const url = await lx.getMusicUrl("kg", info, lxQuality);
        return {
            url,
            headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36" },
            maxAge: 600,
        };
    },
};
