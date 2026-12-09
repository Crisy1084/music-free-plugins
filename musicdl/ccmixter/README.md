# ccMixter（musicdl 移植）

老牌 CC 混音社区（2004 年至今），音乐人上传 a cappella/采样供他人 remix，成品全部 CC 许可免费下载。

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://ccmixter.org |
| 源码出处 | musicdl 的 [ccmixter.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/ccmixter.py) |
| 移植日期 | 2026-12-09 |
| 鉴权 | 无需登录（直链请求需带 UA + referer，否则 403） |

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ 音乐 | XSPF XML 格式，`offset` 翻页，每页 20 |
| 播放 | ✅ | `<location>` 即 mp3/flac 直链 |
| 音质 | ✅ 单档 | 上传者提供的原始格式 |
| 歌词 | ❌ | 不适用 |
| 时长补全 | ✅ | 播放后 `getMusicInfo` 经 info 接口补齐 |

## 接口说明

- 搜索：`GET https://ccmixter.org/api/query?f=xspf&t=search_uploads&search_type=any&search={kw}&limit=20&offset=`（cheerio xmlMode 解析）
- 时长：`GET /api/query?f=json&dataview=info&ids={upload_id}` → `files[].file_format_info.ps`（"mm:ss"）
  - ⚠️ **XSPF 的 `<duration>` 字段实际是文件字节数**（非标准毫秒），不可用作时长
  - ⚠️ info 接口 `ids` 传多个值只返回一个，故单曲请求
- 播放：location 直链 + `headers: { user-agent, referer: ccmixter.org }`，`maxAge: -1`（永久）
- 加解密：无

## 已知限制

- 直链 HEAD 请求 403（只接受 GET + UA/referer）
- 曲目以 remix/采样创作为主，非传统歌曲曲库

## 参考

- 官网：https://ccmixter.org
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
