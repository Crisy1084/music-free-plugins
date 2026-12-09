# 酷我音乐（musicdl 移植）

腾讯音乐系四大平台之一，曲库庞大，未登录可通过移动端网关直取 128k MP3 与 2000k FLAC 全曲（部分 VIP 独占歌曲除外）。

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://www.kuwo.cn |
| 源码出处 | musicdl 的 [kuwo.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/kuwo.py) 与 [kuwoutils.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/utils/kuwoutils.py) |
| 移植日期 | 2026-12-09 |
| 鉴权 | 无需登录（`user=0` 匿名） |

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ 音乐 | `searchMusicBykeyWord`，每页 20，`pn` 0 起翻页，按 `TOTAL` 判断末页 |
| 播放 | ✅ | `mobi.kuwo.cn/mobi.s` DES 加密取流，实测 128k MP3 / 2000k FLAC 均 200 |
| 音质档位 | ✅ 实质 2 档 | low/standard/high=128k MP3；super=2000k FLAC（FLAC 失败自动回退 MP3） |
| 歌词 | ✅ | `newlyric.kuwo.cn` 官方逐字歌词（lrcx），插件内置纯 JS inflate + GBK 解码表 |
| 专辑 | ❌ | musicdl 未实现专辑解析 |
| 歌单 | ❌ | musicdl 有歌单解析（依赖 wapi），插件侧暂未开放 |
| 排行榜 | ❌ | 未实现 |
| 链接导入 | ❌ | 未实现 |

## 接口说明

- 搜索：`GET https://www.kuwo.cn/search/searchMusicBykeyWord?vipver=1&client=kt&ft=music&cluster=0&strategy=2012&encoding=utf8&rformat=json&mobi=1&issubtitle=1&show_copyright_off=1&pn=<0起>&rn=20&all=<关键词>`
  - 返回 `abslist`：`MUSICRID`（去掉 `MUSIC_` 前缀即 id）、`SONGNAME`、`ARTIST`、`ALBUM`、`DURATION`（秒）、`web_albumpic_short`（拼 `https://img4.kuwo.cn/star/albumcover/500/` 前缀为封面）
- 取流：`GET http://mobi.kuwo.cn/mobi.s?f=kuwo&q=<加密查询>`，请求头 `user-agent: okhttp/3.10.0`
  - 查询串原文：`user=0&corp=kuwo&source=kwplayer_ar_5.1.0.0_B_jiakong_vh.apk&p2p=1&type=convert_url2&sig=0&format=<mp3|flac>&rid=<id>`
  - **加密算法**：musicdl 版 DES（小端字节序变体，非标准 DES-ECB，与 CryptoJS 结果不同），key 为 8 字节 `ylzsxkwm`，密文 base64 输出；插件用 big-integer 逐位移植并已与 musicdl Python 实现逐字节比对一致
  - 返回文本中 `url=` 行即播放地址（`kw-er.kuwo.cn` CDN，无需签名头）
- 歌词：`GET http://newlyric.kuwo.cn/newlyric.lrc?<base64(XOR(params,'yeelion'))>`，参数为 `user=12345,web,web,web&requester=localhost&req=1&rid=MUSIC_<id>&lrcx=1`
  - 响应：头部 `tp=content\r\n...\r\n\r\n` 后为 **zlib** 压缩数据；解压得 base64 文本，再 base64 解码并 XOR `yeelion`，得到 **GB18030** 编码的逐字歌词
  - 插件内置纯 JS DEFLATE 解压器（支持 zlib/gzip 包装）与 GBK 双字节解码表（24066 槽，gzip+base64 存储 50KB，首次取歌词时解压）
  - 逐字时间轴标签 `<t,d>字` 按 musicdl `convertrawlrc` 逻辑展平为普通 `[mm:ss.xxx]词` 行

## 音质说明

| 档位 | format 参数 | 实测结果 |
| --- | --- | --- |
| low / standard / high | `mp3` | 128k MP3（`audio/mpeg`，全曲） |
| super | `flac` | 2000k FLAC（`audio/x-flac`，全曲），失败自动回退 MP3 |

注：`format=320kmp3` 等更高 MP3 档位匿名会被降级为 48k AAC，故不使用；无损与高码率 MP3 的官方加密格式（mgg）需登录 cookie，musicdl 依赖第三方中转实现，插件未引入。

## 已知限制

- 最高仅 128k MP3 / 2000k FLAC 两档；少数 VIP 独占/数字专辑歌曲匿名取流可能失败（返回空 url）
- 歌词接口为 GB18030 编码，4 字节扩展区汉字（生僻字）以 `?` 占位；`[kuwo:127]` 等私有头标签按原样保留（播放器会忽略）
- 播放地址为 http 协议（kuwo CDN 原样返回）
- kuwo web 版 `api/www` 系列接口有 csrf/签名防护，未采用

## 参考

- 官网：https://www.kuwo.cn
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
