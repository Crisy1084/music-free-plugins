# 网易云音乐（musicdl 移植）

国内最大的数字音乐平台之一，曲库以正版华语流行音乐为主（歌曲、专辑、歌单、排行榜）。本插件提供搜索、播放、歌词、专辑、排行榜与链接导入能力。

## 基本信息

- 官网：<https://music.163.com/>
- 源码出处：musicdl 的 `netease.py`（NeteaseMusicClient），仓库 <https://github.com/CharlesPikachu/musicdl>
- 移植日期：2026-12-09

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ | 官方 cloudsearch 接口，仅歌曲，翻页正常 |
| 播放 | ✅ | 官方 eapi 取流，VIP 歌曲回退第三方解析 |
| 音质 | ✅ | 四档映射，最高实测 320kbps（见音质说明） |
| 歌词 | ✅ | 官方接口，含翻译歌词（如有） |
| 专辑 | ✅ | 搜索结果携带专辑 id，进入专辑页可看全部曲目 |
| 歌单 | ✅ | 支持歌单链接导入（非搜索） |
| 排行榜 | ✅ | 官方 `api/toplist` 全部 65 个榜单 |
| 链接导入 | ✅ | 单曲链接 / 纯数字 id；歌单链接 |

## 接口说明

以下均已实测可用（2026-12-09）。公共请求头：`User-Agent: Chrome`、`Referer: https://music.163.com/`、`Cookie: os=pc; appver=; osver=; deviceId=pyncm!; MUSIC_U=<musicdl 内置共享账号 cookie>`。

| 用途 | 端点 | 关键参数 |
| --- | --- | --- |
| 搜索 | `POST https://music.163.com/api/cloudsearch/pc` | form：`s`（关键词）、`type=1`、`limit=30`、`offset=(page-1)*30`；返回 `result.songs[]`（id/name/ar/al/dt）、`result.songCount` |
| 取流 | `POST https://interface3.music.163.com/eapi/song/enhance/player/url/v1` | form：`params=<hex>`；返回 `data[0].url/level/expi` |
| 歌词 | `POST https://interface3.music.163.com/api/song/lyric` | form：`id`、`lv=0`、`tv=0`、`kv=0` 等；返回 `lrc.lyric`（原文）、`tlyric.lyric`（翻译） |
| 专辑 | `GET https://music.163.com/api/v1/album/{id}` | 返回顶层 `songs[]` 与 `album` 元信息 |
| 排行榜列表 | `GET https://music.163.com/api/toplist` | 返回 `list[]`（id/name/coverImgUrl） |
| 榜单详情/歌单 | `POST https://music.163.com/api/v6/playlist/detail` | form：`id`、`n=1000`；返回 `playlist.tracks[]` |
| 单曲详情 | `POST https://interface3.music.163.com/api/v3/song/detail` | form：`c=[{"id":<id>,"v":0}]`（导入用） |

### eapi 加密（取流）

与 musicdl 的 `EapiCryptoUtils.encryptparams` 完全一致，**纯 AES + MD5，不涉及 RSA**，可用 crypto-js 等价移植：

1. `urlPath = /eapi/song/enhance/player/url/v1` 路径中的 `/eapi/` 替换为 `/api/`
2. `digest = md5("nobody{urlPath}use{payloadJson}md5forencrypt")`
3. `text = "{urlPath}-36cd479b6b5-{payloadJson}-36cd479b6b5-{digest}"`
4. 用 `key = "e82ckenh8dichen8"`（16 字节）做 **AES-128-ECB（PKCS7）**，输出小写 hex 即 `params`
5. payload 内含 `ids`、`level`、`encodeType`、`header`（os=pc, deviceId=pyncm!）

### 第三方解析回退

VIP/付费歌曲官方接口返回 `url=null`（code -110），此时回退 musicdl 源码内置的第三方解析通道：

- `GET https://musicapi.haitangw.net/music/wy.php?id={id}&level=exhigh&type=json` → `data.url`（实测 2026-12-09 可用，返回 320kbps mp3 直链）

musicdl 中其余十余个第三方解析通道（tmetu、gdstudio 等）实测已失效或超时，未移植。

## 音质说明

| MusicFree 音质 | eapi level | 实测（共享 MUSIC_U 账号） |
| --- | --- | --- |
| low | standard | 128kbps mp3 |
| standard | higher | 192kbps mp3 |
| high | exhigh | 320kbps mp3 |
| super | lossless | 请求无损会被账号降级为 320kbps mp3 |

- 共享 cookie 账号为普通账号：VIP 歌曲走第三方解析（320kbps），免费歌曲官方直链最高 exhigh（320kbps）
- 用户如更换自己的 `MUSIC_U`（黑胶 VIP），super 档可拿到 lossless/hires，插件不需要改代码
- 播放直链约 20 分钟有效，`maxAge` 设为 600 秒

## 已知限制

- 免费账号 + 共享 cookie 的组合拿不到无损/Hi-Res：`super` 实际返回 320kbps（接口侧自动降级，属官方行为）
- 部分 VIP 歌曲完全依赖第三方解析通道，该通道为公益接口，存在失效可能；失效时会 throw，应用按协议尝试其他音质/提示失败
- 仅支持歌曲搜索（`supportedSearchType: ['music']`），不支持歌手/歌单/专辑搜索
- 播放直链为 http/https 均可，插件统一升级为 https

## 参考

- 官网：<https://music.163.com/>
- musicdl 仓库：<https://github.com/CharlesPikachu/musicdl>（`musicdl/modules/sources/netease.py`、`musicdl/modules/utils/neteaseutils.py`）
