# Spotify（musicdl 移植）

全球最大流媒体音乐平台（Spotify），曲库以欧美及国际曲目为主。**匿名场景下仅 30 秒官方试听可播**，全曲受 DRM 保护，无法获取。

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://open.spotify.com |
| 源码出处 | musicdl 的 [spotify.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/spotify.py)（依赖 spotifyutils.py） |
| 移植日期 | 2026-12-09 |
| 鉴权 | 匿名 token 链路（TOTP 换 access_token），无需登录 |

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ 音乐 | pathfinder GraphQL `searchDesktop`，offset/limit 翻页，每页 20 |
| 播放 | ⚠️ 仅 30 秒试听 | 官方全曲为 DRM 加密，匿名仅 embed 页暴露的 `audioPreview`（30s MP3）可播 |
| 音质 | ⚠️ 单档 | 所有音质档返回同一 128kbps 左右的试听 MP3 |
| 歌词 | ❌ | 匿名无法访问 Musixmatch 歌词接口 |
| 专辑 | ❌ | 需要 persisted query hash 从 web-player JS 包提取，链路过长未实现 |
| 歌手 | ❌ | 同上 |
| 歌单 | ❌ | 同上 |
| 排行榜 | ❌ | 未实现 |
| 链接导入 | ❌ | 未实现（可自行搜索） |

## 接口说明

### 1. 匿名 token 链路（移植自 musicdl 的 spotifyutils.py）

1. **获取 clientVersion / deviceId**：`GET https://open.spotify.com/`
   - `Set-Cookie: sp_t=<uuid>` → deviceId
   - `<script id="appServerConfig" type="text/plain">` 内 Base64 JSON → `clientVersion`
2. **TOTP 生成**（每次请求 token 前实时计算）：
   - secret：硬编码字节数组，按版本号轮换。插件内置 v61：
     `[44,55,47,42,70,40,34,114,76,74,50,111,120,97,75,76,94,102,43,69,49,120,118,80,64,78]`
   - 变换：`transformed[i] = secret[i] ^ ((i % 33) + 9)`，转十进制数字符串拼接
   - 该字符串作 HMAC-SHA1 密钥，对 `floor(unixtime / 30)` 的 8 字节大端表示做摘要
   - 取 `digest[19] & 0xf` 偏移的 4 字节 → `& 0x7fffffff % 1000000` → 6 位数字
3. **换 access_token**：`GET https://open.spotify.com/api/token?reason=init&productType=web-player&totp=<code>&totpVer=61&totpServer=<code>`
   - 返回 `accessToken` / `clientId` / `accessTokenExpirationTimestampMs`（`isAnonymous: true`）
4. **换 client_token**（搜索请求头需要）：`POST https://clienttoken.spotify.com/v1/clienttoken`
   - body：`client_data.client_version` + `client_id` + `js_sdk_data`（设备信息可伪造）

### 2. 搜索

`POST https://api-partner.spotify.com/pathfinder/v2/query`

- 请求头：`Authorization: Bearer <accessToken>`、`Client-Token`、`Spotify-App-Version`
- payload：`operationName: "searchDesktop"`，persisted query sha256：
  `fcad5a3e0d5af727fb76966f06971c19cfa2275e6ff7671196753e008611873c`
- variables：`searchTerm` / `offset` / `limit(20)` / `numberOfTopResults(5)` 等
- 结果路径：`data.searchV2.tracksV2.items[].item.data`（`id`/`name`/`artists.items[].profile.name`/`albumOfTrack`/`duration.totalMilliseconds`）
- 实测注意：**该持久化查询已不再返回 `preview_url` 字段**，试听需走 embed 页（见下）

### 3. 试听地址（播放）

`GET https://open.spotify.com/embed/track/<id>`

- 页面内 `<script id="__NEXT_DATA__" type="application/json">` → `props.pageProps.state.data.entity.audioPreview.url`
- 即 `https://p.scdn.co/mp3-preview/<hash>`（约 30 秒 MP3，HTTP 206 支持 Range）
- 部分曲目无 `audioPreview`，此时播放报错（无可用试听）

## 音质说明

| 档位 | 实际内容 |
| --- | --- |
| low / standard / high / super | 同一 30 秒试听 MP3（~128 kbps audio/mpeg） |

官方全曲流为 Widevine DRM 加密（musicdl 源码作者亦标注 `TODO: Solve DRM Issues`）；musicdl 内置的第三方下载站（spotubedl / spotidown / rapidapi 等）均为「转 YouTube 再转 MP3」的中转链路或多步异步任务，不适合插件 10 秒取流窗口，故未移植。

## 已知限制

- **只能听 30 秒试听**：这是匿名可播放的全部内容，无解
- 试听依赖 embed 页暴露的 `audioPreview`，Spotify 随时可能下线该字段
- TOTP secret 硬编码于前端逻辑，Spotify 轮换版本号（当前 v61）后需更新插件
- 搜索结果中部分曲目因地区/版权原因可能拿不到试听
- 插件所有请求带伪造浏览器头；请求频次过高可能触发风控

## 参考

- 官网：https://open.spotify.com
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
