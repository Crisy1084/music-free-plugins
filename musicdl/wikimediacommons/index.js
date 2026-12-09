const axios = require("axios");
const he = require("he");

/**
 * Wikimedia Commons 插件（公有领域/自由许可音频素材）
 * 逻辑移植自 musicdl 的 WikimediaCommonsMusicClient (https://github.com/CharlesPikachu/musicdl)
 * MediaWiki 公开 API，搜索结果的 imageinfo.url 即音频直链，无需登录
 */

const pageSize = 20;
const headers = {
  accept: "application/json",
  referer: "https://commons.wikimedia.org/",
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36",
};
const apiBase = "https://commons.wikimedia.org/w/api.php";

/** 不可播放的音频扩展名（midi 等） */
const excludedExts = [".mid", ".midi", ".mod", ".xm", ".s3m", ".it"];

function stripHtml(str) {
  if (!str) return undefined;
  return he.decode(String(str).replace(/<[^>]+>/g, "")).trim() || undefined;
}

function extractMeta(imageInfo) {
  const meta = {};
  for (const [key, value] of Object.entries(imageInfo?.extmetadata || {})) {
    meta[key] = value?.value ?? "";
  }
  return meta;
}

function formatMusicItem(page) {
  const info = page.imageinfo?.[0];
  if (!info?.url) return undefined;
  const ext = (info.url.split("?")[0].match(/\.(.+)$/)?.[1] || "").toLowerCase();
  if (excludedExts.includes(`.${ext}`)) return undefined;
  const meta = extractMeta(info);
  const title =
    stripHtml(meta.ObjectName) ||
    stripHtml(meta.ImageDescription) ||
    String(page.title || "").replace(/^File:/, "");
  const artist =
    stripHtml(meta.Artist) ||
    stripHtml(meta.Credit) ||
    stripHtml(meta.Author) ||
    stripHtml(meta.Attribution) ||
    "Wikimedia Commons";
  return {
    id: String(page.pageid),
    title: title.replace(/\.[^.]+$/, ""),
    artist,
    album: stripHtml(meta.Collection) || "Wikimedia Commons",
    artwork: info.thumburl,
    duration: Math.round(Number(info.duration) || 0),
    mime: info.mime,
    description: stripHtml(meta.ImageDescription),
    url: info.url, // 直链，未实现 getMediaSource 时也可直接播放
    license: stripHtml(meta.LicenseShortName),
  };
}

async function searchMusic(query, page) {
  const res = (
    await axios.get(apiBase, {
      headers,
      params: {
        action: "query",
        generator: "search",
        gsrsearch: `${query} filetype:audio`,
        gsrnamespace: 6,
        gsrlimit: pageSize,
        gsroffset: (page - 1) * pageSize,
        prop: "imageinfo",
        iiprop: "url|size|mime|extmetadata",
        iiurlwidth: 500,
        format: "json",
        formatversion: 2,
      },
      timeout: 10000,
    })
  ).data;
  const pages = res.query?.pages || [];
  const data = pages.map(formatMusicItem).filter(Boolean);
  const total = res.query?.searchinfo?.totalhits ?? 0;
  return {
    isEnd: (page - 1) * pageSize + data.length >= total || pages.length < pageSize,
    data,
  };
}

/** 播放直链永久有效 */
async function getMediaSource(musicItem, quality) {
  return { url: musicItem.url, maxAge: -1 };
}

module.exports = {
  platform: "维基共享",
  version: "0.0.2",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/wikimediacommons/index.js",
  supportedSearchType: ["music"],
  search(query, page, type) {
    if (type === "music") {
      return searchMusic(query, page);
    }
    return { isEnd: true, data: [] };
  },
  getMediaSource,
};
