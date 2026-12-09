# JioSaavn（musicdl 移植）

印度最大流媒体平台之一（Jio 旗下），以印地语/南亚语种歌曲为主，也含大量国际曲目，匿名即可取全曲。

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://www.jiosaavn.com |
| 源码出处 | musicdl 的 [jiosaavn.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/jiosaavn.py) |
| 移植日期 | 2026-12-09 |
| 鉴权 | 无需登录 |

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ 音乐 | `p` 翻页，每页 20 |
| 播放 | ✅ | AAC（m4a 容器），48/96/160/320 kbps 四档全实测 200 |
| 音质 | ✅ 4 档 | low=48k / standard=96k / high=160k / super=320k（320 需歌曲支持） |
| 歌词 | ✅ | 无时间戳纯文本（`<br>` 转 \n） |
| 专辑 | ✅ | `content.getAlbumDetails`，搜索结果自带 album_id |
| 排行榜 | ❌ | 未实现（需另找接口） |
| 链接导入 | ✅ 歌单 | `jiosaavn.com/playlist/...` |

## 接口说明

- 搜索：`GET https://www.jiosaavn.com/api.php?__call=search.getResults&q=&p=&n=20&_format=json&api_version=4&ctx=web6dot0`
- 取流：搜索结果自带 `more_info.encrypted_media_url`，**DES-ECB** 解密：
  - key：`38346591`（8 字节）
  - 输入：base64；输出即音频 URL（形如 `https://aac.saavncdn.com/.../xxx_96.mp4`）
  - 音质切换：替换文件名后缀 `_(12|48|96|160|320).mp4`，各档均实测可用
- 歌词：`__call=lyrics.getLyrics&lyrics_id=`
- 专辑：`__call=content.getAlbumDetails&albumid=`
- 歌单导入：`__call=webapi.get&type=playlist&token={token}`

## 已知限制

- 无损（FLAC）不可得，最高 320kbps AAC
- 歌词无时间戳，无法逐行同步

## 参考

- 官网：https://www.jiosaavn.com
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
