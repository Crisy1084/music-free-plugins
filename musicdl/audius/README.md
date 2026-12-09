# Audius（musicdl 移植）

去中心化音乐流媒体平台（区块链架构），主打电子音乐与独立音乐人，全部内容免费可播，官方提供公开 API。

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://audius.co |
| 源码出处 | musicdl 的 [audius.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/audius.py) |
| 移植日期 | 2026-12-09 |
| 鉴权 | 无需登录（`app_name` 参数仅作统计标识） |

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ 音乐/歌手/歌单 | `offset` 翻页，每页 20 |
| 播放 | ✅ | 单档音质（mp3 320 上下），302 到内容节点 |
| 音质 | ✅ 单档 | 所有 quality 返回同一 stream 地址 |
| 歌词 | ❌ | 平台不提供 |
| 专辑/歌单 | ✅ | Audius 的专辑即 `is_album=true` 的 playlist |
| 排行榜 | ✅ | trending 周/月/总榜 |
| 链接导入 | ✅ | 单曲与歌单链接（`/v1/resolve`） |

## 接口说明

- 搜索：`GET https://api.audius.co/v1/tracks/search?query=&limit=&offset=&app_name=`
- 取流：`GET https://api.audius.co/v1/tracks/{id}/stream?app_name=` → 302 到 creator node 直链（播放器自动跟随）
- 歌手搜索/作品：`/v1/users/search`、`/v1/users/{id}/tracks?sort=plays`、`/v1/users/{id}/albums`
- 歌单：`/v1/playlists/search`、`/v1/playlists/{id}/tracks`
- 趋势榜：`/v1/tracks/trending?time=week|month|all_time`
- 链接解析：`/v1/resolve?url=`（302 到资源端点，单资源返回 `{data:{...}}`）
- 加解密：无

## 已知限制

- 无损音源依赖创作者是否上传原始文件，`stream` 统一为平台转码档
- 付费墙曲目（`is_stream_gated`）已在搜索结果中过滤

## 参考

- 官网：https://audius.co
- API 文档：https://docs.audius.org/api/
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
