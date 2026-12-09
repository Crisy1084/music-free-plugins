# 咪咕音乐（musicdl 移植）

中国移动旗下音乐平台，曲库以华语为主（周杰伦等华语版权较全），含大量有声内容；未登录即可搜索与播放（VIP 歌曲降级为 60 秒试听）。

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://music.migu.cn |
| 源码出处 | musicdl 的 [migu.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/migu.py) |
| 移植日期 | 2026-12-09 |
| 鉴权 | 无需登录（带 `ua: Android_migu` 等 H5 网关头即可） |

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ 音乐 | `search_all.do`，每页 20，按 `totalCount` 判断末页 |
| 播放 | ✅ | `listen-url/h5/v2.4`，响应体加密需解密（实测 200） |
| 音质档位 | ⚠️ 形式 4 档 | low/standard=128k（升码 320k）/ high=320k / super=SQ（未登录均降级为 PQ，见音质说明） |
| 歌词 | ✅ | 搜索结果自带 `lyricUrl` 直链，LRC 带时间戳 |
| 专辑 | ❌ | musicdl 未实现专辑解析 |
| 歌单 | ❌ | musicdl 有歌单解析，插件侧暂未开放 |
| 排行榜 | ❌ | 未实现 |
| 链接导入 | ❌ | 未实现 |

## 接口说明

- 搜索：`GET https://c.musicapp.migu.cn/v1.0/content/search_all.do?text=&pageNo=&pageSize=20&isCopyright=1&sort=1&searchSwitch={"song":1,...}`
  - 请求头必须带 H5 网关参数：`ua: Android_migu`、`version: 6.8.8`、`channel/subchannel: 014021I`、`Origin/Referer: https://h5.nf.migu.cn`
- 取流：`GET https://c.musicapp.migu.cn/strategy/listen-url/h5/v2.4?contentId=&copyrightId=&resourceType=2&netType=01&toneFlag=<PQ|HQ|SQ>&scene=&lowerQualityContentId=`
  - 请求头额外带 `birth: h5page`、`signature: 1`
  - **响应解密**：响应头 `signature=1` 或正文以魔数 `AB CD 01` 开头时，第 4 字节为种子 seed，其后每字节 `(byte + seed - key[i % 32]) & 0xFF`，key 为 32 字节字符串 `Jk8qzuePiJ1qE3mDYhLQ3T73DtDoAhLP`，结果为 JSON，取 `data.url`
  - **升码**：URL 路径中 `MP3_128_16_Stero` 替换为 `MP3_320_16_Stero` 后 CDN 照常下发（musicdl 同款技巧，实测有效）
  - 兜底直链（musicdl 内置）：`https://app.pd.nf.migu.cn/MIGUM3.0/v1.0/content/sub/listenSong.do?channel=mx&copyrightId=&contentId=&toneFlag=&resourceType=2&userId=15548614588710179085069&netType=00`
- 歌词：优先用搜索结果自带 `lyricUrl`；缺失时 `GET https://app.c.nf.migu.cn/MIGUM3.0/strategy/pc/listen/v1.0?...&toneFlag=PQ` 取 `data.lrcUrl`，再以 `Referer: https://y.migu.cn/` 拉取 LRC 文本

## 音质说明

| 档位 | toneFlag | 实际下发（未登录） |
| --- | --- | --- |
| low / standard | PQ | 128k MP3（升码后 320k MP3，`audio/mpeg`） |
| high | HQ | 服务端仍降级为 PQ（128k→320k） |
| super | SQ | 服务端仍降级为 PQ，未登录拿不到 FLAC |

响应中的 `audioFormatType` 实测恒为 `PQ`（未登录），即匿名只能拿到 MP3；无损需登录 VIP 账号（插件未接入账号体系）。

## 已知限制

- **VIP 墙 + 试听墙**：VIP 歌曲返回 60 秒试听地址（响应含 `auditionsLength: 60`、`freeListenType: 2`）；非 VIP 歌曲为全曲
- 未登录拿不到真无损（SQ/ZQ 均被网关降级为 PQ）
- 搜索结果不带时长，插件通过 `getMusicInfo` 在详情页补全（来自 listen-url 的 `data.song.duration`）
- 封面为 webp 格式，个别老设备可能不显示

## 参考

- 官网：https://music.migu.cn
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
