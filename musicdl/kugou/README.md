# 酷狗（musicdl 移植）

酷狗音乐聚合曲库（www.kugou.com）的 MusicFree 插件，内容类型为**正版在线音乐歌曲**（搜索 / 播放 / 歌词 / 歌单导入）。

## 基本信息

- 官网：<https://www.kugou.com>
- 源码出处：musicdl 开源项目的 `musicdl/modules/sources/kugou.py`（含 `kugouutils.py`），仓库地址 <https://github.com/CharlesPikachu/musicdl>
- 移植日期：2026-12-09
- 插件文件：`musicdl/kugou/index.js`（CommonJS，仅依赖 axios + crypto-js）

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ | 官方搜索接口，仅歌曲类型；每页 30 条，支持翻页 |
| 播放 | ✅ | 免费歌曲可直接播放；VIP 歌曲无登录态无法取流（见已知限制） |
| 音质 | ✅ | 低（128k）/ 标准（320k）/ 高·超（无损 FLAC），免费歌曲三档均实测可播 |
| 歌词 | ✅ | 官方 krcs 歌词接口，LRC 带时间戳 |
| 专辑 | ❌ | 官方专辑曲目接口 `api/v3/album/songlist` 实测返回 Access Deny，不实现 |
| 歌单 | ✅ | 歌单浏览（getPlaylistInfo）+ 歌单链接导入 |
| 排行榜 | ❌ | 官方榜单列表/详情接口可用，但榜单歌曲列表接口缺失（仅有榜单元信息），无法展示歌曲，不实现 |
| 链接导入 | ✅ | 支持歌曲 hash 链接（`https://www.kugou.com/song/#hash={hash}` 或 32 位 hash 文本）与歌单链接导入 |

## 接口说明

| 用途 | 端点 | 关键参数 | 鉴权/加解密 |
| --- | --- | --- | --- |
| 搜索 | `GET https://songsearch.kugou.com/song_search_v2` | `keyword`、`page`、`pagesize=30`、`format=json`；需 UA + `Referer: https://www.kugou.com/` | 无需登录（备用：`http://mobilecdn.kugou.com/api/v3/search/song`，https 下证书不匹配只能走 http，未采用） |
| 歌曲详情 | `GET https://m.kugou.com/app/i/getSongInfo.php` | `cmd=playInfo`、`hash`（大写）；时长取 `extra['128timelength']/1000`（`timeLength` 字段实测常为 0） | 无 |
| 专辑信息 | `GET http://mobilecdnbj.kugou.com/api/v3/album/info` | `albumid`、`version=9108`、`plat=0`（仅 getMusicInfo 补充专辑名/封面时使用） | 无 |
| 歌词检索 | `GET https://krcs.kugou.com/search` | `keyword`、`duration`、`hash`、`ver=1`、`man=yes`、`client=mobi` → `candidates[0].id/accesskey` | 无 |
| 歌词下载 | `GET https://lyrics.kugou.com/download` | `ver=1&client=pc&id={id}&accesskey={key}&fmt=lrc&charset=utf8`；`content` 为 Base64，crypto-js 解码 | 无 |
| 取流（官方） | `GET https://trackercdn.kugou.com/i/v2/` | `cdnBackup=1&behavior=download&pid=1&cmd=21&appid=1001&hash={hash}&key=MD5(hash+"kgcloudv2")`；`status==1` 时 `mp3Url` 数组为可用地址 | key 为 MD5(hash + `kgcloudv2`)，无需登录 |
| 取流（回退） | `GET https://musicapi.haitangw.net/kgqq/kg.php`（备胎 `https://music.haitangw.cc/kgqq/kg.php`） | `type=json&id={hash}&level=exhigh|lossless` | 无（实测当前返回 `{"code":201,"msg":"error"}`，仅保留作最后回退） |
| 歌单曲目 | `GET http://gatewayretry.kugou.com/v2/get_other_list_file` | `specialid={id}&pagesize=300&page=1&module=CloudMusic&appid=1005` 等；Header 需 `x-router: pubsongscdn.kugou.com`、固定 `mid` | 签名 `signature = MD5("OIlwieks28dk2k092lksi2UIkp" + 查询参数按 key 排序拼接 + "OIlwieks28dk2k092lksi2UIkp")`（key 含 secret，来源 musicdl 源码） |
| 歌单名称 | `GET https://www.kugou.com/yy/special/single/{id}.html` | 页面内 `var specialInfo = {...}` 正则提取 `name` | 无 |

