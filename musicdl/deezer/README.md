# Deezer（musicdl 移植）

全球知名的法国流媒体音乐平台，曲库覆盖主流欧美/全球音乐，支持歌曲、专辑、歌手、歌单搜索与浏览。

## 基本信息

- 官网：https://www.deezer.com
- 源码出处：musicdl 的 `deezer.py`（DeezerMusicClient），项目地址 https://github.com/CharlesPikachu/musicdl
- 移植日期：2026-12-09

## 能力清单

| 能力 | 支持情况 |
| --- | --- |
| 搜索（歌曲/专辑/歌手/歌单） | ✅ 完全公开，无需登录 |
| 播放 | ⚠️ 仅 30 秒试听（匿名 preview mp3） |
| 音质 | ❌ 仅一档（128kbps mp3 试听），各音质档位同一地址 |
| 歌词 | ❌ 匿名不可用（pipe.deezer.com 需账号 JWT） |
| 专辑浏览 | ✅ 含全部曲目 |
| 歌单浏览 / 链接导入 | ✅ |
| 歌手页（热门单曲/专辑） | ✅ |
| 排行榜 | ✅ Deezer 官方 chart（全球榜/流行/摇滚） |
| 单曲链接导入 | ✅ deezer.com 单曲链接或纯 ID |

## 接口说明

- 搜索歌曲：`https://api.deezer.com/search/track?q={kw}&index={(page-1)*limit}&limit=30`
  - `index` 为起始下标（0 起），返回 `data` / `total` / `next`，完全公开无需登录
  - 专辑/歌手/歌单搜索分别为 `search/album`、`search/artist`、`search/playlist`
- 试听播放：搜索结果自带 `preview` 字段（`https://cdnt-preview.dzcdn.net/...mp3`，带签名约 24 小时有效，HTTP Range 可用）
- 专辑曲目：`https://api.deezer.com/album/{id}`（首页内嵌曲目，不足时补拉 `album/{id}/tracks?index=&limit=`）
- 歌单曲目：`https://api.deezer.com/playlist/{id}`（同上分页）
- 歌手作品：`artist/{id}/top`（热门单曲）、`artist/{id}/albums`
- 排行榜：`https://api.deezer.com/chart/{genre}/tracks`（genre=0 全球总榜）
- 鉴权：以上接口全部匿名可用；无需签名与加解密

## 音质说明

匿名只能拿到每首歌的 **30 秒 mp3 试听**（preview 字段）。插件所有音质档位（low/standard/high/super）返回同一试听地址。

## 已知限制

- **全曲不可播放**：官方全曲需要 arl cookie 登录获取 license_token，再向 `media.deezer.com/v1/get_url` 换取 Blowfish（BF_CBC_STRIPE）加密流并解密；插件运行环境（crypto-js）没有 Blowfish 实现，技术上不可行，故不实现全曲
- **歌词不可用**：官方歌词走 `auth.deezer.com/login/renew` 换 JWT 后调 `pipe.deezer.com/api`，匿名换 JWT 直接返回 400（实测），需要登录账号
- 搜索接口不区分音质档位

## 参考

- 官网：https://www.deezer.com
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
