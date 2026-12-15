# MusicFree 插件仓库

个人维护的 MusicFree 音源插件仓库。**主线是五大音源：QQ、酷狗、酷我、网易云、咪咕**，随上游持续更新；其余为补充参考。维护与开发规范见 [AGENTS.md](AGENTS.md)。

## 安装

MusicFree → 插件设置 → 安装插件 → 网络链接，粘贴清单地址：

| 组 | 清单地址 | 内容 |
| --- | --- | --- |
| 主线 | `https://github.com/Crisy1084/music-free-plugins/raw/release/plugins.json` | 五大音源 + bilibili + 歌词×3，共 9 插件 |
| 补充 | `https://github.com/Crisy1084/music-free-plugins/raw/release/thirdPlugin/plugins-more.json` | 音乐广场、阿里云盘、猫耳FM 等 13 插件 |
| musicdl | `https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/plugins-musicdl.json` | musicdl 移植 26 源 |
| LX 桥接 | `https://github.com/Crisy1084/music-free-plugins/raw/release/lx2musicfree/plugins-lx.json` | LX 音源桥接 47 插件 |

本地调试用 `plugins-local.json`（机动组，`node scripts/make-local.js` 生成，经「本地安装」导入，详见 AGENTS.md）。

## 插件支持详情

### 主线（dist/）— 五大音源

| 插件 | 版本 | 说明 |
| --- | --- | --- |
| QQ音乐 | 20261215 | QQ 曲库，当前为安妮音源桥接版 |
| 酷狗 | 20261103 | 酷狗曲库 |
| 酷我 | 20261119 | 酷我曲库 |
| 网易云 | 0.2.3 | 网易云曲库 |
| 咪咕 | 20261103 | 咪咕曲库 |
| bilibili | 20261103 | B站音频 |
| 酷歌词 / 歌词网 / 歌词千寻 | 0.2.x | 歌词搜索三件套 |

五大音源支持搜索、播放、歌词等全功能，版本号为更新日期（YYYYMMDD），换源/同步上游后自增。

### 补充（thirdPlugin/）

| 插件 | 版本 | 说明 |
| --- | --- | --- |
| 音乐广场 | 0.0.1 | 聚合曲库搜索 |
| 阿里云盘 | 20261103 | 网盘音乐，需配置 REFRESH_TOKEN |
| 猫耳FM | 0.1.4 | 广播剧/声音 |
| 全民K歌 | 0.1.1 | K歌作品 |
| 喜马拉雅 | 0.1.6 | 有声书/播客 |
| 千千音乐 | 0.1.3 | 千千曲库 |
| 5sing | 0.1.2 | 原创音乐 |
| Audiomack | 1.0 | 国际曲库 |
| 快手 | 0.0.1 | 快手音频 |
| 音悦台 | 0.0.1 | MV 音轨 |
| Youtube | 0.0.1 | YouTube 音频 |
| Navidrome | 0.0.0 | 自建 Navidrome 服务器 |
| WebDAV | 0.0.0 | WebDAV 网盘音频 |

### musicdl 移植（musicdl/）— 26 源

国内外曲库 + 免费曲库两路：QQ、酷狗、酷我、网易云、咪咕、千千、5sing、B站、波点、汽水、Apple Music、Spotify、YouTube、SoundCloud、Deezer、Qobuz、MOOV、JOOX、JioSaavn、Audius、Jamendo、FMA、ccMixter、StreetVoice、维基共享、OpenGameArt。

每源接口细节与已知限制见 `musicdl/<源>/README.md`；各源可用性以其为准（不定期维护）。

### LX 桥接（lx2musicfree/）— 47 插件

原理：平台官方搜索 + LX 脚本原样内嵌取源（运行时桥），音质 128k→flac24bit 自动降级。实测存活矩阵（2026-12-15）：

| 源 | 可用平台 |
| --- | --- |
| 星尘音源 / 栖弦音源 | 全部 5 平台 |
| 椰子音源 / 星海音乐源 | 酷我、酷狗、网易云、咪咕 |
| 安妮独家音源 / Fish音乐 / HYWmusic公益版 | 酷我、酷狗、网易云、QQ |
| HeiMusic | 酷我、酷狗、QQ |
| 杰翔聚合音源 | 酷我、网易云、QQ |
| K×H音源 | 酷我、酷狗 |
| 轻量音源 / HelloWorld | 酷狗、网易云 / 酷我、网易云 |
| Aya模板 | 酷我、咪咕 |
| 玉宁熙Pro | 酷我、网易云 |
| 次惜Animemusic | 酷我 |

完整源×平台清单见 `lx2musicfree/plugins-lx.json`；新增源流程见 `lx2musicfree/readme.md`。

## 目录指引

```
├── plugins.json / plugins-local.json   主清单 / 本地调试机动组(生成)
├── dist/                 主线插件(五大音源)
├── thirdPlugin/          补充插件 + plugins-more.json
├── musicdl/              musicdl 移植 + 清单 + 每源 README
├── lx2musicfree/         LX 桥接 + 清单 + readme(原理/实测)
├── sources/              存档:LX 原始脚本(按收录日期)、上游 TS 源码
├── scripts/              工具链(probe/matrix/finalize/make-local…) + 示例 + 类型
├── tools/                歌单编辑器、换源工具(浏览器本地打开)
├── AGENTS.md             维护/AI 开发指南(四规范)
└── README.md             本文件
```

配套工具：[tools/playlist-editor.html](tools/playlist-editor.html) 歌单编辑器、[tools/musicfree.html](tools/musicfree.html) 歌单备份换源工具 —— 浏览器打开本地运行，不上传数据。

## 三方源参考（网络搜集）

| 名称 | 地址 | 备注 |
| --- | --- | --- |
| 源插件聚合器 | https://github.com/xxnuo/MusicFreePluginsHub | 聚合仓库 |
| meowtv | http://cdn.teyonds.com/music/plugins.json | 新线路 |
| SoEasy同学 | https://gitee.com/kevinr/tvbox/raw/master/musicfree/plugins.json | 混合源 |
| Maotoumao | https://gitee.com/maotoumao/MusicFreePlugins/raw/master/plugins.json | 官方源 |
| ikun | https://mf.ikunshare.com/plugins.json | ikun音乐(跑路) |
| Huibq | https://raw.niuma666bet.buzz/Huibq/keep-alive/master/Music_Free/myPlugins.json | 反复请求会导致封禁IP |
| adad23u | https://gitlab.com/acoolbook/musicfree/-/raw/main/music.json | 扫地僧 |
| ThomasYou | https://gitee.com/ThomasYou/musicfree/raw/master/dist/plugins.json | 组合源 |
| 刘明野 | https://blog.metasola.cn/MyFreeMp3.js | 单音乐源 |
| 阿明搜集 | https://text.is/musicfree | 导航 |