## 音质说明

MusicFree 音质 → 酷狗 hash 映射（搜索结果已附带三档 hash）：

| MusicFree 音质 | 使用 hash | 实测结果 |
| --- | --- | --- |
| low | `FileHash`（128k MP3） | 免费歌曲 HTTP 206 `audio/mpeg` ✅ |
| standard | `HQFileHash`（320k MP3） | 免费歌曲 HTTP 206 ✅ |
| high / super | `SQFileHash`（无损 FLAC） | 免费歌曲 HTTP 206 ✅ |

歌曲对应的 hash 缺失时该音质返回 `null`（应用自动改试其他音质）。VIP 歌曲在所有音质下均无法取流（`status=2`，详见已知限制）。

## 已知限制

1. **VIP 墙（核心限制）**：无登录态时官方通道只能取到免费歌曲。酷狗 VIP / 付费歌曲实测所有通道均拿不到 URL（官方 trackercdn 返回 `status:2`），播放会失败并提示。插件不支持酷狗账号登录。
2. **第三方公益解析通道实测情况**（musicdl 源码 `_parsewiththirdpartapis` 中的全部通道，2026-12-09 逐一 curl 实测）：

   | 通道 | 实测结果 |
   | --- | --- |
   | api.baka.plus（meting） | HTTP 503，失效 |
   | qqovo.top（需 HMAC 签名 bootstrap） | bootstrap 返回空 apiSignKey，取流 401 `ACCOUNT_AUTH_REQUIRED`，需账号登录 |
   | music.lzmhhh.com | HTTP 401 `NEED_PASS`，已加访问密码 |
   | music.90svip.cn | 域名无法解析（DNS 失败） |
   | music.tom.moe | HTTP 405，接口已下架 |
   | www.jbsou.cn | POST 返回 403「请刷新页面后重试」，需浏览器 JS 验证，插件不可用 |
   | apii.xianyuw.cn | HTTP 403「账号已被封禁」（musicdl 内置 key 已失效） |
   | api.317ak.com | 301 → 403 Forbidden（musicdl 内置 ckey 已失效） |
   | api.chksz.com | HTTP 401，需登录获取 apikey |
   | cocodownloader.markqq.com | HTTP 200 但为网页，在线演示已关闭 |
   | musicapi.haitangw.net / music.haitangw.cc | 域名存活、HTTP 200，但对免费/VIP 歌曲均返回 `{"code":201,"msg":"error"}`；已保留在取流链最后作回退，其余失效通道未纳入请求链（避免安卓端 2 秒超时 × 多通道叠加拖慢取流） |
3. **官方 gateway 通道**：musicdl 主取流通道 `gateway.kugou.com/v5/url`（Android 签名）实测返回 `errcode 20006 "err clientver or mid or dfid or clienttime"`（设备注册校验），移植未纳入。
4. **搜索接口**：`songsearch.kugou.com` 偶发限流；备用 v3 搜索接口 https 证书不匹配（SNI 问题），仅 http 可用，故主链路采用 v2 接口。
5. 歌单曲目仅带基础 hash（128k 档），歌单内 VIP 歌曲同样无法播放；榜单歌曲列表官方接口缺失（`api/v3` 系列仅 `rank/list`、`rank/info` 存活且 `rank/info` 不含歌曲），排行榜能力无法实现。

## 参考

- 酷狗音乐官网：<https://www.kugou.com>
- musicdl 项目：<https://github.com/CharlesPikachu/musicdl>
- MusicFree 插件协议：见仓库 `.agents/skills/musicfree-plugin-dev/references/plugin-protocol.md`
