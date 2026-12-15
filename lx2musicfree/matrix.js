/**
 * 矩阵测试:每个 LX 源 × 5 平台,实际取 URL 并验证可访问性。
 * 用法: node matrix.js <LX脚本路径> [关键词]
 * 输出: 每个组合一行 JSON { file, platform, quality, ok, url_ok, ... }
 */
"use strict";
process.on("unhandledRejection", () => {});
const fs = require("fs");
const path = require("path");
const axios = require("axios");
const runtime = require("./lx-runtime.js");
const platforms = require("./platforms.js");

const KEYWORD = process.argv[3] || "晴天 周杰伦";
const TEST_QUALITIES = ["flac24bit", "flac", "320k", "128k"];
const CORE = ["kw", "kg", "wy", "mg", "tx"];

async function verifyUrl(url) {
    try {
        const res = await axios.get(url, {
            headers: { Range: "bytes=0-1023", "User-Agent": "Mozilla/5.0" },
            timeout: 12000,
            maxRedirects: 5,
            validateStatus: () => true,
        });
        return res.status >= 200 && res.status < 400;
    } catch (e) {
        return false;
    }
}

(async () => {
    const file = process.argv[2];
    const base = path.basename(file);
    const rows = [];

    // 1. 平台搜索(每平台一次,结果供所有源复用不了——本进程内源用)
    const searchResults = {};
    for (const p of CORE) {
        try {
            const r = await platforms[p].searchMusic(KEYWORD, 1);
            searchResults[p] = r.data[0] || null;
        } catch (e) {
            searchResults[p] = null;
        }
        if (!searchResults[p]) rows.push({ file: base, platform: p, stage: "search", ok: false, error: "搜索失败" });
    }

    // 2. boot 该源
    let lx = null;
    try {
        lx = await runtime.boot(fs.readFileSync(file, "utf8"), { bootTimeout: 40000 });
    } catch (e) {
        for (const p of CORE) rows.push({ file: base, platform: p, stage: "boot", ok: false, error: String(e.message).slice(0, 80) });
        for (const r of rows) console.log(JSON.stringify(r));
        process.exit(0);
    }

    // 3. 逐平台取 URL(源声明支持且搜索有结果的)
    for (const p of CORE) {
        if (!searchResults[p]) continue;
        const qualitys = lx.getSupportedQualitys(p);
        if (!qualitys.length) {
            rows.push({ file: base, platform: p, stage: "declare", ok: false, error: "源未声明支持" });
            continue;
        }
        // 优先测高音质,失败再依次降级,记录实际可用的音质
        const tryList = TEST_QUALITIES.filter((q) => qualitys.includes(q));
        const queue = tryList.length ? tryList : [qualitys[0]];
        let done = false;
        for (const q of queue) {
            const t0 = Date.now();
            try {
                const musicInfo = platforms.toLxMusicInfo(p, searchResults[p]);
                const url = await lx.getMusicUrl(p, musicInfo, q);
                const urlOk = await verifyUrl(url);
                rows.push({
                    file: base,
                    platform: p,
                    quality: q,
                    ok: urlOk,
                    stage: "url",
                    ms: Date.now() - t0,
                    host: (url || "").slice(0, 60),
                });
                done = true;
                if (urlOk) break; // 高音质可用即停;不可用则继续降级
            } catch (e) {
                rows.push({ file: base, platform: p, quality: q, ok: false, stage: "get", error: String(e.message).slice(0, 80) });
            }
        }
        if (!done) rows.push({ file: base, platform: p, stage: "all", ok: false, error: "全部音质失败" });
    }

    for (const r of rows) console.log(JSON.stringify(r));
    process.exit(0);
})();
