# OpenGameArt（musicdl 移植）

OpenGameArt.org 是游戏开发者的 CC 授权素材库，音乐类作品多为游戏 BGM/环境音（ogg/mp3/wav/flac 等），可自由商用（具体授权见各作品页）。本插件搜索其中的音乐类作品并直接播放音频文件直链。

## 基本信息

- 官网：https://opengameart.org
- 源码出处：musicdl 的 `opengameart.py`（https://github.com/CharlesPikachu/musicdl ）
- 移植日期：2026-12-09

## 能力清单

| 能力 | 支持 |
| --- | --- |
| 搜索（仅音乐） | ✅ |
| 播放 | ✅（文件直链） |
| 音质分级 | ❌（每作品一个直链，各音质同 URL） |
| 歌词 | ❌ |
| 歌曲信息补全 | ✅（播放时补作者、封面） |
| 专辑/歌单/排行榜 | ❌ |
| 链接导入单曲 | ✅（作品页链接） |

## 接口说明

- **搜索**：`GET https://opengameart.org/art-search-advanced?keys={关键词}&field_art_type_tid[0]=12&items_per_page=24&page={n}`，返回 HTML。`field_art_type_tid[0]=12` 表示仅音乐类作品；**站点分页从 0 开始**，插件内部做了换算（插件 page 从 1 起）。解析方式：截取 `Search Art` 标题到 `Pages` 标题之间的 `<a href="/content/...">` 链接（musicdl 同款范围界定，避免把论坛、导航链接算进结果）。
- **作品页（第二跳）**：播放/补全信息时 GET 作品页（`https://opengameart.org/content/xxx`）：
  - 音频直链：收集页面所有 `/sites/default/files/` 链接（排除 `/styles/` 裁剪图），按扩展名挑最优（.ogg/.oga > .opus > .mp3 > .wav > .flac > .m4a；Drupal 自动生成的 `.ogg.mp3` 转码预览降权；跳过 .mid/.mod 等无法播放的格式）；
  - 作者：`.field-name-author-submitter` 内的用户名；
  - 封面：`og:image`（音频预览图）。
- 音频直链无防盗链，可直接播放。

## 音质说明

每个作品通常提供一种或多种格式（如同曲目的 ogg/mp3/wav），插件只返回一个最优直链，所有音质档位返回同一 URL。 wav/flac 等无损只有在没有 ogg/mp3 时才会被选中。

## 已知限制

- **双跳 HTML 抓取**：搜索结果只有作品页链接，播放需再请求一次作品页 HTML 抽取文件直链——页面改版即失效。
- **无时长**：站点不提供音频时长，搜索结果显示为 0（播放时由播放器自行识别）。
- **无歌词**：纯游戏素材，无歌词可取。
- 部分作品只上传了 .zip/.mid 等插件无法播放的格式，这类作品会被搜索结果保留（标题可见）但取源会报错；`isEnd` 依据站点分页器判断。
- 搜索结果按相关度排序，一页 24 条。

## 参考

- 官网：https://opengameart.org
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
