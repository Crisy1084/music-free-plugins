# SoundCloud（musicdl 移植）

全球最大独立音乐人社区之一，DJ 混音、remix、demo、播客内容丰富，匿名可用官方 API v2。

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://soundcloud.com |
| 源码出处 | musicdl 的 [soundcloud.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/soundcloud.py) |
| 移植日期 | 2026-12-09 |
| 鉴权 | 无需登录（`client_id` 自动从首页 JS 提取，带硬编码兜底值） |

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ 音乐/歌手 | `offset` 翻页，每页 20 |
| 播放 | ✅ | progressive（mp3 直链，少数曲目）或 HLS m3u8（aac 96/160k） |
| 音质 | ✅ 两档实质 | aac_96k / aac_160k（super/high 同为 160k，low/standard 同为 96k） |
| 歌词 | ❌ | 平台不提供 |
| 歌手作品 | ✅ | `/users/{id}/tracks` |
| 排行榜 | ❌ | charts 接口已废弃（实测返回空） |
| 链接导入 | ✅ 歌单 | `/resolve` |

## 接口说明

- client_id 获取：`GET https://soundcloud.com/` → 提取 `<script src="https://a-v2.sndcdn.com/assets/...">` → 倒序拉取 JS → 正则 `client_id[:=]"32位"`；失败用兜底值
- 搜索：`GET https://api-v2.soundcloud.com/search/tracks?q=&client_id=&limit=20&offset=&linked_partitioning=1`
- 取流：`GET /tracks/{id}` 取 `media.transcodings` → 对目标 transcoding.url 请求 `?client_id=&track_authorization=` → 返回 `{url}`：
  - `progressive` 协议 → mp3 直链
  - `hls` 协议 → fMP4 m3u8（安卓 ExoPlayer 原生支持）
  - `ctr-encrypted-hls` / `cbc-encrypted-hls` → DRM 加密流，插件跳过
- 歌单导入：`GET /resolve?url=&client_id=`

## 已知限制

- **桌面版无法播放**：MusicFree 桌面版基于 howler.js，不支持 m3u8；安卓/iOS 原生播放器支持
- 当前抽样统计：56/60 曲目纯 HLS、4/60 DRM 加密、仅 1/60 有 progressive——**实质上是 HLS 源**
- MONETIZE 政策曲目（大型厂牌）只有 DRM 加密流，`getMediaSource` 返回 null
- client_id 会定期轮换，插件每次启动自动重新抓取

## 参考

- 官网：https://soundcloud.com
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
