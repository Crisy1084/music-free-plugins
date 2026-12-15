/**
 * 生成插件的端到端测试:模拟 MusicFree 安卓端加载方式(严格模式、注入 env)
 * 用法: node test-plugin.js <生成的插件路径> [关键词] [音质]
 */
"use strict";

// 模拟安卓端全局 env(MusicFree 注入)
global.env = {
    os: "android",
    appVersion: "1.0.0",
    lang: "zh-CN",
    getUserVariables: () => ({}),
};


const keyword = process.argv[3] || "晴天 周杰伦";
const quality = process.argv[4] || "super";

(async () => {
    const pluginPath = require("path").resolve(process.cwd(), process.argv[2]);
    console.log("=== 测试插件:", pluginPath);
    const plugin = require(pluginPath);
    console.log(
        "platform:", plugin.platform,
        "| version:", plugin.version,
        "| searchTypes:", plugin.supportedSearchType.join(",")
    );

    const t0 = Date.now();
    const searchRes = await plugin.search(keyword, 1, "music");
    console.log("搜索:", searchRes.data.length, "条 isEnd=" + searchRes.isEnd);
    if (!searchRes.data.length) throw new Error("搜索无结果");
    const item = searchRes.data[0];
    console.log("第一首:", item.title, "-", item.artist, "id:", item.id);

    const t1 = Date.now();
    const source = await plugin.getMediaSource(item, quality);
    console.log("getMediaSource(" + quality + ") 耗时", Date.now() - t1, "ms");
    if (!source) {
        console.log("返回 null(该音质不存在)");
        return;
    }
    console.log("URL:", source.url.slice(0, 120));
    console.log("headers:", JSON.stringify(source.headers));

    const axios = require("axios");
    const res = await axios.get(source.url, {
        headers: { ...source.headers, Range: "bytes=0-1023" },
        timeout: 12000,
        maxRedirects: 5,
        validateStatus: () => true,
    });
    console.log("URL 验证: HTTP", res.status, res.headers["content-type"], "总耗时", Date.now() - t0, "ms");
    if (!(res.status >= 200 && res.status < 400)) throw new Error("URL 不可访问");
    console.log("✅ 插件端到端测试通过");
})().catch((e) => {
    console.error("❌ 测试失败:", (e && e.stack) || e);
    process.exit(1);
});
