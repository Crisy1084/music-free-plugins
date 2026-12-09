# QQ 音乐（musicdl 移植）

QQ音乐（y.qq.com）曲库的 MusicFree 插件，内容类型为**正版在线音乐歌曲**（搜索 / 播放 / 歌词 / 专辑 / 歌单 / 排行榜 / 链接导入）。

## 基本信息

- 官网：<https://y.qq.com>
- 源码出处：musicdl 开源项目的 `musicdl/modules/sources/qq.py`（含 `qqutils.py`），仓库地址 <https://github.com/CharlesPikachu/musicdl>
- 移植日期：2026-12-09
- 插件文件：`musicdl/qq/index.js`（CommonJS，仅依赖 axios + crypto-js）

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ | 官方 `musicu.fcg` 搜索接口，仅歌曲类型；每页 30 条，支持翻页 |
| 播放 | ✅ | 免费歌曲走官方 vkey；VIP 歌曲经公益解析通道解锁（见音质说明与已知限制） |
| 音质 | ✅ | 标准（320k MP3）、高/超（无损 FLAC，实测约 967kbps）；low 与 standard 同为 320k |
| 歌词 | ✅ | 官方歌词接口，LRC 带时间戳；接口同时返回翻译歌词（`translation`，实测多数歌曲翻译字段为空） |
| 专辑 | ✅ | 官方专辑接口（fcg_v8_album_info_cp），可浏览曲目并播放 |
| 歌单 | ✅ | 官方歌单接口（fcg_ucc_getcdinfo_byids_cp），可浏览 + 链接导入 |
| 排行榜 | ✅ | 巅峰榜（热歌榜 / 新歌榜 / 飙升榜），榜单详情含 100 首歌曲、封面与简介 |
| 歌手作品 | ❌ | 官方歌手接口 `fcg_v8_singer_track_cp` 实测 404，不实现 |
| 链接导入 | ✅ | 支持歌曲链接（`https://y.qq.com/n/ryqq/songDetail/{mid}`）与歌单链接（`/playlist/{disstid}`） |

## 接口说明

| 用途 | 端点 | 关键参数 | 鉴权/加解密 |
| --- | --- | --- | --- |
| 搜索 | `POST https://u.y.qq.com/cgi-bin/musicu.fcg` | module `music.search.SearchCgiService` / method `DoSearchForQQMusicMobile`，param：`query`、`search_type=0`、`num_per_page=30`、`page_num`；Header 需 `Referer: https://y.qq.com/` | 无需登录（comm 用 `ct:19, cv:1845` 匿名态） |
| 歌曲详情 | `POST https://u.y.qq.com/cgi-bin/musicu.fcg` | module `music.pf_song_detail_svr` / method `get_song_detail_yqq`，param：`song_mid` | 无 |
| 官方取流 | `POST https://u.y.qq.com/cgi-bin/musicu.fcg` | module `music.vkey.GetVkey` / method `UrlGetVkey`，param：`filename=["{前缀}{mediaMid}{songmid}{后缀}"]`、`guid`（随机 32 位 hex）、`songmid`、`songtype=0`；comm `ct:19` | 无需登录；返回相对 `purl`，拼接 `https://isure.stream.qqmusic.qq.com/`。免费歌曲可用（M500=128k MP3 / M800=320k MP3 / F000=FLAC 基本为空），VIP 歌曲返回空 `purl` |
| 公益解析① | `GET https://api.vkeys.cn/music/tencent/song/link` | `mid={songmid}&quality={10\|8}`（10=无损 FLAC ≈967kbps，8=320k MP3；quality≤7 实测拒绝） | 无 |
| 公益解析② | `GET https://api.nki.pw/API/music_open_api.php` | `mid={mid}`（musicdl 内置 apikey 明文随源码分发；响应较慢约 4.5s），取 `song_play_url_sq` 等字段 | apikey |
| 公益解析③ | `GET https://tang.api.s01s.cn/music_open_api.php` | `mid={mid}`，字段同上 | 无 |
| 公益解析④ | `GET https://cyapi.top/API/qq_music.php` | `apikey=1ffdf5…c3a1`（musicdl 内置）&`type=json&mid={mid}&quality=lossless` → 返回 320k MP3 | apikey |
| 公益解析⑤ | `GET https://api.xunhuisi.store/API/QQMusic/Song.php` | `mid={mid}&type=json` → `music_url`（192k M4A，附带 lyric/trans 字段） | 无 |
| 歌词 | `GET https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg` | `songmid`、`g_tk=5381`、`loginUin=0`、`platform=yqq`；Header `Referer: https://y.qq.com/portal/player.html`；`lyric`/`trans` 均为 Base64，crypto-js 解码 | 无 |
| 专辑 | `GET https://c.y.qq.com/v8/fcg-bin/fcg_v8_album_info_cp.fcg` | `albummid`、`format=json`、`platform=h5` | 无 |
| 歌单 | `GET https://c.y.qq.com/qzone/fcg-bin/fcg_ucc_getcdinfo_byids_cp.fcg` | `disstid`、`type=1`、`json=1`、`onlysong=0`；Header `Referer: https://y.qq.com/n/ryqq/playlist/{disstid}` | 无 |
| 榜单详情 | `GET https://c.y.qq.com/v8/fcg-bin/fcg_v8_toplist_cp.fcg` | `topid`（26 热歌 / 27 新歌 / 4 飙升，QQ 多年固定值，写死在插件里）、`song_begin`、`song_num=100`、`tpl=3&page=detail&type=top`；`topinfo.pic_v12/pic` 为封面，`topinfo.info` 为简介 | 无（注：榜单列表接口 `fcg_myqq_topout.fcg` 已 404、`rank.toplistRank` 返回空，故榜单 id 写死） |
| 封面 | `https://y.gtimg.cn/music/photo_new/T002R500x500M000{albummid}.jpg` | — | 无 |

