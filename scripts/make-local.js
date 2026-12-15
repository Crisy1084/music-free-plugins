/**
 * 生成本地调试清单 plugins-local.json(机动组,gitignored 不入库)
 *
 * 条目 url 为本仓库内插件文件的本地绝对路径,配合 MusicFree「安装插件 → 本地安装」
 * 选择本文件批量装载。注意:条目是本地路径而非 http,要求 App 支持本地路径安装;
 * 若所用 App 版本仅支持 http,可临时用 `npx http-server .` 起服务并手动替换前缀。
 *
 * 用法:
 *   node scripts/make-local.js                 # 默认仅五大主线(QQ/酷狗/酷我/网易云/咪咕)
 *   node scripts/make-local.js --all           # 全部四组
 *   node scripts/make-local.js --dist          # dist 全部
 *   node scripts/make-local.js --lx            # LX 桥接全部
 *   node scripts/make-local.js --lx 椰子音源 安妮独家音源   # LX 指定源
 *   node scripts/make-local.js --md kuwo --tp 歌曲宝      # musicdl / thirdPlugin 按清单名
 * 参数可任意组合。
 */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const GH = "https://github.com/Crisy1084/music-free-plugins/raw/release/";

// 发布单元 = 目录 + 同目录清单
const REGISTRIES = [
    "plugins.json",
    "thirdPlugin/plugins-more.json",
    "musicdl/plugins-musicdl.json",
    "lx2musicfree/plugins-lx.json",
];

function groupOf(repoPath) {
    if (repoPath.startsWith("dist/")) return "dist";
    if (repoPath.startsWith("thirdPlugin/")) return "tp";
    if (repoPath.startsWith("musicdl/")) return "md";
    if (repoPath.startsWith("lx2musicfree/")) return "lx";
    return "?";
}

// 加载四份清单,展开为 {name, version, repoPath, group}
const all = [];
for (const r of REGISTRIES) {
    const p = path.join(ROOT, r);
    if (!fs.existsSync(p)) { console.log(`跳过(清单不存在): ${r}`); continue; }
    for (const e of JSON.parse(fs.readFileSync(p, "utf8")).plugins || []) {
        const repoPath = decodeURIComponent(e.url.replace(GH, ""));
        all.push({ name: e.name, version: e.version, repoPath, group: groupOf(repoPath) });
    }
}

/* ---- 参数解析 ---- */
const argv = process.argv.slice(2);
const wantAll = argv.includes("--all");
const take = (flag) => {
    const i = argv.indexOf(flag);
    if (i === -1) return null;
    const rest = [];
    for (let j = i + 1; j < argv.length && !argv[j].startsWith("--"); j++) rest.push(argv[j]);
    return rest; // 空数组 = 该组全选
};
const wantDist = argv.includes("--dist") || wantAll;
const wantLx = take("--lx");
const wantMd = take("--md");
const wantTp = take("--tp");

let picked = [];
// 主线五大永远在机动组内(插件名与 plugins.json 现值一致)
const MAIN = ["QQ音乐", "酷狗", "酷我", "网易云", "咪咕"];
picked.push(...all.filter(e => e.group === "dist" && MAIN.includes(e.name)));

if (wantDist) picked.push(...all.filter(e => e.group === "dist" && !MAIN.includes(e.name)));
if (wantLx) picked.push(...all.filter(e => e.group === "lx" &&
    (wantLx.length === 0 || wantLx.some(n => e.name.startsWith(`${n}-`)))));
if (wantMd) picked.push(...all.filter(e => e.group === "md" &&
    (wantMd.length === 0 || wantMd.includes(e.name))));
if (wantTp) picked.push(...all.filter(e => e.group === "tp" &&
    (wantTp.length === 0 || wantTp.includes(e.name))));

// 去重(按 name),保持顺序
const seen = new Set();
picked = picked.filter(e => !seen.has(e.name) && seen.add(e.name));

/* ---- 校验文件存在并产出 ---- */
let missing = 0;
const plugins = [];
for (const e of picked) {
    const abs = path.join(ROOT, e.repoPath);
    if (!fs.existsSync(abs)) { console.log(`⚠ 文件不存在,跳过: ${e.name} → ${e.repoPath}`); missing++; continue; }
    plugins.push({ name: e.name, url: abs, version: e.version });
}
fs.writeFileSync(path.join(ROOT, "plugins-local.json"), JSON.stringify({ plugins }, null, 2));
console.log(`\n生成 plugins-local.json: ${plugins.length} 条(缺文件跳过 ${missing})`);
console.log(`导入: MusicFree 安装插件 → 本地安装 → 选择 plugins-local.json`);
console.log(`条目为本地绝对路径,需 App 支持本地路径安装;仅支持 http 的版本可 npx http-server . 后手动替换前缀`);
