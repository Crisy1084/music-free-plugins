# B站音频（musicdl 移植）

从 bilibili（B站）视频视频中提取音频流收听，内容为**用户投稿视频的音轨**：音乐合集、纯享版、翻唱、ACG 音乐、播客等。本插件提供搜索、播放与视频链接导入。

## 基本信息

- 官网：<https://www.bilibili.com/>
- 源码出处：musicdl 的 `bilibili.py`（BilibiliMusicClient），仓库 <https://github.com/CharlesPikachu/musicdl>
- 移植日期：2026-12-09

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ | 官方视频搜索接口（search_type=video），仅歌曲形态 |
| 播放 | ✅ | dash 音频流（playurl fnval=16），需带 Referer |
| 音质 | ✅ | 四档映射 dash 音轨（64k/132k/192k，Hi-Res/杜比如有则优先生效） |
| 歌词 | ❌ | B站无歌词数据 |
| 专辑 | ❌ | 无专辑概念 |
| 歌单 | ✅ | 多 P 视频可整包导入（`importPlaylist`，一个分 P = 一首歌） |
| 排行榜 | ❌ | 无音乐榜接口 |
| 链接导入 | ✅ | BV 号 / av 号 / 视频链接 |

## 接口说明

以下均已实测可用（2026-12-09）。公共请求头：`User-Agent: Chrome`、`Referer: https://www.bilibili.com/`、`Cookie: buvid3=<musicdl 内置游客 cookie>`；无加密、无登录鉴权。

| 用途 | 端点 | 关键参数 |
| --- | --- | --- |
| 搜索 | `GET https://api.bilibili.com/x/web-interface/search/type` | `search_type=video`、`keyword`、`page`、`page_size=20`、`highlight=1`；返回 `data.result[]`（bvid/title/author/pic/duration）、`data.numPages` |
| 视频详情 | `GET https://api.bilibili.com/x/web-interface/view` | `bvid`；返回 `pages[]`（cid/part/duration）、`owner.name`、`pic` |
| 取流 | `GET https://api.bilibili.com/x/player/playurl` | `fnval=16`、`bvid`、`cid`；返回 `data.dash.audio[]`（id/bandwidth/baseUrl），`dash.flac.audio`（Hi-Res）、`dash.dolby.audio`（杜比） |
| av→bv | `GET https://api.bilibili.com/x/web-interface/archive/stat` | `aid`；返回 `bvid`（导入纯数字 aid 时用） |

注意事项：

- 搜索接口**必须带 buvid3 cookie**，否则风控返回 -412；未做 wbi 签名（实测当前不需要）
- 播放 m4s 流**必须携带 `Referer: https://www.bilibili.com/`**（部分 CDN 不带也能播，但 upos 主域会 403），插件已通过返回值 `headers` 下发
- 音轨按 `bandwidth` 降序排序后按音质档位取值；`super` 优先取 `dash.flac` / `dash.dolby`（存在时）
- 标题中的 `<em>` 高亮标签已剥离

## 音质说明

| MusicFree 音质 | dash 音轨 id | 实测 |
| --- | --- | --- |
| low | 30216 | ~64kbps m4a |
| standard | 30232 | ~132kbps m4a |
| high | 30280 | ~192kbps m4a |
| super | flac/dolby/30280 | 有 Hi-Res/杜比音轨的视频优先返回，否则与 high 相同（192kbps） |

- B站音频是视频转码产物，`content-type: application/octet-stream`，扩展名按 m4a 处理（与 musicdl 一致）
- 直链带时效签名，`maxAge` 设为 600 秒
- Hi-Res/杜比音轨通常需要大会员 cookie 才会下发；游客身份下 super 档即 192kbps

## 已知限制

- **多 P 视频**：搜索结果一个视频只对应一条歌曲记录，播放的是 P1；完整收听多 P 内容请用「视频链接导入歌单」，会把每个分 P 展开成独立歌曲（与 musicdl 行为一致）
- 搜索结果显示的时长是整个视频的总时长（多 P 视频会偏长），播放后 `getMusicInfo` 会修正为当前分 P 的实际时长
- 视频若被风控/删除/仅限登录观看，取流会失败；未登录状态无法访问充电专属等会员视频
- 音乐区（audio.bilibili.com 独立音频）不在本插件范围内，与 musicdl 保持一致只解析视频音轨

## 参考

- 官网：<https://www.bilibili.com/>
- musicdl 仓库：<https://github.com/CharlesPikachu/musicdl>（`musicdl/modules/sources/bilibili.py`）
