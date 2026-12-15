/**
 * lx-runtime 本地验证 harness
 * 用法: node test-lx.js <LX脚本路径> [搜索关键词] [平台]
 * 流程: 桥接启动脚本 -> 打印 inited 源信息 -> 酷我搜索拿真实 rid -> 取 URL -> 验证可访问
 */
"use strict";
global.env = { os: "android", appVersion: "1.0.0", lang: "zh-CN", getUserVariables: () => ({}) };
global.LX_DEBUG = 1;
// LX 脚本内部常有未捕获的异步错误(如初始化接口挂了直接 throw),Node 会因此崩进程;
// 转成警告,让 harness 继续跑完(插件端 Hermes 只告警不崩,行为一致)
process.on("unhandledRejection", (e) => {
    console.warn("[unhandled]", e && (e.message || e));
});

const path = require("path");
const fs = require("fs");
const runtime = require("./lx-runtime.js");

(async () => {
    const scriptPath = process.argv[2];
    const keyword = process.argv[3] || "晴天 周杰伦";
    const platform = process.argv[4] || "kw";
    const scriptText = fs.readFileSync(scriptPath, "utf8");

    console.log("=== 启动 LX 音源:", path.basename(scriptPath));
    const t0 = Date.now();
    const lx = await runtime.boot(scriptText);
    console.log("初始化成功(" + (Date.now() - t0) + "ms)");
    console.log(
        "脚本信息:",
        JSON.stringify({ name: lx.scriptInfo.name, version: lx.scriptInfo.version, author: lx.scriptInfo.author })
    );
    console.log("支持的源:", JSON.stringify(lx.sources));
    if (lx.updateAlert) console.log("更新提示:", lx.updateAlert);

    const axios = require("axios");
    const res = (
        await axios.get("http://search.kuwo.cn/r.s", {
            params: {
                all: keyword, ft: "music", itemset: "web_2013", client: "kt",
                pn: 0, rn: 5, rformat: "json", encoding: "utf8", pcjson: 1,
            },
        })
    ).data;
    const item = res.abslist[0];
    const songmid = item.MUSICRID.replace("MUSIC_", "");
    console.log("测试歌曲:", item.NAME, "-", item.ARTIST, " rid:", songmid);

    if (!lx.isSourceSupported(platform)) {
        console.log("该源不支持平台", platform, " 仅支持:", Object.keys(lx.sources));
        return;
    }
    const supportedQ = lx.getSupportedQualitys(platform);
    console.log("该源", platform, "支持音质:", supportedQ);
    const quality = supportedQ[0] || "128k";

    const t1 = Date.now();
    const url = await lx.getMusicUrl(platform, { songmid, name: item.NAME, singer: item.ARTIST }, quality);
    console.log("取到 URL(" + (Date.now() - t1) + "ms):", url.slice(0, 140));

    try {
        const head = await axios.get(url, {
            headers: { Range: "bytes=0-1023" },
            timeout: 10000,
            maxRedirects: 5,
        });
        console.log(
            "URL 可访问: HTTP", head.status,
            "content-type:", head.headers["content-type"],
            "range:", head.headers["content-range"] || head.headers["content-length"]
        );
    } catch (e) {
        const r = e.response;
        console.log("URL 访问结果:", r ? "HTTP " + r.status + " " + r.headers["content-type"] : e.message);
    }
})().catch((e) => {
    console.error("测试失败:", (e && e.stack) || e);
    process.exit(1);
});
