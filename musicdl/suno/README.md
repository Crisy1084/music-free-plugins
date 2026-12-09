# Suno（musicdl 移植说明）

AI 生成音乐平台（Suno AI），用户用文字描述生成完整歌曲。**此源目前无法移植为可用插件，仅存档说明。**

## 基本信息

| 项目 | 内容 |
| --- | --- |
| 官网 | https://suno.com |
| 源码出处 | musicdl 的 [suno.py](https://github.com/CharlesPikachu/musicdl/blob/master/musicdl/modules/sources/suno.py) |
| 移植状态 | ❌ **不可用**（2026-12-09 实测） |

## 失效原因（实测）

1. musicdl 的方案依赖匿名访问 `https://studio-api-prod.suno.com/api/unified/feed`（搜索）+ 自算 `browser-token`（base64 的 `{"timestamp":...}`）+ 随机 `device-id`
2. 2026-12-09 实测：该接口对上述方案返回 **401 Unauthorized**（token 各变体均试过）
3. 用 Playwright 观察浏览器真实行为：`suno.com/search` 现已 **302 重定向到登录页**，搜索/发现功能强制登录
4. 结论：Suno 已关闭匿名访问，插件环境内无法完成登录流程

## musicdl 原方案（已失效，仅供了解）

- 搜索：`POST /api/unified/feed`，body `{feed_id: "omnisearch_songs", cursor, page_size, request_metadata: {term}}`
- 取流：结果内 `media_urls`（m4a-opus/mp3）或 `https://cdn1.suno.ai/{id}.mp3`
- 歌词：`metadata.prompt`

## 参考

- 官网：https://suno.com
- musicdl 仓库：https://github.com/CharlesPikachu/musicdl
