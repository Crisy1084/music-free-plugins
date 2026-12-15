/**
 * lx2musicfree 生成器
 * 每个存活「LX 源 × 平台」组合生成一个独立 MusicFree 插件:
 *   lx2musicfree/<源名>/<平台名>/index.js
 * 插件 = 内嵌 LX 脚本 + 内嵌 lx-runtime 桥 + 内嵌该平台官方搜索。
 *
 * 用法: node scripts/generate-lx.js <LX脚本> <源显示名> [平台列表逗号分隔,默认全5平台]
 */
"use strict";

const fs = require("fs");
const path = require("path");

const TOOLS = __dirname;                                    // 工具所在(scripts/)
const ROOT = path.join(__dirname, "..", "lx2musicfree");    // 生成插件输出根(lx2musicfree/<源>/<平台>/)
// 原始 LX 脚本按收录日期存档于 ../sources/lx-source-YYYYMMDD/

/* ===== 源名清理:@name / 文件名 -> 目录名(去版本、去装饰) ===== */
function cleanSourceName(rawName, fileName) {
    let name = rawName || "";
    if (!name) name = fileName.replace(/\.js$/i, "");
    name = name
        .replace(/\s*[（(]?[^（()）]*(公益|测试|聚合|多源|修复|二改)[^（()）]*[）)]?/g, "")
        .replace(/_.*$/, "")
        .replace(/\s*(v|V)?[\d][\w.]*.*$/, "")
        .replace(/(音源|洛雪兼容版|洛雪版|lx)$/i, "")
        .replace(/[_·\s]+$/, "")
        .trim();
    return name || fileName.replace(/\.js$/i, "");
}

/* ===== 音质映射:MusicFree -> LX 偏好链 ===== */
const QUALITY_CHAIN = {
    low: ["128k", "192k", "320k", "flac", "flac24bit", "hires"],
    standard: ["320k", "192k", "128k", "flac", "flac24bit", "hires"],
    high: ["flac", "flac24bit", "hires", "320k", "192k", "128k"],
    super: ["flac24bit", "hires", "master", "sky", "jymaster", "flac", "320k", "192k", "128k"],
};

function buildPlugin(opts) {
    const { scriptText, sourceName, lxName, lxVersion, lxAuthor, platformKey, platformName } = opts;
    const runtimeCode = fs
        .readFileSync(path.join(TOOLS, "lx-runtime.js"), "utf8")
        .replace(/^\/\*\*[\s\S]*?\*\/\r?\n/, "")
        .replace(/module\.exports = \{ boot: boot, EVENT_NAMES: EVENT_NAMES \};/,
            "return { boot: boot, EVENT_NAMES: EVENT_NAMES };")
        .replace('"use strict";\n\nvar axios', "var axios");
    const platformsCode = fs
        .readFileSync(path.join(TOOLS, "platforms.js"), "utf8")
        .replace(/^\/\*\*[\s\S]*?\*\/\r?\n"use strict";\r?\n\r?\n/, "")
        .replace(/module\.exports = \{ kw, kg, wy, mg, tx, toLxMusicInfo, PLATFORM_NAMES \};/,
            "return { kw, kg, wy, mg, tx, toLxMusicInfo, PLATFORM_NAMES };");

    return `/**
 * ${sourceName}-${platformName} v0.0.1
 * 由 lx2musicfree 生成:${new Date().toISOString().slice(0, 10)}
 * LX 音源:${lxName}${lxVersion ? " v" + lxVersion : ""}${lxAuthor ? " 作者:" + lxAuthor : ""}
 * 搜索:${platformName}官方接口;取源:LX 脚本(${sourceName})
 */
"use strict";

var LX_SCRIPT = ${JSON.stringify(scriptText)};

/* ===================== LX 运行时桥(内嵌) ===================== */
var LXRuntime = (function () {
${runtimeCode}
})();

/* ===================== 平台搜索(内嵌) ===================== */
var PlatformSearch = (function () {
${platformsCode}
})();

/* ===================== 插件主体 ===================== */

var QUALITY_CHAIN = ${JSON.stringify(QUALITY_CHAIN)};
var __lxBootPromise = null;

function ensureLx() {
    if (!__lxBootPromise) {
        __lxBootPromise = LXRuntime.boot(LX_SCRIPT, { bootTimeout: 45000, requestTimeout: 9000 });
        __lxBootPromise.catch(function (e) {
            console.warn("[${sourceName}-${platformName}] LX 音源初始化失败:", e && e.message);
        });
    }
    return __lxBootPromise;
}

module.exports = {
    platform: ${JSON.stringify(sourceName + "-" + platformName)},
    version: "0.0.1",
    author: "小趴菜",
    srcUrl: ${JSON.stringify(opts.srcUrl || "")},
    description: ${JSON.stringify(
        `${platformName} · LX 音源「${lxName}」移植(搜索=官方接口,取源=LX脚本)`
    )},
    supportedSearchType: ["music"],

    async search(query, page, type) {
        if (type !== "music") return { isEnd: true, data: [] };
        return PlatformSearch[${JSON.stringify(platformKey)}].searchMusic(query, page);
    },

    async getMediaSource(musicItem, quality) {
        const lx = await ensureLx();
        const supported = lx.getSupportedQualitys(${JSON.stringify(platformKey)});
        const chain = QUALITY_CHAIN[quality] || QUALITY_CHAIN.low;
        const lxQuality = chain.find((q) => supported.includes(q));
        if (!lxQuality) return null;
        const info = PlatformSearch.toLxMusicInfo(${JSON.stringify(platformKey)}, musicItem);
        const url = await lx.getMusicUrl(${JSON.stringify(platformKey)}, info, lxQuality);
        return {
            url,
            headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36" },
            maxAge: 600,
        };
    },
};
`;
}

module.exports = { buildPlugin, cleanSourceName, QUALITY_CHAIN };

/* 直接运行时:node generate.js <LX脚本> <源显示名> [平台列表] */
if (require.main === module) {
    const scriptPath = process.argv[2];
    const sourceName = process.argv[3] || cleanSourceName("", path.basename(scriptPath));
    const platformsArg = (process.argv[4] || "kw,kg,wy,mg,tx").split(",");
    const scriptText = fs.readFileSync(scriptPath, "utf8");

    // 解析 LX 脚本头注释
    const head = scriptText.slice(0, 2048);
    const meta = {};
    let m;
    const metaRe = /@(\w+)\s+([^\r\n*]+)/g;
    while ((m = metaRe.exec(head))) meta[m[1]] = m[2].trim();

    const PLATFORM_NAMES = { kw: "酷我音乐", kg: "酷狗音乐", wy: "网易云音乐", mg: "咪咕音乐", tx: "QQ音乐" };
    for (const key of platformsArg) {
        const platformName = PLATFORM_NAMES[key];
        if (!platformName) continue;
        const outDir = path.join(ROOT, sourceName, platformName);
        fs.mkdirSync(outDir, { recursive: true });
        const code = buildPlugin({
            scriptText,
            sourceName,
            lxName: meta.name || sourceName,
            lxVersion: meta.version || "",
            lxAuthor: meta.author || "",
            platformKey: key,
            platformName,
        });
        const out = path.join(outDir, "index.js");
        fs.writeFileSync(out, code);
        console.log("生成", out, (fs.statSync(out).size / 1024).toFixed(0) + "KB");
    }
}
