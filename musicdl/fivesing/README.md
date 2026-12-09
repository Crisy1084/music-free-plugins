# 5sing（musicdl 移植）

5sing 中国原创音乐基地（酷狗旗下），UGC 音乐社区，内容为**原创歌曲（yc）、翻唱（fc）、伴奏（bz）**，曲风以古风、流行原创为主。本插件提供搜索、播放、歌词与单曲链接导入。

## 基本信息

- 官网：<https://5sing.kugou.com/>
- 源码出处：musicdl 的 `fivesing.py`（FiveSingMusicClient），仓库 <https://github.com/CharlesPikachu/musicdl>
- 移植日期：2026-12-09

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ | 社区搜索接口，仅歌曲 |
| 播放 | ✅ | 官方 mobileapi 直链（酷狗 CDN） |
| 音质 | ✅ | lq/hq/sq 三档 |
| 歌词 | ✅ | `newget` 接口 `dynamicWords` 字段（LRC） |
| 专辑 | ❌ | 接口仅有专辑名字符串，无专辑聚合页 |
| 歌单 | ❌ | 站点歌单页依赖 HTML 结构（musicdl 用 BeautifulSoup 抓取），移动接口无歌单 API |
| 排行榜 | ❌ | 无公开接口 |
| 链接导入 | ✅ | `5sing.kugou.com/yc|fc|bz/{id}.html` 或纯数字 id |

## 接口说明

以下均已实测可用（2026-12-09）。公共请求头：`User-Agent: Chrome`、`Referer: https://5sing.kugou.com/`；无鉴权、无加密。

| 用途 | 端点 | 关键参数 |
| --- | --- | --- |
| 搜索 | `GET http://search.5sing.kugou.com/home/json` | `keyword`、`sort=1`、`page`、`filter=0`、`type=0`；返回 `list[]`（songId/songName/singer/typeEname/ext/songSize）与 `pageInfo.totalPages` |
| 取流 | `GET http://mobileapi.5sing.kugou.com/song/getSongUrl` | `songid`、`songtype`（yc/fc/bz）；返回 `data.squrl/hqurl/lqurl` 及 `*_backup` |
| 详情+歌词 | `GET http://mobileapi.5sing.kugou.com/song/newget` | `songid`、`songtype`、`songfields=`、`userfields=`；返回 `data.dynamicWords`（LRC）、`data.albumName`、`data.user.I`（封面）、`data.user.NN`（歌手昵称） |

注意事项：

- 三个端点**仅支持 http**（`search.5sing.kugou.com` 的 https 不可达），MusicFree 安卓端已开启 cleartext traffic，可正常请求
- 搜索结果的 `songName` 带 `<em class="keyword">` 高亮标签，插件已剥离并做 HTML 反转义
- 歌曲时长不在搜索结果里，进入播放时由 `getMusicInfo` 从 LRC 最后一个时间戳推算（与 musicdl 的 `extractdurationsecondsfromlrc` 等价）
- 取流直链为 https（`wsaudiobssdlbig.kugou.com`），带时效签名，无需 Referer

## 音质说明

| MusicFree 音质 | 5sing 字段 | 说明 |
| --- | --- | --- |
| low | lqurl | 低音质 |
| standard | hqurl | 高音质 |
| high / super | squrl | 无损品质（站点上传源多为 mp3，sq 实际即原上传码率） |

请求的音质字段不存在时，插件回退到可用档位中最高的一个；全部缺失时按协议 throw。

## 已知限制

- 接口均为 http，少数网络环境（强制 https 的代理）可能不可用
- 歌单导入未实现：5sing 歌单页是静态 HTML（musicdl 用 BeautifulSoup 解析 `ul.dj_songitems`），插件运行环境里解析该页面依赖的页面结构年代久远、易碎，故仅支持单曲导入
- 站点内容为 UGC 原创/翻唱，**不含主流版权歌曲**，搜索"周杰伦"命中的是翻唱、致敬作品
- 5sing 服务年代较早，接口可用性依赖酷狗维护（2026-12-09 实测正常）

## 参考

- 官网：<https://5sing.kugou.com/>
- musicdl 仓库：<https://github.com/CharlesPikachu/musicdl>（`musicdl/modules/sources/fivesing.py`）
