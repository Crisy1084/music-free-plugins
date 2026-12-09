# 千千音乐（musicdl 移植）

千千音乐（原百度音乐，现属太合音乐 taihe），域名 music.91q.com；以华语原创/小众曲目为主，热门版权较少，未登录可播放非 VIP 曲目全曲。

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://music.91q.com |
| 源码出处 | musicdl 的 [qianqian.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/qianqian.py) |
| 移植日期 | 2026-12-09 |
| 鉴权 | 无需登录（接口带 MD5 签名即可） |

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ 音乐 | `v1/search`，每页 20，按 `haveMore` 判断末页 |
| 播放 | ✅ | `v1/song/tracklink`，非 VIP 曲目实测 200 |
| 音质档位 | ✅ 3 档 | low=128k / standard=320k / high·super=FLAC（`rate=3000`，实际码率按曲目资源） |
| 歌词 | ✅ | 搜索结果自带 `lyric` 直链，UTF-8 文本/LRC |
| 专辑 | ❌ | musicdl 未实现专辑解析 |
| 歌单 | ❌ | musicdl 有歌单解析（`v1/tracklist/info`），插件侧暂未开放 |
| 排行榜 | ❌ | 未实现 |
| 链接导入 | ❌ | 未实现 |

## 接口说明

所有接口共用一套签名：参数按 key 排序拼 `k=v&k=v`，追加私钥后取 **MD5** 即 `sign`，同时附 `timestamp`（秒）：

- 私钥（musicdl 内置）：`0b50b02fd0d73a9c4c8c3a781c30845f`
- `appid` 固定 `16073360`
- 请求头带 `Referer: https://music.91q.com/player`、`from: web`

- 搜索：`GET https://music.91q.com/v1/search?word=<关键词>&type=1&pageNo=<页>&pageSize=20&appid=&timestamp=&sign=`
  - 返回 `data.typeTrack[]`：`TSID`（即 id）、`title`、`artist[].name`、`albumTitle`、`pic`、`duration`（秒）、`lyric`（歌词直链）、`isVip`
- 取流：`GET https://music.91q.com/v1/song/tracklink?TSID=<id>&appid=&rate=<3000|320|128|64>&timestamp=&sign=`
  - `data.path` 即播放地址（`audio04.dmhmusic.com` CDN，无需签名头）；VIP 曲目匿名时 `path` 为空，响应仅含试听占位（`trail_audio_info` 亦为空）
- 歌词：直接 GET 搜索结果中的 `lyric` URL（`static-qianqian.taihe.com/*.txt`），内容为 UTF-8 纯文本或 LRC

## 音质说明

| 档位 | rate | 说明 |
| --- | --- | --- |
| low | 128 | 128k MP3 |
| standard | 320 | 320k MP3（`audio/mpeg`） |
| high / super | 3000 | FLAC 无损（实际码率以曲目资源为准，如 1675k），高音质不存在时自动降档尝试 |

取流时按 musicdl 的顺序 `3000 → 320 → 128 → 64` 逐档回退，全部失败返回 null。

## 已知限制

- **VIP 墙**：`isVip=1` 的曲目匿名取不到任何播放地址（各 rate 的 `path` 均为空），只能换非 VIP 版本
- 曲库偏小众：搜热门歌手常只返回其他歌手的翻唱/翻唱版（如搜「周杰伦」仅 7 条，且全为 VIP）
- 纯音乐类曲目歌词返回占位文本「纯音乐，请欣赏」
- 服务端强制 gzip（HTTP 层），客户端按需自动解压，不影响使用

## 参考

- 官网：https://music.91q.com
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
