# Free Music Archive（musicdl 移植）

Free Music Archive（FMA）是一个老牌的自由授权音乐库（CC 授权为主，独立音乐人上传），提供全曲试听与下载。本插件搜索其曲库并直接播放 mp3。

## 基本信息

- 官网：https://freemusicarchive.org
- 源码出处：musicdl 的 `fma.py`（https://github.com/CharlesPikachu/musicdl ）
- 移植日期：2026-12-09

## 能力清单

| 能力 | 支持 |
| --- | --- |
| 搜索（仅音乐） | ✅ |
| 播放 | ✅（全曲 mp3） |
| 音质分级 | ❌（站点只提供单一格式，各音质同 URL） |
| 歌词 | ❌ |
| 专辑/歌单/排行榜 | ❌ |
| 链接导入 | ❌ |

## 接口说明

- **搜索**：`GET https://freemusicarchive.org/search/?quicksearch={关键词}&pageSize=20&page={n}`（page 从 1 起），返回 HTML。每条结果在 `.play-item` 元素的 `data-track-info` JSON 属性里，字段：`id`、`title`、`artistName`、`url`（曲目页）、`playbackUrl`（站内播放路由）、`downloadUrl`；专辑名取 `.ptxt-album a` 文本、时长取元素内 `mm:ss` 文本。cheerio 解析。
- **播放**：`playbackUrl`（`https://freemusicarchive.org/track/{handle}/stream/`）为站内路由，302 跳转到 `files.freemusicarchive.org` 的 mp3 直链（静态存储路径、无签名时效），播放器自动跟随跳转即可。
- **回退**：搜索结果缺 playbackUrl 时，GET 曲目页（`url` 字段），从曲目页的 `data-track-info` 里依次取 `fileUrl` / `playbackUrl` / `downloadUrl`。`downloadUrl` 匿名访问会跳登录页，仅作最后回退。

## 音质说明

站点每首曲目只提供单一 mp3 格式，所有音质档位返回同一链接（全曲，128~192kbps 不等）。

## 已知限制

- **全 HTML 抓取，页面改版即失效**：搜索与回退解析均依赖 `.play-item[data-track-info]` 结构。
- **站点不稳定**：Cloudflare 之后源站时常宕机（实测出现过 521/522），失败多为站点自身问题，稍后重试即可。
- 匿名无法使用 `downloadUrl`（跳登录页），不影响播放（走 `playbackUrl`）。
- 新版页面搜索结果与曲目页均不带封面图，无法显示专辑封面。
- 无歌词：站点不提供歌词。

## 参考

- 官网：https://freemusicarchive.org
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
