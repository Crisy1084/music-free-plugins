# MOOV（musicdl 移植）

香港 CSL 旗下 MOOV 音乐平台，主打粤语/华语曲库（张学友、陈慧琳等港乐资源齐全）。

## 基本信息

- 官网：https://moov.hk
- 源码出处：musicdl 的 `moov.py`（MOOVMusicClient），项目地址 https://github.com/CharlesPikachu/musicdl
- 移植日期：2026-12-09

## 能力清单

| 能力 | 支持情况 |
| --- | --- |
| 搜索 | ✅ 完全公开，无需登录 |
| 播放 | ❌ checkout 接口匿名被拒（需 MOOV 账号会话） |
| 音质 | ❌ 不可用 |
| 歌词 | ✅ 纯文本歌词（无时间戳，按静态歌词展示） |
| 专辑/歌单/排行榜/链接导入 | ❌ 匿名无对应可用接口 |

## 接口说明

- 搜索：`https://search-hk.moov-music.com/search/api/search/search?value={kw}&type=product&from={偏移}&count=30`
  - `from` 为起始偏移（0 起），返回 `dataObject.primarySearch`（合并 `secondarySearch`）与 `total`
  - 结果项含 `productId`、`productTitle`、`artists`、`albumTitle`、`image`、`qualities`（如 `HD,LL`）
- 歌曲详情：`https://mtg.now.com/moov/api/content/getProductDetail?productId={id}`
  - 返回 `productLength`（秒）、封面、`lyric`（纯文本歌词）
- 歌词：直接取详情接口的 `dataObject.lyric` 字段（独立的 `mtg.now.com/moov/api/lyric/getLyric?pid=` 匿名只返回 resultCode 11 空数据，实测不可用）
- 鉴权：搜索/详情匿名可用；请求需带 `Origin: https://moov.hk` 头

## 播放（不可用）说明

播放需要调 `https://mtg.now.com/moov/api/content/checkout?deviceid={uuid}&pid={id}&quality=HD&streamtype=stdHlsSgl&preview=F...` 换 HLS 播放地址。实测匿名请求无论 `preview=F` 还是 `preview=T` 都被拒（resultCode 5 / 99「系统繁忙」，实为需要登录会话），拿不到 playUrl，故插件不实现 `getMediaSource`，歌曲无法播放。

## 已知限制

- **不能播放**：需 MOOV 账号登录才能 checkout；插件无法内置账号
- 歌词为纯文本（MOOV 独立歌词接口匿名返回空）
- 搜索结果不含时长，进入歌曲详情后才补齐
- musicdl 中通过 `getProfile` 解析歌单的能力因拿不到匿名可用的歌单 ID 样例，未在插件中实现

## 参考

- 官网：https://moov.hk
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