**公益解析 key 均来自 musicdl 开源源码明文内置，无需用户配置。**

## 音质说明

| MusicFree 音质 | 实际取流 | 实测结果（VIP 歌曲发如雪） |
| --- | --- | --- |
| low / standard | vkeys.cn `quality=8` → 320k MP3 | HTTP 206 `audio/mpeg` ✅ |
| high / super | vkeys.cn `quality=10` → 无损 FLAC（≈967kbps） | HTTP 206 ✅（CDN content-type 标为 `audio/x-ogg`，文件实际为 flac，播放器可正常解码） |

- vkeys.cn 不提供 128k（quality≤7 返回 code 110001），故 low 档同样是 320k。
- vkeys `quality=11`（RS01 Hi-Res）实测返回的链接 HTTP 404 不可播，super 档因此使用 quality=10。
- 解析通道均失效时回退官方 GetVkey：免费歌曲实测 128k/320k 可播（HTTP 206 `audio/mpeg`），VIP 歌曲返回空 `purl`。
- 返回的播放链接含时效 `vkey` token，缓存策略沿用应用默认（600s）。

## 已知限制

1. **版权/ VIP 墙**：QQ 音乐大量曲库（如周杰伦全曲库）为 VIP 专属，插件无登录态，官方通道对其返回空链接；目前依赖第三方公益解析通道（vkeys.cn 等）解锁，**这些公益服务随时可能限流、更换 key 或关停**，届时 VIP 歌曲将无法播放。
2. **第三方解析通道实测情况**（musicdl 源码 `_parsewiththirdpartapis` 中全部 16 个通道，2026-12-09 逐一 curl 实测）：

   | 通道 | 实测结果 |
   | --- | --- |
   | api.vkeys.cn | ✅ 可用（q8=320k MP3、q10=无损、q11=RS01 链接 404、q≤7 拒绝），取流链第 1 顺位 |
   | api.xcvts.cn | ❌ 「接口已下架或不存在」 |
   | api.317ak.com | ❌ 301 → 403 Forbidden（内置 ckey 失效） |
   | api.xingmian.bbroot.com | ❌ TLS 自签名证书，axios 无法访问 |
   | api.chksz.com | ❌ 401 需登录 apikey |
   | qqovo.top | ❌ 401 `ACCOUNT_AUTH_REQUIRED`（bootstrap 不下发 apiSignKey） |
   | api.nki.pw | ✅ 可用（SQ FLAC 实测 HTTP 200；响应约 4.5s 偏慢），第 2 顺位 |
   | tang.api.s01s.cn | ✅ 可用（SQ FLAC 实测 HTTP 200，约 2.6s），第 3 顺位 |
   | api.hk0.cc | ❌ HTTP 200 但 `song_play_url_*` 均为空 |
   | cyapi.top | ✅ 可用（320k MP3 实测 HTTP 200），第 4 顺位 |
   | music.lzmhhh.com | ❌ 401 `NEED_PASS` |
   | api.xunhuisi.store | ✅ 可用（192k M4A 实测 HTTP 200），第 5 顺位 |
   | meting.mikus.ink | ❌ HTTP 522 |
   | apii.xianyuw.cn | ❌ 401「该接口需要 API Key」（内置 key 失效） |
   | api.yutangxiaowu.cn | ❌ HTTP 200 但 `url` 为空 |
   | lxmusicapi.onrender.com | ❌ 15s 请求超时（Render 免费实例不可达） |
   | lpz.chatc.vip | ❌ 404 |

   失效通道未纳入插件取流链（避免安卓端多通道超时叠加），仅保留上表 5 个存活通道 + 官方 GetVkey。
3. **音质取舍**：公益解析最高到无损 FLAC（约 967kbps）；母带/Hi-Res/全景声（musicdl 中的 RS01/Q000 等前缀）未验证到可播放的通道，super 档实际与 high 档相同（无损）。
4. **排行榜**：榜单列表官方接口已下线（`fcg_myqq_topout.fcg` 404、`rank.toplistRank` 模块返回空），插件按协议允许的方式写死了三个巅峰榜 id（26/27/4）；若 QQ 调整榜单体系需更新插件。
5. **翻译歌词**：歌词接口的 `trans` 字段多数歌曲为空（含中文歌），返回 `translation` 前置条件是接口有数据。
6. 解析通道返回的播放链接多为 `http://` 明文地址（实测可正常播放），由播放器直接请求。

## 参考

- QQ 音乐官网：<https://y.qq.com>
- musicdl 项目：<https://github.com/CharlesPikachu/musicdl>
- MusicFree 插件协议：见仓库 `.agents/skills/musicfree-plugin-dev/references/plugin-protocol.md`
