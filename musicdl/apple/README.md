# Apple Music（musicdl 移植）

Apple 官方流媒体音乐服务，全球曲库、港台/欧美资源齐全，支持歌曲/专辑/歌手/歌单搜索与浏览。

## 基本信息

- 官网：https://music.apple.com
- 源码出处：musicdl 的 `apple.py` + `appleutils.py`（AppleMusicClient），项目地址 https://github.com/CharlesPikachu/musicdl
- 移植日期：2026-12-09

## 能力清单

| 能力 | 支持情况 |
| --- | --- |
| 搜索（歌曲/专辑/歌手/歌单） | ✅ amp-api catalog/search（匿名 + 开发者 token） |
| 播放 | ⚠️ 仅 30 秒试听（previews[0]，AAC m4a） |
| 音质 | ❌ 仅一档试听；全曲 AAC/ALAC 需订阅账号 |
| 歌词 | ❌ 匿名不可用（歌词接口需订阅账号的 media-user-token） |
| 专辑浏览 | ✅ 含全部曲目 |
| 歌单浏览 / 链接导入 | ✅ Apple Music 歌单链接导入 |
| 歌手页（专辑列表） | ✅ |
| 排行榜 | ❌ charts 接口未在 musicdl 中使用，未移植 |
| 单曲链接导入 | ✅ 歌曲/专辑链接（含 ?i= 曲目）或纯数字 ID |

## 接口说明

- **开发者 token 获取**（匿名，musicdl `gettoken` 同款逻辑）：
  1. GET `https://music.apple.com/us/browse`（会按 IP 重定向到对应区店面，不影响）
  2. 从首页 HTML 用正则 `/(assets/index[~-][^/"]+\.js)` 找到入口 JS
  3. 下载该 JS，用正则 `"(eyJ[A-Za-z0-9-_]+\.eyJ[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+)"` 抓取 Bearer JWT
  - token 约 2 个月一换（实测当前样本有效期至 2027-02），插件每次会话自动重新抓取并缓存
- 搜索：`https://amp-api.music.apple.com/v1/catalog/{storefront}/search?term={kw}&types=songs|albums|artists|playlists&limit=20&offset={(page-1)*20}`
  - **必须带 `Origin: https://music.apple.com` 头**（实测缺失时返回 401）
- 试听播放：搜索结果的 `attributes.previews[0].url`（30 秒 AAC），HTTP Range 可用，长期有效
- 专辑：`/v1/catalog/{sf}/albums/{id}?include=tracks&limit[tracks]=100`；翻页走 `/albums/{id}/tracks?offset=&limit=`（关系路径直接返回完整资源）
- 歌单：`/v1/catalog/{sf}/playlists/{id}?include=tracks&limit[tracks]=100`；翻页同理
- 歌手专辑：`/v1/catalog/{sf}/artists/{id}?include=albums&limit[albums]=100`
- 鉴权：请求带 `Authorization: Bearer {token}`；匿名场景无需 media-user-token

## 音质说明

匿名只能拿到每首歌的 **30 秒 AAC 试听**。所有音质档位（low/standard/high/super）返回同一试听地址。

## 已知限制

- **全曲不可播放**：全曲 AAC/无损（ALAC）需 Apple Music 订阅账号的 `media-user-token`（musicdl 走 wrapper/账号 cookie 方案），插件不支持配置账号
- **歌词不可用**：amp-api 歌词接口同样需要订阅账号
- 店面默认 `us`，可在插件设置里通过用户变量 `storefront` 改为 `cn`/`hk`/`tw` 等（部分区店面曲库与试听可用性有差异）
- 排行榜（charts 接口）与库内歌单（library playlist）未移植

## 参考

- 官网：https://music.apple.com
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
