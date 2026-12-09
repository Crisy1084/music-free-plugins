# TIDAL（musicdl 移植说明）

挪威 HiFi 流媒体平台（高解析度无损/杜比全景声）。**此源无法移植为可用插件，仅存档说明。**

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://tidal.com |
| 源码出处 | musicdl 的 [tidal.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/tidal.py) |
| 移植状态 | ❌ **不可用** |

## 失效原因

1. **搜索就需要账号 token**：musicdl 类初始化时即断言（assert）必须配置 cookies——token 来自 TV 设备授权流程（link.tidal.com 人工登录）+ refresh_token 换 access_token，插件环境无法完成交互式授权
2. **全曲播放需 VIP**：playbackinfopostpaywall 接口对免费/匿名请求只返回试听或拒绝
3. **主流音轨加密**：BT 流为 AES-CTR（虽然 master key 可解 securityToken，但需要账号上下文），DASH 流为 Widevine DRM
4. 第三方中转（zarz.moe 等）存在验证挑战，不稳定且不可依赖

## musicdl 原方案（需账号，仅供了解）

- 搜索：`GET https://api.tidalhifi.com/v1/search?query=&countryCode=&limit=&offset=`，需 `X-Tidal-Token` + `Bearer` access_token
- 取流：`GET https://api.tidalhifi.com/v1/tracks/{id}/playbackinfopostpaywall?v1...`
- 解密：securityToken 用 master key `UIlTTEMmmLfGowo/UC60x2H45W6MdGgTRfo/umg4754=` 做 AES 解密

## 参考

- 官网：https://tidal.com
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
