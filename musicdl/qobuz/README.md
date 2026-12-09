# Qobuz（musicdl 移植）

法国 Hi-Res 无损流媒体平台，曲库以古典、爵士、欧美Hi-Res 专辑见长，支持歌曲/专辑/歌手/歌单搜索与浏览。

## 基本信息

- 官网：https://www.qobuz.com
- 源码出处：musicdl 的 `qobuz.py` + `qobuzutils.py`（QobuzMusicClient），项目地址 https://github.com/CharlesPikachu/musicdl
- 移植日期：2026-12-09

## 能力清单

| 能力 | 支持情况 |
| --- | --- |
| 搜索（歌曲/专辑/歌手/歌单） | ✅ catalog/search 公开（需 app_id + md5 签名） |
| 播放 | ⚠️ 仅 30 秒试听（匿名 track/getFileUrl，mp3） |
| 音质 | ❌ 仅一档试听；全曲流（FLAC 24bit）需订阅账号 |
| 歌词 | ❌ 无公开歌词接口 |
| 专辑浏览 | ✅ album/get（曲目分页） |
| 歌单浏览 / 链接导入 | ✅ playlist/get、open.qobuz.com 链接导入 |
| 歌手页（专辑列表） | ✅ artist/get extra=albums |
| 排行榜 | ❌ 无公开榜单接口 |
| 单曲链接导入 | ✅ open.qobuz.com/track/{id} 或纯数字 ID |

## 接口说明

- 基址：`https://www.qobuz.com/api.json/0.2/`
- 公共参数：每个请求带 `app_id`、`request_ts`、`request_sig`
  - `app_id` / secret 来自 musicdl 硬编码（`SEARCH_APP_ID=712109809`，`SEARCH_APP_SECRET=589be88e4538daea11f509d29e4a23b1`；musicdl 会在其失效时从 open.qobuz.com 前端 main.js 中用正则 `app_id:"xxx",app_secret:"xxx"` 重新抓取）
  - **签名算法**（musicdl `getrequestsig`）：
    1. method 去掉斜杠（如 `catalog/search` → `catalogsearch`）
    2. 参数按 key 字典序排序，排除 `app_id`/`request_ts`/`request_sig`，把 `k+v` 依次拼接成字符串
    3. `md5(method + 参数串 + request_ts + secret)` 即 `request_sig`
- 搜索：`catalog/search?query={kw}&limit=20&offset={(page-1)*20}`，响应含 `tracks`/`albums`/`artists`/`playlists` 四个分区（各带 `items`/`total`）
- 试听播放：`track/getFileUrl?track_id={id}&format_id=5&intent=stream`（匿名返回 30 秒 mp3，`sample:true`，限制码 `UserUnauthenticated`；链接为 akamaized 地址带 hmac，约 24 小时有效）
- 专辑：`album/get?album_id={id}&limit=20&offset=`（曲目随 offset 分页）
- 歌单：`playlist/get?playlist_id={id}&extra=tracks&limit=50&offset=`
- 歌手专辑：`artist/get?artist_id={id}&extra=albums&limit=20&offset=`
- 单曲：`track/get?track_id={id}`

## 音质说明

匿名只能拿到 **30 秒 mp3 试听**（format_id=5）。Qobuz 的卖点 Hi-Res FLAC（format_id 27/7/6）需要订阅账号的 `X-User-Auth-Token` 起 session 再取加密 HLS 分段（AES-CTR 解密），插件不做。

## 已知限制

- **全曲不可播放**：需 Qobuz 订阅账号
- **地区限制**：Qobuz 服务覆盖不到中国大陆，部分地区网络直连 `www.qobuz.com` 会失败（Akamai 边缘节点拦截），需自行解决网络环境
- 歌词：Qobuz 官方 API 无公开歌词接口
- 歌手页无"单曲"列表接口，仅支持专辑维度

## 参考

- 官网：https://www.qobuz.com
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
