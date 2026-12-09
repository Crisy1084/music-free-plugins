# 维基共享资源（musicdl 移植）

Wikimedia Commons —— 维基媒体的公共素材库，收录公有领域 / CC 许可的音频文件（古典录音、环境声、乐器采样、民谣档案等），全部可自由下载播放。

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://commons.wikimedia.org |
| 源码出处 | musicdl 的 [wikimediacommons.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/wikimediacommons.py) |
| 移植日期 | 2026-12-09 |
| 鉴权 | 无需登录 |

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ 音乐 | MediaWiki `generator=search`，支持中文关键词 |
| 播放 | ✅ | `imageinfo.url` 即音频直链（ogg/mp3/flac/wav 等） |
| 音质 | ✅ 单档 | 原文件直链，无转码 |
| 歌词 | ❌ | 不适用 |
| 专辑/歌单 | ❌ | 无此概念 |
| 链接导入 | ❌ | 未实现 |

## 接口说明

- 搜索：`GET https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch={kw} filetype:audio&gsrnamespace=6&gsrlimit=20&gsroffset=&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=500&format=json&formatversion=2`
- 播放：`imageinfo[0].url`（upload.wikimedia.org 直链，永久有效，`maxAge: -1`）
- 元数据：`extmetadata` 里的 ObjectName / Artist / LicenseShortName 等用于展示（含 HTML 需清洗）
- 加解密：无

## 已知限制

- **请求限流严格**：高频搜索/播放会触发 429（Wikimedia 对 IP 限流），请勿连续快速操作
- MIDI（.mid/.mod 等）播放器不支持，插件已过滤
- iOS 端 ogg 格式可能无法播放（系统解码器限制）

## 参考

- 官网：https://commons.wikimedia.org
- API 文档：https://www.mediawiki.org/wiki/API:Search
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
