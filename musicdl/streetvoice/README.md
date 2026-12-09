# StreetVoice（musicdl 移植）

台湾最大独立音乐平台（街声），华语独立乐团/创作人聚集地（逃跑计划、老王乐队等均有入驻），免费可听。

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://www.streetvoice.cn |
| 源码出处 | musicdl 的 [streetvoice.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/streetvoice.py) |
| 移植日期 | 2026-12-09 |
| 鉴权 | 无需登录 |

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ 音乐 | **HTML 解析**（`li.work-item` 结构），page 翻页，每页 10~20 |
| 播放 | ✅ | HLS m3u8（96k mp3），POST hls/file 接口获取 |
| 音质 | ✅ 单档 | 96k AAC（HLS） |
| 歌词 | ✅ | song API 自带 `lyrics`（多为纯文本） |
| 时长补全 | ✅ | 播放后 getMusicInfo 补齐（搜索 HTML 无时长） |
| 链接导入 | ✅ 单曲 | `streetvoice.cn/{user}/songs/{id}/` |

## 接口说明

- 搜索：`GET https://www.streetvoice.cn/search/?page={p}&q={kw}&type=song&_pjax=#pjax-container`（HTML，cheerio 解析 `button.js-search[data-id]` / `h4 a` / `h5 a` / 封面 img）
- 歌曲详情：`GET https://www.streetvoice.cn/api/v5/song/{id}/?_={时间戳}`（含 name/length/lyrics/image/album/user）
- 取流：`POST https://www.streetvoice.cn/api/v5/song/{id}/hls/file/` → `{file: "https://hls.streetvoice.cn/....m3u8"}`
- 封面放大：OSS 参数 `resize,m_fill,h_100,w_100` → `h_500,w_500`
- 加解密：无

## 已知限制

- 搜索依赖 HTML 结构（页面改版会失效）
- 音质仅 96k（平台网页端同档）
- 曲目以华语独立音乐为主

## 参考

- 官网：https://www.streetvoice.cn
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
