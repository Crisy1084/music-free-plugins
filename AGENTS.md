# AGENTS.md — AI 开发指南

面向 AI/维护者的操作手册。插件安装与详情见 [README.md](README.md)。

**主线：五大音源 QQ、酷狗、酷我、网易云、咪咕**（`dist/` + `plugins.json`），走上游同步持续更新；其余目录均为补充参考，按需维护。

## 目录地图

| 路径 | 状态 | 说明 |
| --- | --- | --- |
| `dist/` | **🔒 发布主线** | 五大音源 + bilibili + 歌词×3；清单 = 根目录 `plugins.json` |
| `thirdPlugin/` | 发布 | 补充插件（音乐广场、猫耳FM 等 13 个注册）；清单 = `thirdPlugin/plugins-more.json`；`gequbao/` 为个人源（内含私人 cookie），**只存档不注册任何公开清单** |
| `musicdl/` | 发布 | musicdl 下载器移植 26 源；清单 = `musicdl/plugins-musicdl.json`，每源 README 记录接口与坑 |
| `lx2musicfree/` | 发布 | LX 桥接 47 插件（14 存活源 × 平台）；清单 = `lx2musicfree/plugins-lx.json`，原理/实测表见其 readme.md |
| `sources/` | 存档 | 原始素材：`lx-source-YYYYMMDD/`（LX 脚本按收录日期分目录）、`plugins/`（上游 TS 源码，**只读存档**） |
| `scripts/` | 开发 | 移植工具链 probe/matrix/finalize/generate-lx/test-plugin、清单生成 make-local.js、示例 example/、类型 types/ |
| `tools/` | 工具 | 歌单编辑器、换源工具（浏览器本地打开） |
| `plugins-local.json` | 本地生成 | **机动组**：本地调试清单，gitignored，由 `node scripts/make-local.js` 生成，仅调试期使用 |

## 一、插件开发规范

**技术形态**：MusicFree 插件 = CommonJS 单文件 `.js`，`module.exports` 必备字段 `platform` / `author` / `version` / `srcUrl`，方法按需实现（搜索/歌词/歌单/取源）。类型定义见 `scripts/types/`，可运行的最小示例见 `scripts/example/freesound.js`。

**四条路线，按上游形态选**：

| 上游形态 | 路线 | 落点 |
| --- | --- | --- |
| 上游已编译音源 JS（五大主线） | 整文件替换 + 元数据改写，触发 `.agents/skills/update-channel` | `dist/<源>/index.js` |
| LX(洛雪) .js 音源脚本 | 原样内嵌 + 运行时桥（不反混淆、不改脚本逻辑） | `lx2musicfree/<源>/<平台>/index.js` |
| musicdl(Python) 下载器 | 逐源移植为 JS 插件 | `musicdl/<源>/index.js` |
| 网站 / 开放 API 全新开发 | 触发 `.agents/skills/musicfree-plugin-dev`（含行为准则：不盲猜 URL、不批量探测） | 新目录，成熟后归入 thirdPlugin 或 dist |

**LX 桥接移植流程**（工具已集中到 scripts/，详见 `lx2musicfree/readme.md`）：

```bash
node scripts/probe.js <LX脚本>            # 探测 boot 与平台声明
node scripts/matrix.js <LX脚本>           # 全平台真实取链
node scripts/finalize.js                  # 批量生成 + 更新 plugins-lx.json
node scripts/test-plugin.js <产物路径>    # 端到端验证
```

原始脚本按收录日期放入 `sources/lx-source-YYYYMMDD/`；死源（探活失败）只存档不生成。

**禁令（踩坑实录）**：
- ❌ 不运行 `npm run build` / tsc：会用 `sources/plugins/` 旧 TS 源覆盖 `dist/` 混淆版插件（构建配置仅存档于 sources/）
- ❌ 不运行 `scripts/generate.js`（上游遗留）：会重扫 dist 覆盖手工维护的 `plugins.json`
- ❌ 不改写混淆版插件逻辑；元数据只做安全字符串替换（断言恰好命中一次，update-channel skill 有现成 Python 改法）

## 二、发布规范

**发布单元 = 目录 + 同目录清单**，四组各自独立、互不混杂：

| 组 | 目录 | 清单 | 版本号惯例 |
| --- | --- | --- | --- |
| 主线 | `dist/` | `plugins.json` | 日期 `YYYYMMDD` |
| 补充 | `thirdPlugin/` | `thirdPlugin/plugins-more.json` | semver |
| musicdl | `musicdl/` | `musicdl/plugins-musicdl.json` | semver |
| LX 桥接 | `lx2musicfree/` | `lx2musicfree/plugins-lx.json` | semver |

规则：
1. **元数据四字段**：`platform` 用仓库现值不采纳上游名；`author` 固定 `"小趴菜"`；`version` 必须自增（否则客户端不提示更新）；`srcUrl` = `https://github.com/Crisy1084/music-free-plugins/raw/release/<路径>/index.js`
2. **目录即 URL**：清单 url、插件内 srcUrl、发布路径三者必须一致；移动目录必须同一提交内同步改写这三处（含混淆文件内的单引号变体）
3. 清单内中文路径保持 URL 编码（`%E6%A4%B0%E5%AD%90...`），勿手动改回中文
4. 新插件入组：文件放入对应目录 → 注册进同目录清单（name/version/url）→ 版本对齐文件实际值
5. `plugins-local.json` 不发布不入库；发布只改上述四份清单
6. 推送：`git push github release && git push aliyun release`（github + aliyun 双远端，发布分支 release）

## 三、提交规范

格式 `类型: 内容`，中文，一次提交一个完整动作（插件文件 + 清单 + 文档同批）：

```
新增音源: QQ音源更新为安妮音源        ← 主线换源/更新
更新音源: 酷我同步念心源(20261119)    ← 带日期版本
新增插件: 歌曲宝                      ← 新插件入组
更新插件: 歌曲宝新增限流优化
整理: 目录结构调整,清单同步           ← 结构/清单梳理
文档: 更新AGENTS开发规范
```

## 四、文档存放规范

| 文档 | 位置 | 内容边界 |
| --- | --- | --- |
| README.md | 根目录 | 使用者视角：安装方式、全部插件支持详情、目录指引 |
| AGENTS.md | 根目录 | AI/维护者视角：本文件（开发/发布/提交/文档四规范） |
| 组内 readme | `lx2musicfree/readme.md` 等 | 只写该组专属内容（原理、实测矩阵、移植流程），不重复通用规范 |
| 源 README | `musicdl/<源>/README.md` | 该源接口细节与已知坑 |
| 工具说明 | `scripts/*.js` 头部注释 | 用法注释自释，不另写文档 |

原则：根目录不堆散放文档；通用规范只写 AGENTS.md 一份，组内文档只做补充；过时内容随手修正或删除。
