# 汽水音乐（musicdl 移植）

汽水音乐是抖音旗下的流媒体音乐平台（Luna/汽水），曲库以华语流行、抖音热歌为主。本插件**不支持搜索**，仅支持通过分享链接导入单曲、试听播放与歌词。

## 基本信息

- 官网：https://www.qishui.com
- 源码出处：musicdl 的 `soda.py`（https://github.com/CharlesPikachu/musicdl ）
- 移植日期：2026-12-09

## 能力清单

| 能力 | 支持 |
| --- | --- |
| 搜索 | ❌（接口需官方签名，无法实现） |
| 播放 | ✅（仅约 60 秒试听） |
| 音质分级 | ✅（试听流 3 档） |
| 歌词 | ✅（逐字时间轴转 LRC） |
| 专辑页 | ❌ |
| 歌单 | ❌ |
| 排行榜 | ❌ |
| 链接导入单曲 | ✅（分享链接 / 短链 / track_id） |

## 接口说明

- **歌曲信息 + 歌词 + 试听地址**：`GET https://beta-luna.douyin.com/luna/h5/seo_track?track_id={id}&device_platform=web`，无需签名。返回：
  - `seo_track.track`：`id`、`name`、`duration`（毫秒）、`artists[].name`、`album.name`、`album.url_cover`（封面 = `urls[0] + uri + "~c5_500x500.jpg"`）；
  - `lyric.content`：逐字时间轴歌词，行格式 `[行起始ms,行时长ms]<字偏移ms,字时长ms,flag>字...`，插件转换为 LRC（移植 musicdl 的 `SodaTimedLyricsParser`）；
  - `track_player.url_player_info`：VOD `GetPlayInfo` 地址，请求后返回 `Result.Data.PlayInfoList`（`Quality` ∈ medium/higher/highest，约 60 秒试听 m4a，地址带签名时效）。失败响应带非零 `status_code` 与 `status_info.status_msg`。
- **分享页回退**：`GET https://music.douyin.com/qishui/share/track?track_id={id}`（iPhone Safari UA），HTML 里 `_ROUTER_DATA = {...}` 内含 `loaderData.track_page.audioWithLyricsOption`：`url` 为试听地址、`lyrics.sentences` 为逐句歌词、`trackInfo` 为歌曲信息。
- **链接识别**：`music.douyin.com/qishui/share/track?track_id=`、`qishui.douyin.com/s/xxx`（302 跳转后取 `track_id`）、`qishui.com/track/{id}`、纯数字 ID。

## 音质说明

| 档位 | 实际音源 |
| --- | --- |
| 低（low） | medium 试听流（约 64kbps m4a） |
| 标准（standard） | higher 试听流（约 128kbps m4a） |
| 高 / 超高（high/super） | highest 试听流（约 256kbps m4a） |

所有档位都是**约 60 秒的试听片段**，不是全曲。

## 已知限制

- **无法搜索**：搜索接口 `api.qishui.com/luna/search/track`（Android 端）与 `/luna/pc/search/track`（Web 端）实测均返回空响应，需官方客户端的设备指纹签名（X-Helios/X-Medusa 等），插件环境无法计算。只能通过分享链接导入单曲。
- **仅试听**：匿名取流只能拿到约 60 秒试听；全曲播放需要登录 cookie + 设备签名（go-music-dl 等项目也需官方客户端的 bdms.node 本地签名才能实现）。
- 试听流地址带签名与时效，插件设置了 300 秒短缓存，过期后自动重新取源。
- 已下架/无版权的曲目（分享页 `status_code=1000091`）无法导入，导入时会给出错误提示。
- musicdl 原版的第三方解析接口（qiuyu520.fun / qqovo.top）未移植：均为随时可能失效的个人服务。

## 参考

- 官网：https://www.qishui.com
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
- 签名机制参考：https://github.com/guohuiyuan/go-music-dl （全曲需官方客户端签名）

## 2026-12-09 晚间复测记录

- `seo_track` 对汽水首页抓到的真实 track_id 全部返回 `1000091 SEO页面歌曲未知`（疑似服务端收紧或按 UA/cookie/IP 门禁）
- 分享页 `_ROUTER_DATA` 对部分曲目元数据为空（title 为 "-"）
- 插件已做降级：SEO 失败 → 分享页回退；两路都拿不到时报错
- 结论：此源匿名可用性极不稳定，随时可能完全失效，保留仅作参考
