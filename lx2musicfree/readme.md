# lx2musicfree — LX(洛雪)音源移植 MusicFree

把 LX 音乐自定义音源脚本(.js,依赖宿主注入的 `globalThis.lx` 运行时)移植成 MusicFree 插件。
方案:**原样内嵌 LX 脚本 + 运行时桥**,不反混淆、不改脚本逻辑——混淆源(椰子/星尘/栖弦/Hei 等)与明文源同样支持。

## 原理

```
MusicFree 插件 = 平台官方搜索 + LX 桥取源
                 │                │
                 │                └─ lx-runtime.js:模拟 lx-music-desktop 宿主的
                 │                   globalThis.lx(EVENT_NAMES/on/send/request/utils…),
                 │                   以非严格 new Function 沙箱执行内嵌 LX 脚本
                 └─ platforms.js:酷我/酷狗/网易云/咪咕/QQ 官方搜索接口
                    (QQ=u.y.qq.com+zzcSign 签名,咪咕=jadeite 签名,网易云=weapi 加密)
```

- LX 源只声明「平台×音质」能力,没有搜索/歌词/歌单;MusicFree 侧用各平台官方接口补齐搜索。
- 音质映射:low→128k / standard→320k / high→flac / super→flac24bit,按源实际支持自动降级。
- ID 兼容:搜索结果已附带 LX 取源所需字段(kg=hash、mg=copyrightId+songmid、tx=songmid+strMediaMid)。

## 目录结构

- `<源名>/<平台名>/index.js` — 生成的自包含单文件插件(每个约 100KB,含内嵌 LX 脚本+桥+搜索)
- `<源名>/readme.md` — 该源实测存活平台
- `plugins-lx.json` — 全部 47 个插件的安装清单
- 工具链集中在上层 `scripts/`:probe(探测)/matrix(取链矩阵)/finalize(批量收官)/generate-lx(单源生成)/test-plugin(端到端验证),桥与搜索实现在 `scripts/lx-runtime.js`、`scripts/platforms.js`
- 原始 LX 脚本按收录日期存档于 `../sources/lx-source-YYYYMMDD/`(死源只存档不生成)

## 实测结果(2026-12-15)

22 个 LX 源全量矩阵测试(搜索→取链→URL 可访问性),14 源存活,共 47 个插件:

| 源 | 可用平台 |
| --- | --- |
| 椰子音源 | 酷我、酷狗、网易云、咪咕 |
| 星尘音源 | 全部 5 平台 |
| 栖弦音源 | 全部 5 平台 |
| 安妮独家音源 | 酷我、酷狗、网易云、QQ |
| Fish音乐 | 酷我、网易云、咪咕、QQ |
| HYWmusic公益版 | 酷我、酷狗、网易云、QQ |
| 星海音乐源 | 酷我、酷狗、网易云、咪咕 |
| HeiMusic | 酷我、酷狗、QQ |
| 杰翔聚合音源 | 酷我、网易云、QQ |
| K×H音源 | 酷我、酷狗 |
| 轻量音源 | 酷狗、网易云 |
| HelloWorld | 酷我、网易云 |
| Aya模板 | 酷我、咪咕 |
| 玉宁熙Pro | 酷我、网易云 |
| 次惜Animemusic | 酷我 |

死源(不生成):野花/野草(后端域名失效)、屿溪(客户端鉴权,桥接无法通过)、长青SVIP、HYWmusic测试版、墨澜聚合、latest.js。
`fish-music1.9.0.js` 与 `Fish.js` 内容相同,去重为一份。

## 维护

新增 LX 源时:

```bash
# 1. 探测/boot 是否成功、声明了哪些平台
node scripts/probe.js <LX脚本路径>
# 2. 全平台真实取链测试
node scripts/matrix.js <LX脚本路径>
# 3. 把结果追加进 /tmp/lx_matrix_result.txt 后重新收官
node scripts/finalize.js     # 或先 node scripts/generate-lx.js <脚本> <源名> 单独生成
# 4. 端到端验证生成的插件
node scripts/test-plugin.js <源名>/<平台名>/index.js
```

新脚本先存档到 `../sources/lx-source-<当日YYYYMMDD>/`(无同名目录则新建)再走上述流程。
