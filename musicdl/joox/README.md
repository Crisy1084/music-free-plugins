# JOOX（musicdl 移植）

JOOX 是腾讯旗下的流媒体音乐平台（主打东南亚与香港市场），本插件提供其曲库的歌曲搜索、播放与歌词。

## 基本信息

- 官网：https://www.joox.com/intl
- 源码出处：musicdl 的 `joox.py`（https://github.com/CharlesPikachu/musicdl ）
- 移植日期：2026-12-09

## 能力清单

| 能力 | 支持 |
| --- | --- |
| 搜索（仅音乐） | ✅ |
| 播放 | ✅ |
| 音质分级 | ✅（低/标准/高/超高 4 档） |
| 歌词 | ✅ |
| 专辑页 | ❌ |
| 歌单 | ❌ |
| 排行榜 | ❌ |
| 链接导入 | ❌ |

## 接口说明

- 搜索：`GET https://cache.api.joox.com/openjoox/v2/search_type?country=hk&lang=zh_TW&key={关键词}&type=0`，无需登录，返回 `tracks` 数组（每项可能是嵌套数组，取首个）。**接口无翻页参数**，固定返回 30 条，请求头需带 `Origin: https://www.joox.com`、`Referer`、`x-forwarded-for`。
- 歌曲详情：`GET https://cache.api.joox.com/openjoox2/v1/track/{id}`，查询串 `country=hk&lang=zh_TW&lyric=1&fs=1&im=0&uid=142420656&usk=2a5d97d05dc8fe238150184eaf3519ad`（musicdl 硬编码的共享账号），另附 `secret` 签名：
  - 将含 `id` 在内的查询串按固定顺序拼成 `k1=v1&k2=v2...`（值经 `encodeURIComponent` 编码）；
  - `secret = MD5("Jo0x@t3Nc3nT" + 拼接串)`；
  - 请求时去掉查询串里的 `id`（id 放在路径里，`/` 替换为 `_`）。
- 返回的 `play_url_list` 按清晰度从高到低排列（M800 为 MP3 320kbps，C600/C400/C200 为 M4A），URL 中的 `&amp;` 需还原为 `&`；`lrc_content` 为 Base64 编码的 LRC 歌词。
- 歌词接口（musicdl 备用）：`GET https://api.joox.com/web-fcgi-bin/web_lyric?musicid={id}&country=hk&lang=zh_TW`，返回 JSONP，`lyric` 字段同样是 Base64。本插件直接复用歌曲详情接口的 `lrc_content`，少一次请求。

## 音质说明

| 档位 | 实际音源 |
| --- | --- |
| 超高（super） | M800 MP3（320kbps） |
| 高（high） | C600 M4A |
| 标准（standard） | C400 M4A |
| 低（low） | C200 M4A |

某档位缺失时向相邻档位回退；全曲链接取不到时尝试 `refrain_url` 试听片段。

## 已知限制

- **依赖 musicdl 硬编码的共享账号（uid/usk）**，官方收紧接口或账号失效后取源会失败。
- **搜索无翻页**：接口不支持分页参数（实测 `page=2` 返回与第一页完全相同），每次搜索固定 30 条。
- 播放链接带签名与有效期，插件设置了较短缓存时间，过期后重新取源即可。
- VIP 曲目接口返回 `is_playable:false`，但实测仍返回可播放的全曲链接；若后续官方限制 VIP 试播，只能回落到试听片段。

## 参考

- 官网：https://www.joox.com/intl
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
