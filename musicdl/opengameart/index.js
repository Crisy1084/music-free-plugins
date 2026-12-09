const axios = require("axios");
const cheerio = require("cheerio");

/**
 * OpenGameArt.org 插件
 * 逻辑移植自 musicdl 的 OpenGameArtMusicClient (https://github.com/CharlesPikachu/musicdl)
 * 全站为 CC 授权的游戏素材：搜索"音乐类"作品页（双跳 HTML 抓取），
 * 从作品页抽取 /sites/default/files/ 下的音频直链播放。
 * 无歌词；时长信息站点不提供（填 0）。
 */

const BASE_URL = "https://opengameart.org";
const headers = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36",
};

const PAGE_SIZE = 24;

/** 音频扩展名评分（越大越优先；跳过 mid/mod 等追踪器格式） */
const EXT_SCORE = {
  ".ogg": 80,
  ".oga": 80,
  ".opus": 79,
  ".mp3": 78,
  ".wav": 76,
  ".flac": 75,
  ".m4a": 72,
  ".aac": 70,
};
const AUDIO_EXTS = new Set(Object.keys(EXT_SCORE));
/** Drupal 音频预览转码文件（xxx.ogg.mp3 等）质量存疑，降权 */
const TRANSCODE_RE = /\.(ogg|oga|mp3|mp4|wav|flac)\.(mp3|ogg|oga)$/i;

function normalizeText(text) {
  return String(text || "").replace(/\s+/g, " ").trim();
}

function fileExt(url) {
  const path = String(url).split("?")[0];
  const name = decodeURIComponent(path.substring(path.lastIndexOf("/") + 1));
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : name.slice(dot).toLowerCase();
}

function fileName(url) {
  const path = String(url).split("?")[0];
  return decodeURIComponent(path.substring(path.lastIndexOf("/") + 1));
}

