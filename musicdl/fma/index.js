const axios = require("axios");
const cheerio = require("cheerio");

/**
 * Free Music Archive 插件
 * 逻辑移植自 musicdl 的 FMAMusicClient (https://github.com/CharlesPikachu/musicdl)
 * 全 HTML 抓取：搜索结果在 .play-item 元素的 data-track-info JSON 属性里；
 * 播放走 playbackUrl 站内路由（302 到 files.freemusicarchive.org 的 mp3 直链）。
 * 站点无歌词；封面在搜索结果与曲目页中均不提供。
 */

const headers = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36",
  accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "accept-language": "zh-CN,zh;q=0.9,en;q=0.8",
  referer: "https://freemusicarchive.org/",
};

const PAGE_SIZE = 20;

/** "04:49" / "1:04:49" → 秒数（无则 0） */
function durationTextToSeconds(text) {
  const m = String(text || "").match(/(\d{1,2}:\d{2}(?::\d{2})?)/);
  if (!m) return 0;
  const parts = m[1].split(":").map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return parts[0] * 60 + parts[1];
}

/** 搜索结果 → MusicItem（携带 playbackUrl / 曲目页 url 备用） */
function formatMusicItem(data, el) {
  const albumText = el.find(".ptxt-album a").first().text();
  const durationText = el.find("span.inline-flex.items-center").first().text();
  const item = {
    id: String(data.id),
    title: data.title || "",
    artist: data.artistName || "未知歌手",
    album: albumText.replace(/\s+/g, " ").trim() || undefined,
    duration: durationTextToSeconds(durationText),
  };
  if (data.playbackUrl) item.playbackUrl = data.playbackUrl;
  if (data.url) item.trackPageUrl = data.url;
  if (data.fileUrl) item.fileUrl = data.fileUrl;
  return item;
}

/** 解析搜索结果页 HTML */
function parseSearchHtml(html) {
  const $ = cheerio.load(html);
  const data = [];
  $(".play-item[data-track-info]").each((i, el) => {
    const node = $(el);
    let info;
    try {
      // cheerio 的 attr() 已做 HTML 实体解码，可直接 JSON.parse
      info = JSON.parse(node.attr("data-track-info"));
    } catch (e) {
      return;
    }
    if (!info || !info.id) return;
    data.push(formatMusicItem(info, node));
  });
  return data;
}

/** 搜索 */
async function searchMusic(query, page) {
  const res = await axios.get("https://freemusicarchive.org/search/", {
    headers,
    params: { quicksearch: query, pageSize: PAGE_SIZE, page },
    timeout: 10000,
  });
  const data = parseSearchHtml(res.data);
  return { isEnd: data.length < PAGE_SIZE, data };
}

/**
 * 取音源：
 * 1. 搜索结果自带的 playbackUrl（站内路由，302 到 mp3 直链，播放器自动跟随跳转）
 * 2. 缺失时请求曲目页，从 data-track-info 里取 fileUrl / playbackUrl / downloadUrl
 *    （downloadUrl 匿名会跳登录页，仅作最后回退）
 */
async function getMediaSource(musicItem) {
  const candidates = [];
  if (musicItem.playbackUrl) candidates.push(musicItem.playbackUrl);
  if (musicItem.fileUrl) candidates.push(musicItem.fileUrl);
  if (musicItem.trackPageUrl) {
    try {
      const html = (
        await axios.get(musicItem.trackPageUrl, { headers, timeout: 10000 })
      ).data;
      const $ = cheerio.load(html);
      const node = $("[data-track-info]").first();
      if (node.length) {
        const info = JSON.parse(node.attr("data-track-info"));
        ["fileUrl", "playbackUrl", "downloadUrl"].forEach((k) => {
          if (info && info[k] && String(info[k]).startsWith("http")) {
            candidates.push(info[k]);
          }
        });
      }
    } catch (e) {
      // 曲目页失败时继续用已有候选
    }
  }
  const url = candidates.find((u) => String(u).startsWith("http"));
  if (!url) {
    throw new Error("Free Music Archive: 未取到播放地址");
  }
  return { url };
}

module.exports = {
  platform: "FMA",
  version: "0.0.1",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/fma/index.js",
  supportedSearchType: ["music"],
  search(query, page, type) {
    if (type === "music") {
      return searchMusic(query, page);
    }
    return { isEnd: true, data: [] };
  },
  getMediaSource,
};
