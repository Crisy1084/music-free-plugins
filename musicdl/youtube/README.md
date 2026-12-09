# YouTube（musicdl 移植）

全球最大视频平台，此处使用 YouTube Music 曲库（歌曲版本、专辑归类更干净），匿名可搜歌并直接播放 googlevideo 音频直链（AAC/Opus，全曲）。

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://music.youtube.com |
| 源码出处 | musicdl 的 [youtube.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/youtube.py)（依赖 youtubeutils.py） |
| 移植日期 | 2026-12-09 |
| 鉴权 | 全链路匿名（innertube API 公开 key），无需登录 |

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ 音乐 | innertube `/youtubei/v1/search`（WEB_REMIX 客户端 + songs 过滤），continuation 翻页，每页 20 |
| 播放 | ✅ 全曲 | innertube `/youtubei/v1/player`（iOS 客户端），googlevideo 直链无需解签 |
| 音质 | ✅ 3 档 | low=48k HE-AAC / standard=128k AAC(m4a) / high=super=132k Opus（webm） |
| 歌词 | ❌ | YTM 歌词接口需走 `/next` 链路，未实现 |
| 专辑 | ❌ | 未实现（YTM 专辑需要 browse 接口解析） |
| 歌单 | ❌ | 未实现 |
| 排行榜 | ❌ | 未实现 |
| 链接导入 | ✅ 单曲 | `youtube.com/watch?v=` / `youtu.be/` / `music.youtube.com` / `shorts` / 纯 11 位 ID |

## 接口说明

### 1. 搜索（与 musicdl 用的 ytmusicapi 同链路）

`POST https://music.youtube.com/youtubei/v1/search?key=AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8&prettyPrint=false`

- 客户端：`clientName: WEB_REMIX`（`X-YouTube-Client-Name: 67`）
- 「歌曲」过滤：`params: "EgWKAQIIAWoKEAkQBRAKEAMQBA%3D%3D"`（URL 编码形式原样提交）
- 翻页：响应 `musicShelfRenderer.continuations[0].nextContinuationData.continuation` → 下一页请求改为 `{continuation: <token>}`，结果在 `continuationContents.musicShelfContinuation`
- 结果解析：`musicResponsiveListItemRenderer` 的 flexColumns → 标题 /「歌手 • 专辑 • 时长」/ 播放次数

### 2. 取流（全曲直链）

`POST https://www.youtube.com/youtubei/v1/player?key=AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8&prettyPrint=false`

- 客户端：`clientName: IOS`（`X-YouTube-Client-Name: 5`，版本 20.10.4，iOS UA）
- body：`videoId` + `playbackContext.contentPlaybackContext.html5Preference` + `contentCheckOk/racyCheckOk`
- 响应 `streamingData.adaptiveFormats`：iOS 客户端直接给带签名的 `url`（无 `signatureCipher`，**无需跑 YouTube player JS 解 n 参数**），过滤 `audio/*` 且无 `drmFamilies` 的格式即可播
- 直链 host 形如 `rr*---*.googlevideo.com`，约 6 小时过期（URL 带 `expire` 参数），支持 Range 分段请求

## 音质说明

| 档位 | 实际内容 |
| --- | --- |
| low | itag 139 HE-AAC ~48kbps（m4a） |
| standard | itag 140 AAC-LC ~128kbps（m4a，兼容性最好） |
| high / super | itag 251 Opus ~132kbps（webm） |

匿名可取的最高音质即 ~132kbps 音频轨（视频画面轨已过滤），无法获得更高码率。

## 与 musicdl 原版的差异（如实说明）

- musicdl 取流优先 **visionos 客户端**，失败后回退 web_embedded / tv_downgraded（TVHTML5），且需要用 **EJS（外置 Node 进程跑 YouTube player JS）** 解 signature/n 参数。插件环境无法起子进程，该方案不可移植。
- 实测（2026-12-09）：visionos / TVHTML5 客户端已被风控（`LOGIN_REQUIRED: Sign in to confirm you're not a bot`），web_embedded 对部分视频返回 unavailable；**iOS 客户端仍匿名可用**，故插件以 iOS 客户端为主链路。

## 已知限制

- **匿名通道风险**：整条链路依赖 innertube 匿名访问；YouTube 对无 cookie 请求的风控策略随时间/IP 变化，iOS 客户端版本号（20.10.4）也可能需要随 YouTube 更新轮换，失效时表现为 `Sign in to confirm you're not a bot`
- googlevideo 直链带 `ip` 参数，理论上与取流请求同 IP 使用（插件在设备本地取流，正常使用不受影响）
- 搜索翻页的 continuation 链保存在插件内存中，应用重启后跳到第 N 页会自动从第 1 页补链（多几次顺序请求）
- 无法播放年龄限制 / 需登录确认的视频（匿名 playabilityStatus 非 OK 时报错）

## 参考

- 官网：https://music.youtube.com
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
- yt-dlp（iOS 客户端参数参考）：https://github.com/yt-dlp/yt-dlp
