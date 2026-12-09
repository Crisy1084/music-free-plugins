const axios = require("axios");
const CryptoJS = require("crypto-js");

/**
 * 波点音乐插件（酷我 bodian 游客接口）
 * 逻辑移植自 musicdl 的 BodianMusicClient (https://github.com/CharlesPikachu/musicdl)
 * 搜索走 bd-api.kuwo.cn（Dart 客户端伪装，游客 uid=-1）
 * 播放走 mobi.kuwo.cn tianbao/jiakong 通道（游客可拿 320kmp3 / 2000kflac）
 */

const pageSize = 20;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

/** 设备指纹：md5(uuid)，游客模式即可 */
const devId = CryptoJS.MD5(
  `${Math.random()}${Date.now()}${Math.random()}`
).toString(CryptoJS.enc.Hex);

const dartHeaders = {
  "user-agent": "Dart/3.3 (dart:io)",
  plat: "win",
  "api-ver": "application/json",
  channel: "W1",
  brand: "Windows 11 Pro for Workstations",
  net: "wifi",
  "content-type": "application/json",
  ver: "1.1.5",
  svrver: "13",
  devid: devId,
  qimei36: devId,
};

function formatMusicItem(r) {
  return {
    id: String(r.id),
    title: r.name || r.songName || "",
    artist: r.artist || "未知歌手",
    album: r.album || undefined,
    artwork: r.albumPic || r.pic,
    duration: Number(r.duration) || 0,
  };
}

async function searchMusic(query, page) {
  const res = (
    await axios.get("https://bd-api.kuwo.cn/api/search/music/list", {
      headers: dartHeaders,
      params: {
        pn: page - 1,
        rn: pageSize,
        keyword: query,
        correct: "1",
        uid: "-1",
        token: "",
      },
      timeout: 8000,
    })
  ).data;
  const list = res?.data?.resultList || [];
  return { isEnd: list.length < pageSize, data: list.map(formatMusicItem) };
}

/** 播放：tianbao → jiakong 双通道回退 */
const brForQuality = {
  low: "128kmp3",
  standard: "320kmp3",
  high: "2000kflac",
  super: "2000kflac",
};

function randomUser() {
  return String(Math.floor(Math.random() * 4294967295));
}

async function getUrlWithBr(songId, br) {
  // 通道 1：mobi tianbao
  try {
    const res = (
      await axios.get("https://mobi.kuwo.cn/mobi.s", {
        headers: {
          "User-Agent": "Dart/2.19 (dart:io)",
          plat: "ar",
          channel: "aliopen",
        },
        params: {
          f: "web",
          user: randomUser(),
          source: "kwplayerhd_ar_4.3.0.8_tianbao_T1A_qirui.apk",
          type: "convert_url_with_sign",
          br,
          rid: songId,
        },
        timeout: 8000,
      })
    ).data;
    if (res?.code === 200 && res?.data?.url) {
      return { url: res.data.url, duration: Number(res.data.duration) || 0 };
    }
  } catch (e) {
    // 走 jiakong 备选
  }
  // 通道 2：nmobi jiakong
  const res = (
    await axios.get("https://nmobi.kuwo.cn/mobi.s", {
      headers: { "User-Agent": UA, Accept: "*/*" },
      params: {
        f: "web",
        source: "kwplayercar_ar_6.0.0.9_B_jiakong_vh.apk",
        type: "convert_url_with_sign",
        rid: songId,
        br,
        user: randomUser(),
        loginUid: randomUser(),
      },
      timeout: 8000,
    })
  ).data;
  if (res?.code === 200 && res?.data?.url) {
    return { url: res.data.url, duration: Number(res.data.duration) || 0 };
  }
  return null;
}

async function getMediaSource(musicItem, quality) {
  const br = brForQuality[quality] || "320kmp3";
  const result = await getUrlWithBr(String(musicItem.id), br);
  if (!result?.url) return null;
  return { url: result.url };
}

/** 歌词：base64(quote(...)) 参数，返回 base64 内容，剔除卡拉OK时间标记 */
async function getLyric(musicItem) {
  const q = CryptoJS.enc.Base64.stringify(
    CryptoJS.enc.Utf8.parse(
      `type=lyric&req=2&lrcx=1&rid=${musicItem.id}&songname=&artist=&corp=kuwo&fromchannel=bodian`
    )
  ).toString();
  const res = (
    await axios.get("http://mlyric.kuwo.cn/mobi.s", {
      headers: { "user-agent": "Dart/3.3 (dart:io)" },
      params: { f: "bodian", q, uid: "-1", token: "" },
      timeout: 8000,
    })
  ).data;
  const content = res?.data?.content;
  if (!content) return null;
  const decoded = CryptoJS.enc.Base64.parse(content).toString(CryptoJS.enc.Utf8);
  const cleaned = decoded.replace(/<-?\d+,-?\d+>/g, "").trim();
  if (!cleaned) return null;
  return { rawLrc: cleaned };
}

module.exports = {
  platform: "波点音乐",
  version: "0.0.2",
  author: "小趴菜",
  srcUrl:
    "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/bodian/index.js",
  supportedSearchType: ["music"],
  search(query, page, type) {
    if (type === "music") {
      return searchMusic(query, page);
    }
    return { isEnd: true, data: [] };
  },
  getMediaSource,
  getLyric,
};
