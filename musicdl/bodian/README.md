# 波点音乐（musicdl 移植）

酷我音乐旗下的波点音乐 App 的后端接口（bodian.kuwo.cn），**游客模式即可取全曲 FLAC 无损**，是国内源里匿名音质天花板。

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://bodian.kuwo.cn（App 端） |
| 源码出处 | musicdl 的 [bodian.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/bodian.py) |
| 移植日期 | 2026-12-09 |
| 鉴权 | 游客（uid=-1、空 token），设备指纹为随机 md5 |

## 能力清单

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 搜索 | ✅ 音乐 | `pn`(0 起始) 翻页，每页 20，自带时长/封面 |
| 播放 | ✅ | mp3 128k/320k + **FLAC 无损**（晴天.flac 55MB 实测） |
| 音质 | ✅ 4 档 | low=128kmp3 / standard=320kmp3 / high=super=2000kflac |
| 歌词 | ✅ | LRC 带时间戳（剔除卡拉OK标记后） |
| 专辑/歌单 | ❌ | 未实现（接口存在，需要时可加） |

## 接口说明

- 搜索：`GET https://bd-api.kuwo.cn/api/search/music/list?pn=&rn=20&keyword=&correct=1&uid=-1&token=`，需 Dart 客户端伪装头（`user-agent: Dart/3.3 (dart:io)`、`plat: win`、`devid`=随机md5、`ver: 1.1.5` 等）
- 取流（双通道回退）：
  1. `GET https://mobi.kuwo.cn/mobi.s?f=web&user={rand}&source=kwplayerhd_ar_4.3.0.8_tianbao_T1A_qirui.apk&type=convert_url_with_sign&br={br}&rid={id}`（头：`Dart/2.19` + `plat: ar` + `channel: aliopen`）
  2. 备选：`GET https://nmobi.kuwo.cn/mobi.s?...source=kwplayercar_ar_6.0.0.9_B_jiakong_vh.apk...`
  - br 取值：`128kmp3` / `320kmp3` / `2000kflac`
  - 返回 `data.url` 为 car-er.kuwo.cn 签名直链
- 歌词：`GET http://mlyric.kuwo.cn/mobi.s?f=bodian&q={base64("type=lyric&req=2&lrcx=1&rid={id}&songname=&artist=&corp=kuwo&fromchannel=bodian")}` → `data.content`（base64）解码后剔除 `/<-?\d+,-?\d+>/` 卡拉OK时间标记
- 加解密：MD5（设备指纹）+ base64

## 已知限制

- tianbao/jiakong 通道为 App 端签名，酷我更换签名算法后会失效
- 高于 2000kflac 的码率（mflac/mgg/zp）是 DRM 加密流，不可用
- 与本仓库已有的酷我插件（念心源）互为替代，本插件优势是游客免登录 + FLAC

## 参考

- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
