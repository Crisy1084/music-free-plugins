/**
 * LX 音源探测:仅 boot,输出一行 JSON(存活 + 支持平台 + 音质)
 * 用法: node probe.js <LX脚本路径>
 */
"use strict";
process.on("unhandledRejection", () => {});
const fs = require("fs");
const runtime = require("./lx-runtime.js");

(async () => {
    const file = process.argv[2];
    const verdict = { file: require("path").basename(file), boot: "fail", sources: {}, ms: 0 };
    const t0 = Date.now();
    try {
        const scriptText = fs.readFileSync(file, "utf8");
        const lx = await runtime.boot(scriptText, { bootTimeout: 30000 });
        verdict.boot = "ok";
        verdict.name = lx.scriptInfo.name;
        verdict.version = lx.scriptInfo.version;
        for (const [k, v] of Object.entries(lx.sources)) {
            verdict.sources[k] = v.qualitys.join(",");
        }
    } catch (e) {
        verdict.error = String(e && e.message).slice(0, 120);
    }
    verdict.ms = Date.now() - t0;
    console.log(JSON.stringify(verdict));
    process.exit(0);
})();
