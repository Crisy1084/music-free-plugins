/**
 * 收官脚本:基于矩阵测试结果批量生成插件 + README + plugins-lx.json
 * 用法: node finalize.js            (读取 /tmp/lx_matrix_result.txt)
 *       node finalize.js --all     (忽略矩阵结果,为 boot 成功的源全部生成)
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { buildPlugin, cleanSourceName } = require("./generate-lx.js");

const LX_DIR = "/Users/crisy/Downloads/2026年12月13日"; // 上一批 LX 脚本来源;新一轮批量收官时改成新批次目录
const MATRIX_FILE = "/tmp/lx_matrix_result.txt";
const ARCHIVE_DATE = new Date().toISOString().slice(0, 10).replace(/-/g, "");
const ROOT = path.join(__dirname, "..", "lx2musicfree"); // 生成插件输出根
const SRC_STORE = path.join(__dirname, "..", "sources", `lx-source-${ARCHIVE_DATE}`); // 原始脚本按日存档
const REPO_RAW = "https://github.com/Crisy1084/music-free-plugins/raw/release/lx2musicfree";

const PLATFORM_NAMES = { kw: "酷我音乐", kg: "酷狗音乐", wy: "网易云音乐", mg: "咪咕音乐", tx: "QQ音乐" };
const CORE = ["kw", "kg", "wy", "mg", "tx"];

// 源显示名映射(目录名 / 插件 platform 前缀)
const SOURCE_NAMES = {
    "椰子音源 春·清明.js": "椰子音源",
    "星尘音源 V1.1.0.js": "星尘音源",
    "轻量音源_（四平台多源并行）v2.1.0.js": "轻量音源",
    "HelloWorld v260925.js": "HelloWorld",
    "HYWmusic_公益版-lx_v1.3.2.js": "HYWmusic公益版",
    "HYWmusic_beta_公益测试 v0.74.0.js": "HYWmusic测试版",
    "K×H测试 v1.7.17.js": "K×H音源",
    "Hei Music v2.2.2-261031-fix.js": "HeiMusic",
    "fish-music1.9.0.js": "Fish音乐",
    "Fish.js": "Fish音乐",
    "aya模板_v1.0.2.js": "Aya模板",
    "杰翔聚合音源V2.3.0.js": "杰翔聚合音源",
    "栖弦Dev1.1.2蛊.js": "栖弦音源",
    "安妮独家音源 v7.01 洛雪兼容版.js": "安妮独家音源",
    "长青SVIP音源(二改修复版) v1.2.0.js": "长青SVIP音源",
    "lx-玉宁熙-Pro v1.2.2 (1).js": "玉宁熙Pro",
    "v2.3.4.js": "墨澜聚合音源",
    "xinghai-music-sourcev3.2.23.js": "星海音乐源",
    "lx-animemusic.js": "次惜Animemusic",
    "屿溪-终章  v 0.0.0.js": "屿溪终章",
    "野花音源.js": "野花音源",
    "野草音源.js": "野草音源",
};

function main() {
    const forceAll = process.argv.includes("--all");
    // 1. 解析矩阵结果
    const results = {}; // file -> platform -> {ok, quality}
    if (fs.existsSync(MATRIX_FILE)) {
        for (const line of fs.readFileSync(MATRIX_FILE, "utf8").split("\n")) {
            let r;
            try { r = JSON.parse(line); } catch { continue; }
            if (!r || !r.file || !r.platform) continue;
            const slot = (results[r.file] = results[r.file] || {})[r.platform] =
                results[r.file]?.[r.platform] || {};
            if (r.stage === "url" && r.ok) {
                slot.ok = true;
                if (!slot.quality || r.quality === "flac24bit") slot.quality = r.quality;
            } else if (r.ok === false && r.stage !== "url") {
                slot.ok = slot.ok || false;
                slot.error = r.error || r.stage;
            } else if (r.stage === "url" && !r.ok) {
                slot.urlBad = true;
            }
        }
    }

    // 2. 逐源生成(fish-music1.9.0.js 与 Fish.js 为同一文件,MD5 去重只保留一份)
    const manifest = [];
    const deadCombos = [];
    const seenContent = new Set();
    fs.mkdirSync(SRC_STORE, { recursive: true });

    for (const [fileName, sourceName] of Object.entries(SOURCE_NAMES)) {
        const scriptPath = path.join(LX_DIR, fileName);
        if (!fs.existsSync(scriptPath)) {
            console.log("跳过(文件不存在):", fileName);
            continue;
        }
        const scriptText = fs.readFileSync(scriptPath, "utf8");
        const crypto = require("crypto");
        const md5 = crypto.createHash("md5").update(scriptText).digest("hex");
        if (seenContent.has(md5)) {
            console.log("跳过(重复内容):", fileName);
            continue;
        }
        seenContent.add(md5);

        // 存档原始脚本(按日目录平铺)
        fs.mkdirSync(SRC_STORE, { recursive: true });
        fs.copyFileSync(scriptPath, path.join(SRC_STORE, fileName));

        // 解析 LX 元信息
        const head = scriptText.slice(0, 2048);
        const meta = {};
        let m;
        const metaRe = /@(\w+)\s+([^\r\n*]+)/g;
        while ((m = metaRe.exec(head))) meta[m[1]] = m[2].trim();

        const platResults = results[fileName] || {};
        const combos = [];
        for (const key of CORE) {
            const slot = platResults[key];
            if (forceAll) { combos.push(key); continue; }
            if (slot && slot.ok) combos.push(key);
            else if (slot && !slot.ok && !slot.urlBad) deadCombos.push(`${sourceName}/${PLATFORM_NAMES[key]}: ${slot.error || "不可用"}`);
        }
        if (!combos.length) {
            console.log("❌ 全平台失败,不生成:", sourceName);
            continue;
        }

        // 生成各平台插件
        for (const key of combos) {
            const platformName = PLATFORM_NAMES[key];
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
                srcUrl: `${REPO_RAW}/${encodeURIComponent(sourceName)}/${encodeURIComponent(platformName)}/index.js`,
            });
            fs.writeFileSync(path.join(outDir, "index.js"), code);
            manifest.push({
                name: `${sourceName}-${platformName}`,
                url: `${REPO_RAW}/${encodeURIComponent(sourceName)}/${encodeURIComponent(platformName)}/index.js`,
                version: "0.0.1",
                _dir: `${sourceName}/${platformName}/index.js`,
                _verifiedQuality: platResults[key]?.quality || "",
            });
        }

        // 每源 README
        const tested = combos.map((k) => {
            const q = platResults[k]?.quality;
            return `- ${PLATFORM_NAMES[k]}${q ? "(实测音质 " + (q === "flac24bit" ? "flac24bit/更高" : q) + ")" : ""}`;
        });
        fs.writeFileSync(
            path.join(ROOT, sourceName, "readme.md"),
            `# ${sourceName}

> LX 音源「${meta.name || sourceName}」移植(${meta.version ? "v" + meta.version + " " : ""}作者 ${meta.author || "未知"})。
> 原始脚本存档:\`sources/lx-source-${ARCHIVE_DATE}/${fileName}\`;由 lx2musicfree 生成,搜索=平台官方接口,取源=LX 脚本。

## 实测可用平台(${new Date().toISOString().slice(0, 10)})

${tested.join("\n")}

## 使用

安装「${sourceName}-xxx」插件后,在 MusicFree 搜索歌曲并选择该来源播放即可。
音质映射:low→128k / standard→320k / high→flac / super→flac24bit(按源实际支持自动回退)。
`
        );
        console.log(`✅ ${sourceName}: ${combos.length} 个平台插件(${combos.map((k) => PLATFORM_NAMES[k]).join("、")})`);
    }

    // 3. 注册清单
    const manifestPath = path.join(ROOT, "plugins-lx.json");
    fs.writeFileSync(
        manifestPath,
        JSON.stringify(
            {
                plugins: manifest.map(({ name, url, version }) => ({ name, url, version })),
            },
            null,
            2
        ) + "\n"
    );
    console.log("\n共生成", manifest.length, "个插件,清单:", manifestPath);
    if (deadCombos.length) {
        console.log("\n已剔除的死亡组合:");
        for (const d of deadCombos) console.log("  -", d);
    }
}

main();
