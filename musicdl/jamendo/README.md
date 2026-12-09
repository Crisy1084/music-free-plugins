# Jamendo（musicdl 移植）

卢森堡的独立音乐平台，全部曲目采用 CC（Creative Commons）授权，音乐人自愿开放下载与商用，含 FLAC 无损。

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://www.jamendo.com |
| 源码出处 | musicdl 的 [jamendo.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/jamendo.py) |
| 移植日期 | 2026-12-09 |
| 鉴权 | 无需登录（www 站接口需 `x-jam-call` 签名头） |

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ 音乐 | `offset` 翻页，每页 20 |
| 播放 | ✅ | mp31/mp32/mp33/flac 四档，直链可构 |
| 音质 | ✅ 4 档 | low=mp31 / standard=mp32 / high=mp33 / super=flac（部分歌 mp33 缺档，插件探测回退） |
| 歌词 | ✅ | `/api/tracks` 自带 lyrics 字段 |
| 专辑 | ✅ | `/api/albums?id[]=` |
| 排行榜 | ❌ | 未实现 |

## 接口说明

- 搜索：`GET https://www.jamendo.com/api/search?query=&type=track&limit=&offset=&identities=www`
- **签名头**：`x-jam-call: $sha1(path + rand)*rand~`（path 如 `/api/search`，rand 为随机数），另需 `x-jam-version: 4rkl5f`、`x-requested-with: XMLHttpRequest`
- 播放直构：`https://prod-1.storage.jamendo.com/?trackid={id}&format=mp31|mp32|mp33|flac`（实测 `from` 签名不绑定 format，可免请求直构）
- 歌词：`GET /api/tracks?id[]={id}`（x-jam-call path 为 `/api/tracks`）
- 专辑：`GET /api/albums?id[]={id}`
- 加解密：SHA1（crypto-js 实现）

## 已知限制

- 部分歌曲 mp33（320k）档实际 404，插件逐档探测回退
- 内容以欧美独立音乐人为主，无华语主流曲库

## 参考

- 官网：https://www.jamendo.com
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
