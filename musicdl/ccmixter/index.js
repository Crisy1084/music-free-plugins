const axios = require("axios");
const { load } = require("cheerio");

/**
 * ccMixter 插件（CC 混音音乐社区）
 * 逻辑移植自 musicdl 的 CCMixterMusicClient (https://github.com/CharlesPikachu/musicdl)
 * 搜索返回 XSPF XML，location 即音频直链（请求需带 UA/referer，否则 403）
 * 注意：XSPF 的 <duration> 字段实际是文件字节数（非标准），时长需走 info 接口补齐
 */

const pageSize = 20;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36";
const headers = {
  accept: "application/xspf+xml, application/xml, text/xml, */*",
  referer: "https://ccmixter.org/",
  "user-agent": UA,
};
const apiBase = "https://ccmixter.org/api/query";

function parseXspf(xmlText) {
  const $ = load(xmlText, { xmlMode: true });
  const tracks = [];
  $("track").each((_, el) => {
    const track = $(el);
    const location = track.find("location").first().text().trim();
    if (!location.startsWith("http")) return;
    tracks.push({
      id: track.find("identifier").first().text().trim() || location,
      title: track.find("title").first().text().trim(),
      artist: track.find("creator").first().text().trim() || "未知歌手",
      album: track.find("album").first().text().trim() || undefined,
      artwork: track.find("image").first().text().trim() || undefined,
      duration: 0, // XSPF duration 是字节数，不可用；播放后由 getMusicInfo 补全
      description: track.find("annotation").first().text().trim() || undefined,
      url: location,
    });
  });
  return tracks;
}

async function searchMusic(query, page) {
  const res = (
    await axios.get(apiBase, {
      headers,
      params: {
        f: "xspf",
        t: "search_uploads",
        search_type: "any",
        search: query,
        limit: pageSize,
        offset: (page - 1) * pageSize,
      },
      timeout: 10000,
    })
  ).data;
  const data = parseXspf(res);
  return { isEnd: data.length < pageSize, data };
}

/** 播放后补时长：dataview=info 的 files[].file_format_info.ps 为 "mm:ss"（ids 多值只返回一个，故单曲取） */
async function getMusicInfo(musicItem) {
  try {
    const infos = (
      await axios.get(apiBase, {
        headers,
        params: { f: "json", dataview: "info", ids: musicItem.id },
        timeout: 10000,
      })
    ).data;
    const ps = (infos?.[0]?.files || []).find(
      (f) => f?.file_format_info?.ps
    )?.file_format_info?.ps;
    if (typeof ps === "string" && ps.includes(":")) {
      const seconds = ps
        .split(":")
        .map(Number)
        .reduce((acc, n) => acc * 60 + n, 0);
      if (seconds > 0) return { duration: seconds };
    }
  } catch (e) {
    // 补时长失败忽略
  }
  return null;
}

/** 播放直链（需带 UA/referer） */
async function getMediaSource(musicItem, quality) {
  return {
    url: musicItem.url,
    headers: { "user-agent": UA, referer: "https://ccmixter.org/" },
    maxAge: -1,
  };
}

module.exports = {
  platform: "ccMixter",
  version: "0.0.2",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/ccmixter/index.js",
  supportedSearchType: ["music"],
  search(query, page, type) {
    if (type === "music") {
      return searchMusic(query, page);
    }
    return { isEnd: true, data: [] };
  },
  getMediaSource,
  getMusicInfo,
};