/** 从作品页 HTML 抽取所有候选音频直链（/sites/default/files/ 下，排除样式裁剪图） */
function extractAudioUrls(html, pageUrl) {
  const $ = cheerio.load(html);
  const urls = new Set();
  $("a[href]").each((i, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    const abs = new URL(href, pageUrl).toString();
    if (abs.includes("/sites/default/files/") && !abs.includes("/styles/")) {
      urls.add(abs);
    }
  });
  // 正文里内嵌的文件地址
  const re = /https?:\/\/[^"'\s<>]+\/sites\/default\/files\/[^"'\s<>]+/g;
  let m;
  while ((m = re.exec(String(html))) !== null) {
    if (!m[0].includes("/styles/")) urls.add(m[0]);
  }
  return [...urls].filter((u) => AUDIO_EXTS.has(fileExt(u)));
}

/** 按扩展名评分挑最优音频 */
function pickBestAudio(urls) {
  let best = null;
  let bestScore = -Infinity;
  for (const url of urls) {
    const ext = fileExt(url);
    let score = EXT_SCORE[ext] || 0;
    if (TRANSCODE_RE.test(fileName(url))) score -= 50;
    if (score > bestScore) {
      bestScore = score;
      best = url;
    }
  }
  return best;
}

/** 拉取并解析作品页：作者、封面、音频直链 */
async function fetchContentPage(pagePath) {
  const pageUrl = pagePath.startsWith("http") ? pagePath : BASE_URL + pagePath;
  const html = (
    await axios.get(pageUrl, { headers, timeout: 10000 })
  ).data;
  const $ = cheerio.load(html);
  const author = normalizeText(
    $(".field-name-author-submitter .username").first().text()
    || ($(".field-name-author-submitter").first().text() || "").replace(/^Author:\s*/, "")
  );
  const artwork = $("meta[property='og:image']").attr("content") || undefined;
  const title = normalizeText(
    $(".field-name-title").first().text()
    || $("meta[property='og:title']").attr("content")
    || ""
  );
  const audioUrls = extractAudioUrls(html, pageUrl);
  const best = pickBestAudio(audioUrls);
  return { pageUrl, title, author, artwork, audioUrl: best };
}

/** 搜索结果 → MusicItem（id 用作品页路径，后续方法据此再抓作品页） */
function formatMusicItem(title, pagePath) {
  return {
    id: pagePath,
    title,
    artist: "OpenGameArt.org",
    duration: 0,
  };
}

/** 搜索（解析"Search Art"标题与"Pages"标题之间的 /content/ 链接） */
async function searchMusic(query, page) {
  const res = await axios.get(`${BASE_URL}/art-search-advanced`, {
    headers,
    params: {
      keys: query,
      "field_art_type_tid[0]": 12, // 12 = 音乐类作品
      items_per_page: PAGE_SIZE,
      page: page - 1, // 站点分页从 0 开始
    },
    timeout: 10000,
  });
  const html = res.data;
  const $ = cheerio.load(html);
  const norm = (t) => normalizeText(t).toLowerCase();
  const all = $.root().find("*").toArray();
  let startIdx = all.findIndex(
    (el) => /^(h1|h2|h3)$/.test((el.tagName || "").toLowerCase()) && norm($(el).text()) === "search art"
  );
  if (startIdx < 0) startIdx = -1;
  const stopHeadings = new Set(["pages", "chat with us!", "active forum topics - (view more)"]);
  const skipTitles = new Set(["image", "preview", "first", "previous", "next", "last", "log in", "register", "read more"]);
  const seen = new Set();
  const data = [];
  for (let i = startIdx + 1; i < all.length; i++) {
    const el = all[i];
    const tag = (el.tagName || "").toLowerCase();
    if (/^(h1|h2|h3)$/.test(tag) && stopHeadings.has(norm($(el).text()))) break;
    if (tag !== "a") continue;
    const href = $(el).attr("href");
    if (!href) continue;
    const title = normalizeText($(el).text());
    if (!title || skipTitles.has(title.toLowerCase())) continue;
    let pathname;
    try {
      const parsed = new URL(href, BASE_URL);
      if (parsed.hostname !== "opengameart.org" || !parsed.pathname.startsWith("/content/")) continue;
      if (parsed.pathname === "/content/faq") continue;
      pathname = parsed.pathname;
    } catch (e) {
      continue;
    }
    if (seen.has(pathname)) continue;
    seen.add(pathname);
    data.push(formatMusicItem(title, pathname));
  }
  const hasPagerNext = $(".pager-next").length > 0;
  return { isEnd: data.length < PAGE_SIZE || !hasPagerNext, data };
}

/** 取音源（音频直链，无需额外请求头） */
async function getMediaSource(musicItem) {
  const info = await fetchContentPage(musicItem.id);
  if (!info.audioUrl) {
    throw new Error("OpenGameArt: 该作品页没有可直接播放的音频文件");
  }
  return { url: info.audioUrl };
}

/** 播放时补全作者与封面 */
async function getMusicInfo(musicItem) {
  const info = await fetchContentPage(musicItem.id);
  const partial = {};
  if (info.author) partial.artist = info.author;
  if (info.artwork) partial.artwork = info.artwork;
  return partial;
}

/** 通过作品页链接导入单曲，如 https://opengameart.org/content/xxx */
async function importMusicItem(urlLike) {
  const text = String(urlLike || "").trim();
  const match = text.match(/opengameart\.org(\/content\/[A-Za-z0-9._~-]+)/i);
  if (!match) throw new Error("无法识别的 OpenGameArt 作品链接");
  const info = await fetchContentPage(match[1]);
  if (!info.audioUrl) throw new Error("OpenGameArt: 该作品页没有可直接播放的音频文件");
  const title = normalizeText(
    (info.title || decodeURIComponent(match[1].split("/").pop()).replace(/[-_]+/g, " "))
      .replace(/\s*\|\s*OpenGameArt\.org\s*$/i, "")
  );
  const item = formatMusicItem(title, match[1]);
  if (info.author) item.artist = info.author;
  if (info.artwork) item.artwork = info.artwork;
  return item;
}

module.exports = {
  platform: "OpenGameArt",
  version: "0.0.1",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/opengameart/index.js",
  supportedSearchType: ["music"],
  search(query, page, type) {
    if (type === "music") {
      return searchMusic(query, page);
    }
    return { isEnd: true, data: [] };
  },
  getMediaSource,
  getMusicInfo,
  importMusicItem,
};
