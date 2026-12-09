const axios = require("axios");
const CryptoJS = require("crypto-js");
const bigInt = require("big-integer");

/**
 * 酷我音乐插件
 * 逻辑移植自 musicdl 的 KuwoMusicClient + KuwoMusicClientUtils (https://github.com/CharlesPikachu/musicdl)
 * - 搜索：www.kuwo.cn/search/searchMusicBykeyWord
 * - 取流：mobi.kuwo.cn/mobi.s，查询串用 musicdl 版 DES（小端变体，key=ylzsxkwm）加密后 base64
 * - 歌词：newlyric.kuwo.cn/newlyric.lrc，参数为 XOR(yeelion)+base64；响应为 zlib 压缩，
 *   解压后再 base64+XOR 还原 GB18030 文本（内置纯 JS inflate 与 GBK 解码表）
 */

const CHROME_UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36";
const PAGE_SIZE = 20;
const DES_KEY = "ylzsxkwm";
const LRC_KEY = "yeelion";

/** ===== 字节与编码工具 ===== */

function wordArrayToU8(wa) {
    const words = wa.words;
    const sigBytes = wa.sigBytes;
    const out = new Uint8Array(sigBytes);
    for (let i = 0; i < sigBytes; i++) {
        out[i] = (words[i >>> 2] >>> (24 - (i & 3) * 8)) & 0xff;
    }
    return out;
}

function u8ToWordArray(u8) {
    return CryptoJS.lib.WordArray.create(u8);
}

function utf8Bytes(text) {
    return wordArrayToU8(CryptoJS.enc.Utf8.parse(text));
}

function xorBytes(u8, keyStr) {
    const out = new Uint8Array(u8.length);
    for (let i = 0; i < u8.length; i++) {
        out[i] = u8[i] ^ keyStr.charCodeAt(i % keyStr.length);
    }
    return out;
}

/** ===== musicdl 版 DES（小端变体，仅实现加密方向） ===== */

const MASK32 = bigInt("4294967295");
const MASK64 = bigInt("18446744073709551615");
const ARRAYMASK = [];
for (let n = 0; n < 64; n++) {
    ARRAYMASK.push(bigInt(1).shiftLeft(n));
}
const ARRAYLS = [1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1];
const ARRAYLSMASK = [bigInt.zero, bigInt("1048577"), bigInt("3145731")];
const ARRAYE = [
    31, 0, 1, 2, 3, 4, -1, -1, 3, 4, 5, 6, 7, 8, -1, -1, 7, 8, 9, 10, 11, 12, -1, -1,
    11, 12, 13, 14, 15, 16, -1, -1, 15, 16, 17, 18, 19, 20, -1, -1, 19, 20, 21, 22, 23,
    24, -1, -1, 23, 24, 25, 26, 27, 28, -1, -1, 27, 28, 29, 30, 31, 30, -1, -1,
];
const ARRAYIP1 = [
    39, 7, 47, 15, 55, 23, 63, 31, 38, 6, 46, 14, 54, 22, 62, 30, 37, 5, 45, 13, 53, 21,
    61, 29, 36, 4, 44, 12, 52, 20, 60, 28, 35, 3, 43, 11, 51, 19, 59, 27, 34, 2, 42, 10,
    50, 18, 58, 26, 33, 1, 41, 9, 49, 17, 57, 25, 32, 0, 40, 8, 48, 16, 56, 24,
];
const ARRAYIP2 = [
    57, 49, 41, 33, 25, 17, 9, 1, 59, 51, 43, 35, 27, 19, 11, 3, 61, 53, 45, 37, 29, 21,
    13, 5, 63, 55, 47, 39, 31, 23, 15, 7, 56, 48, 40, 32, 24, 16, 8, 0, 58, 50, 42, 34,
    26, 18, 10, 2, 60, 52, 44, 36, 28, 20, 12, 4, 62, 54, 46, 38, 30, 22, 14, 6,
];
const ARRAYP = [
    15, 6, 19, 20, 28, 11, 27, 16, 0, 14, 22, 25, 4, 17, 30, 9, 1, 7, 23, 13, 31, 26, 2,
    8, 18, 12, 29, 5, 21, 10, 3, 24,
];
const ARRAYPC1 = [
    56, 48, 40, 32, 24, 16, 8, 0, 57, 49, 41, 33, 25, 17, 9, 1, 58, 50, 42, 34, 26, 18,
    10, 2, 59, 51, 43, 35, 62, 54, 46, 38, 30, 22, 14, 6, 61, 53, 45, 37, 29, 21, 13, 5,
    60, 52, 44, 36, 28, 20, 12, 4, 27, 19, 11, 3,
];
const ARRAYPC2 = [
    13, 16, 10, 23, 0, 4, -1, -1, 2, 27, 14, 5, 20, 9, -1, -1, 22, 18, 11, 3, 25, 7, -1,
    -1, 15, 6, 26, 19, 12, 1, -1, -1, 40, 51, 30, 36, 46, 54, -1, -1, 29, 39, 50, 44, 32,
    47, -1, -1, 43, 48, 38, 55, 33, 52, -1, -1, 45, 41, 49, 35, 28, 31, -1, -1,
];
const MATRIXNSBOX = [
    [14, 4, 3, 15, 2, 13, 5, 3, 13, 14, 6, 9, 11, 2, 0, 5, 4, 1, 10, 12, 15, 6, 9, 10, 1, 8, 12, 7, 8, 11, 7, 0, 0, 15, 10, 5, 14, 4, 9, 10, 7, 8, 12, 3, 13, 1, 3, 6, 15, 12, 6, 11, 2, 9, 5, 0, 4, 2, 11, 14, 1, 7, 8, 13],
    [15, 0, 9, 5, 6, 10, 12, 9, 8, 7, 2, 12, 3, 13, 5, 2, 1, 14, 7, 8, 11, 4, 0, 3, 14, 11, 13, 6, 4, 1, 10, 15, 3, 13, 12, 11, 15, 3, 6, 0, 4, 10, 1, 7, 8, 4, 11, 14, 13, 8, 0, 6, 2, 15, 9, 5, 7, 1, 10, 12, 14, 2, 5, 9],
    [10, 13, 1, 11, 6, 8, 11, 5, 9, 4, 12, 2, 15, 3, 2, 14, 0, 6, 13, 1, 3, 15, 4, 10, 14, 9, 7, 12, 5, 0, 8, 7, 13, 1, 2, 4, 3, 6, 12, 11, 0, 13, 5, 14, 6, 8, 15, 2, 7, 10, 8, 15, 4, 9, 11, 5, 9, 0, 14, 3, 10, 7, 1, 12],
    [7, 10, 1, 15, 0, 12, 11, 5, 14, 9, 8, 3, 9, 7, 4, 8, 13, 6, 2, 1, 6, 11, 12, 2, 3, 0, 5, 14, 10, 13, 15, 4, 13, 3, 4, 9, 6, 10, 1, 12, 11, 0, 2, 5, 0, 13, 14, 2, 8, 15, 7, 4, 15, 1, 10, 7, 5, 6, 12, 11, 3, 8, 9, 14],
    [2, 4, 8, 15, 7, 10, 13, 6, 4, 1, 3, 12, 11, 7, 14, 0, 12, 2, 5, 9, 10, 13, 0, 3, 1, 11, 15, 5, 6, 8, 9, 14, 14, 11, 5, 6, 4, 1, 3, 10, 2, 12, 15, 0, 13, 2, 8, 5, 11, 8, 0, 15, 7, 14, 9, 4, 12, 7, 10, 9, 1, 13, 6, 3],
    [12, 9, 0, 7, 9, 2, 14, 1, 10, 15, 3, 4, 6, 12, 5, 11, 1, 14, 13, 0, 2, 8, 7, 13, 15, 5, 4, 10, 8, 3, 11, 6, 10, 4, 6, 11, 7, 9, 0, 6, 4, 2, 13, 1, 9, 15, 3, 8, 15, 3, 1, 14, 12, 5, 11, 0, 2, 12, 14, 7, 5, 10, 8, 13],
    [4, 1, 3, 10, 15, 12, 5, 0, 2, 11, 9, 6, 8, 7, 6, 9, 11, 4, 12, 15, 0, 3, 10, 5, 14, 13, 7, 8, 13, 14, 1, 2, 13, 6, 14, 9, 4, 1, 2, 14, 11, 13, 5, 0, 1, 10, 8, 3, 0, 11, 3, 5, 9, 4, 15, 2, 7, 8, 12, 15, 10, 7, 6, 12],
    [13, 7, 10, 0, 6, 9, 5, 15, 8, 4, 3, 10, 11, 14, 12, 5, 2, 11, 9, 6, 15, 12, 0, 3, 4, 1, 14, 13, 1, 2, 7, 8, 1, 2, 12, 15, 10, 4, 0, 3, 13, 14, 6, 9, 7, 8, 9, 6, 15, 1, 5, 12, 3, 10, 14, 5, 8, 7, 11, 0, 4, 13, 2, 11],
];

function bittransform(arrInt, n, l) {
    let out = bigInt.zero;
    for (let i = 0; i < n; i++) {
        const idx = arrInt[i];
        if (idx >= 0 && !l.and(ARRAYMASK[idx]).isZero()) {
            out = out.or(ARRAYMASK[i]);
        }
    }
    return out.and(MASK64);
}

function des64(longs, l) {
    const ip2 = bittransform(ARRAYIP2, 64, l);
    let p0 = ip2.and(MASK32);
    let p1 = ip2.shiftRight(32).and(MASK32);
    for (let i = 0; i < 16; i++) {
        const r = bittransform(ARRAYE, 64, p1).xor(longs[i]);
        const pr = [];
        for (let j = 0; j < 8; j++) {
            pr.push(r.shiftRight(j * 8).and(255).toJSNumber());
        }
        let sOut = bigInt.zero;
        for (let sbi = 7; sbi >= 0; sbi--) {
            sOut = sOut.shiftLeft(4).or(bigInt(MATRIXNSBOX[sbi][pr[sbi]] & 0xf));
        }
        const old0 = p0;
        p0 = p1;
        p1 = old0.xor(bittransform(ARRAYP, 32, sOut)).and(MASK32);
    }
    const tmp = p0;
    p0 = p1;
    p1 = tmp;
    const out = p1.shiftLeft(32).and(MASK64).or(p0.and(MASK32));
    return bittransform(ARRAYIP1, 64, out);
}

/** 轮子密钥只依赖密钥，缓存一次 */
let cachedSubkeys = null;
function getSubkeys() {
    if (cachedSubkeys) return cachedSubkeys;
    let keyInt = bigInt.zero;
    for (let i = 0; i < 8; i++) {
        keyInt = keyInt.or(bigInt(DES_KEY.charCodeAt(i) & 0xff).shiftLeft(i * 8));
    }
    let x = bittransform(ARRAYPC1, 56, keyInt.and(MASK64));
    const states = [x];
    for (let i = 0; i < 16; i++) {
        const r = ARRAYLS[i];
        const mask = ARRAYLSMASK[r];
        x = bigInt(x.and(mask).shiftLeft(28 - r))
            .or(x.and(MASK64.xor(mask)).shiftRight(r))
            .and(MASK64);
        states.push(x);
    }
    const longs = [];
    for (let i = 1; i < states.length; i++) {
        longs.push(bittransform(ARRAYPC2, 64, states[i]));
    }
    cachedSubkeys = longs;
    return longs;
}

function desEncrypt(msgU8) {
    const longs = getSubkeys();
    const totalBlocks = Math.floor(msgU8.length / 8) + 1;
    const out = new Uint8Array(totalBlocks * 8);
    for (let m = 0; m < totalBlocks; m++) {
        let v = bigInt.zero;
        const base = m * 8;
        const remain = msgU8.length - base;
        const width = remain > 8 ? 8 : remain;
        for (let n = 0; n < width; n++) {
            v = v.or(bigInt(msgU8[base + n] & 0xff).shiftLeft(n * 8));
        }
        const enc = des64(longs, v.and(MASK64));
        for (let i6 = 0; i6 < 8; i6++) {
            out[base + i6] = enc.shiftRight(i6 * 8).and(255).toJSNumber();
        }
    }
    return out;
}

/** musicdl encryptquery：DES 后 base64 */
function encryptQuery(query) {
    return CryptoJS.enc.Base64.stringify(u8ToWordArray(desEncrypt(utf8Bytes(query))));
}

/** ===== 纯 JS inflate（DEFLATE，支持 zlib / gzip 包装，用于歌词与 GBK 表解压） ===== */

const LBASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DBASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DEXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const CORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

function inflateData(u8, wrapper) {
    let pos = 0;
    let bitBuf = 0;
    let bitCnt = 0;

    function bits(need) {
        let val = bitBuf;
        while (bitCnt < need) {
            if (pos >= u8.length) {
                throw new Error("inflate: out of input");
            }
            val |= u8[pos++] << bitCnt;
            bitCnt += 8;
        }
        bitBuf = val >> need;
        bitCnt -= need;
        return val & ((1 << need) - 1);
    }

    function buildHuffman(lengths) {
        const count = new Array(16).fill(0);
        for (let i = 0; i < lengths.length; i++) {
            count[lengths[i]]++;
        }
        if (count[0] === lengths.length) {
            return null;
        }
        let left = 1;
        const offs = new Array(16).fill(0);
        for (let len = 1; len <= 15; len++) {
            left = (left << 1) - count[len];
            if (left < 0) {
                throw new Error("inflate: oversubscribed huffman code");
            }
            if (len > 1) {
                offs[len] = offs[len - 1] + count[len - 1];
            }
        }
        const symbol = new Array(lengths.length);
        const cursor = offs.slice();
        for (let sym = 0; sym < lengths.length; sym++) {
            if (lengths[sym] !== 0) {
                symbol[cursor[lengths[sym]]++] = sym;
            }
        }
        return { count, symbol };
    }

    function decodeSym(h) {
        let code = 0;
        let first = 0;
        let index = 0;
        for (let len = 1; len <= 15; len++) {
            code |= bits(1);
            const cnt = h.count[len];
            if (code - first < cnt) {
                return h.symbol[index + (code - first)];
            }
        index += cnt;
        first = (first + cnt) << 1;
        code <<= 1;
    }
        throw new Error("inflate: ran out of huffman codes");
    }

    function codes(litH, distH, out) {
        for (;;) {
            const sym = decodeSym(litH);
            if (sym < 256) {
                out.push(sym);
            } else if (sym === 256) {
                return;
            } else {
                const lsym = sym - 257;
                if (lsym >= LBASE.length) {
                    throw new Error("inflate: bad length code");
                }
                const len = LBASE[lsym] + bits(LEXT[lsym]);
                const dsym = decodeSym(distH);
                if (dsym >= DBASE.length) {
                    throw new Error("inflate: bad distance code");
                }
                const dist = DBASE[dsym] + bits(DEXT[dsym]);
                const start = out.length - dist;
                if (start < 0) {
                    throw new Error("inflate: distance too far");
                }
                for (let i = 0; i < len; i++) {
                    out.push(out[start + i]);
                }
            }
        }
    }

    function stored(out) {
        bitBuf = 0;
        bitCnt = 0;
        if (pos + 4 > u8.length) {
            throw new Error("inflate: truncated stored block");
        }
        const len = u8[pos] | (u8[pos + 1] << 8);
        const nlen = u8[pos + 2] | (u8[pos + 3] << 8);
        pos += 4;
        if (len !== (~nlen & 0xffff)) {
            throw new Error("inflate: stored block length mismatch");
        }
        if (pos + len > u8.length) {
            throw new Error("inflate: truncated stored data");
        }
        for (let i = 0; i < len; i++) {
            out.push(u8[pos++]);
        }
    }

    function fixedTrees() {
        const litLengths = new Array(288);
        for (let i = 0; i < 144; i++) {
            litLengths[i] = 8;
        }
        for (let i = 144; i < 256; i++) {
            litLengths[i] = 9;
        }
        for (let i = 256; i < 280; i++) {
            litLengths[i] = 7;
        }
        for (let i = 280; i < 288; i++) {
            litLengths[i] = 8;
        }
        const distLengths = new Array(30).fill(5);
        return { lit: buildHuffman(litLengths), dist: buildHuffman(distLengths) };
    }

    function dynamicBlock(out) {
        const nlen = bits(5) + 257;
        const ndist = bits(5) + 1;
        const ncode = bits(4) + 4;
        const clens = new Array(19).fill(0);
        for (let i = 0; i < ncode; i++) {
            clens[CORDER[i]] = bits(3);
        }
        const clenH = buildHuffman(clens);
        const lengths = new Array(nlen + ndist).fill(0);
        let index = 0;
        while (index < nlen + ndist) {
            const sym = decodeSym(clenH);
            if (sym < 16) {
                lengths[index++] = sym;
            } else {
                let len = 0;
                let repeat = 0;
                if (sym === 16) {
                    if (index === 0) {
                        throw new Error("inflate: repeat with no previous length");
                    }
                    len = lengths[index - 1];
                    repeat = 3 + bits(2);
                } else if (sym === 17) {
                    repeat = 3 + bits(3);
                } else {
                    repeat = 11 + bits(7);
                }
                if (index + repeat > nlen + ndist) {
                    throw new Error("inflate: repeat overflow");
                }
                while (repeat-- > 0) {
                    lengths[index++] = len;
                }
            }
        }
        if (lengths[256] === 0) {
            throw new Error("inflate: missing end-of-block code");
        }
        const litH = buildHuffman(lengths.slice(0, nlen));
        const distH = buildHuffman(lengths.slice(nlen));
        codes(litH, distH, out);
    }

    if (wrapper === "zlib") {
        if ((u8[0] & 0x0f) !== 8) {
            throw new Error("inflate: bad zlib header");
        }
        pos = 2;
    } else if (wrapper === "gzip") {
        if (u8[0] !== 0x1f || u8[1] !== 0x8b || u8[2] !== 8) {
            throw new Error("inflate: bad gzip header");
        }
        const flags = u8[3];
        pos = 10;
        if (flags & 4) {
            const xlen = u8[pos] | (u8[pos + 1] << 8);
            pos += 2 + xlen;
        }
        if (flags & 8) {
            while (u8[pos] !== 0) {
                pos++;
            }
            pos++;
        }
        if (flags & 16) {
            while (u8[pos] !== 0) {
                pos++;
            }
            pos++;
        }
        if (flags & 2) {
            pos += 2;
        }
    }

    const fixed = fixedTrees();
    const out = [];
    let last;
    do {
        last = bits(1);
        const type = bits(2);
        if (type === 0) {
            stored(out);
        } else if (type === 1) {
            codes(fixed.lit, fixed.dist, out);
        } else if (type === 2) {
            dynamicBlock(out);
        } else {
            throw new Error("inflate: bad block type");
        }
    } while (!last);
    return Uint8Array.from(out);
}

/** ===== GB18030 解码（内置 GBK 双字节映射表：gzip+base64 存储，24066 槽） ===== */
/** GBK 双字节映射表（0x81-0xFE x 0x40-0xFE），由 gb18030 标准生成，gzip+base64 存储，首次使用歌词时解压 */
const GBK_TABLE_B64 = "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";

let gbkTable = null;

function ensureGbkTable() {
    if (gbkTable) {
        return;
    }
    const gzBytes = wordArrayToU8(CryptoJS.enc.Base64.parse(GBK_TABLE_B64));
    const tableBytes = inflateData(gzBytes, "gzip");
    gbkTable = CryptoJS.enc.Utf8.stringify(u8ToWordArray(tableBytes));
}

function gb18030Decode(bytes) {
    ensureGbkTable();
    let out = "";
    let i = 0;
    const n = bytes.length;
    while (i < n) {
        const b = bytes[i];
        if (b < 0x80) {
            out += String.fromCharCode(b);
            i += 1;
        } else if (b === 0x80) {
            out += "\u20ac";
            i += 1;
        } else if (b >= 0x81 && b <= 0xfe) {
            const b2 = i + 1 < n ? bytes[i + 1] : 0;
            if (b2 >= 0x30 && b2 <= 0x39) {
                /** 4 字节 gb18030 序列（极少见于歌词），以占位符代替 */
                out += "?";
                i += i + 3 < n ? 4 : n - i;
            } else if (b2 >= 0x40 && b2 <= 0xfe && b2 !== 0x7f) {
                out += gbkTable.charAt((b - 0x81) * 191 + (b2 - 0x40));
                i += 2;
            } else {
                out += "?";
                i += 2;
            }
        } else {
            out += "?";
            i += 1;
        }
    }
    return out;
}

/** ===== musicdl 歌词处理 ===== */

/** musicdl convertrawlrc：把逐字时间轴 <t,d>词 展平成普通 LRC 行 */
function convertRawLrc(rawLrc) {
    const lines = rawLrc.split(/\r\n|\r|\n/);
    const rxLine = /^\[(\d{2}:\d{2}\.\d{3})\](.*)$/;
    const rxWord = /<(-?\d+),(-?\d+)>([^<]*)/g;
    const rxZh = /[\u4e00-\u9fa5]/;
    const out = [];
    let i = 0;
    while (i < lines.length) {
        const m = lines[i].match(rxLine);
        if (!m) {
            out.push(lines[i]);
            i += 1;
            continue;
        }
        const payload = m[2];
        if (!payload.split("<0,0>").join("").trim()) {
            i += 1;
            continue;
        }
        if (payload.indexOf("<0,0>") === 0 && rxZh.test(payload)) {
            i += 1;
            continue;
        }
        let lyric = payload.split("<0,0>").join("").trim();
        const words = payload.match(rxWord);
        if (words && words.length) {
            let joined = "";
            for (const w of words) {
                const wm = w.match(/<(-?\d+),(-?\d+)>([^<]*)/);
                joined += wm ? wm[3] : "";
            }
            lyric = joined;
        }
        let trans = "";
        if (i + 1 < lines.length) {
            const nm = lines[i + 1].match(rxLine);
            if (nm && nm[2].indexOf("<0,0>") === 0 && rxZh.test(nm[2])) {
                trans = nm[2].split("<0,0>").join("").trim();
                i += 1;
            }
        }
        const ts = m[1];
        out.push(`[${ts}]${lyric}`);
        if (trans) {
            out.push(`[${ts}]${trans}`);
        }
        i += 1;
    }
    return out.join("\n");
}

/** musicdl cleanlrc：去零宽字符/空行、剔除纯时间戳行 */
function cleanLrc(text) {
    const lines = String(text).replace(/\r\n?/g, "\n").split("\n");
    const rxTsOnly = /^\[(\d{2}:)?\d{2}:\d{2}(\.\d{1,3})?\]$/;
    const result = [];
    for (const raw of lines) {
        const line = raw.replace(/[\ufeff\u200b\u200c\u200d\u2060\u00a0]/g, "").trim();
        if (line && !rxTsOnly.test(line)) {
            result.push(line);
        }
    }
    return result.join("\n");
}

/** ===== 搜索 ===== */

function formatMusicItem(r) {
    const songId = String(r.MUSICRID || r.musicrid || "").replace(/^MUSIC_/, "");
    const picShort = r.web_albumpic_short;
    return {
        id: songId,
        title: r.SONGNAME || r.name || r.songName || "未知歌曲",
        artist: r.ARTIST || r.artist || "未知歌手",
        album: r.ALBUM || r.album || undefined,
        artwork: picShort
            ? `https://img4.kuwo.cn/star/albumcover/500/${picShort}`
            : r.hts_MVPIC || r.albumpic || r.pic || undefined,
        duration: Number(r.DURATION) || Number(r.duration) || 0,
    };
}

async function searchMusic(query, page) {
    const params = {
        vipver: "1",
        client: "kt",
        ft: "music",
        cluster: "0",
        strategy: "2012",
        encoding: "utf8",
        rformat: "json",
        mobi: "1",
        issubtitle: "1",
        show_copyright_off: "1",
        pn: String((page - 1) * PAGE_SIZE),
        rn: String(PAGE_SIZE),
        all: query,
    };
    const queryStr = Object.keys(params)
        .map((k) => `${k}=${encodeURIComponent(params[k])}`)
        .join("&");
    const res = await axios.get(`https://www.kuwo.cn/search/searchMusicBykeyWord?${queryStr}`, {
        headers: { "User-Agent": CHROME_UA },
        timeout: 8000,
    });
    const abslist = (res.data && res.data.abslist) || [];
    const data = abslist.map(formatMusicItem).filter((item) => item.id && item.id !== "undefined");
    const total = Number(res.data && res.data.TOTAL) || 0;
    const isEnd = total > 0 ? page * PAGE_SIZE >= total : data.length < PAGE_SIZE;
    return { isEnd, data };
}

/** ===== 取流 ===== */

async function fetchKuwoUrl(songId, format) {
    const query =
        "user=0&corp=kuwo&source=kwplayer_ar_5.1.0.0_B_jiakong_vh.apk&p2p=1" +
        `&type=convert_url2&sig=0&format=${format}&rid=${songId}`;
    const enc = encryptQuery(query);
    const res = await axios.get(`http://mobi.kuwo.cn/mobi.s?f=kuwo&q=${encodeURIComponent(enc)}`, {
        headers: { "user-agent": "okhttp/3.10.0" },
        timeout: 8000,
    });
    const text = typeof res.data === "string" ? res.data : String(res.data);
    const m = text.match(/url=(http[^\s$"]+)/);
    if (!m || !m[1].startsWith("http")) {
        return null;
    }
    return m[1];
}

async function getMediaSource(musicItem, quality) {
    if (!musicItem.id) {
        throw new Error("缺少酷我歌曲 id");
    }
    /** 匿名可用：format=mp3 -> 128k mp3；format=flac -> 2000k flac */
    const format = quality === "super" ? "flac" : "mp3";
    let url = null;
    try {
        url = await fetchKuwoUrl(musicItem.id, format);
    } catch (e) {
        url = null;
    }
    if (!url && format === "flac") {
        try {
            url = await fetchKuwoUrl(musicItem.id, "mp3");
        } catch (e) {
            url = null;
        }
    }
    if (!url) {
        return null;
    }
    return { url, headers: { "User-Agent": CHROME_UA } };
}

/** ===== 歌词 ===== */

async function getLyric(musicItem) {
    if (!musicItem.id) {
        return { rawLrc: "" };
    }
    const paramsStr = `user=12345,web,web,web&requester=localhost&req=1&rid=MUSIC_${musicItem.id}&lrcx=1`;
    const encParams = CryptoJS.enc.Base64.stringify(u8ToWordArray(xorBytes(utf8Bytes(paramsStr), LRC_KEY)));
    const res = await axios.get(`http://newlyric.kuwo.cn/newlyric.lrc?${encodeURIComponent(encParams)}`, {
        headers: { "User-Agent": CHROME_UA },
        responseType: "arraybuffer",
        timeout: 8000,
    });
    const body = new Uint8Array(res.data);
    const headStr = CryptoJS.enc.Utf8.stringify(u8ToWordArray(body.slice(0, 10)));
    if (headStr !== "tp=content") {
        return { rawLrc: "" };
    }
    let splitIndex = -1;
    for (let i = 0; i < body.length - 3; i++) {
        if (body[i] === 0x0d && body[i + 1] === 0x0a && body[i + 2] === 0x0d && body[i + 3] === 0x0a) {
            splitIndex = i + 4;
            break;
        }
    }
    if (splitIndex < 0) {
        return { rawLrc: "" };
    }
    /** zlib 解压 -> base64 文本 -> base64 解码 -> XOR(yeelion) -> GB18030 */
    const inflated = inflateData(body.slice(splitIndex), "zlib");
    const b64Text = CryptoJS.enc.Utf8.stringify(u8ToWordArray(inflated)).trim();
    const inner = wordArrayToU8(CryptoJS.enc.Base64.parse(b64Text));
    const lyricText = gb18030Decode(xorBytes(inner, LRC_KEY));
    const rawLrc = cleanLrc(convertRawLrc(lyricText));
    return { rawLrc: rawLrc || "" };
}

module.exports = {
    platform: "酷我音乐",
    version: "0.0.1",
    author: "小趴菜",
    srcUrl:
        "https://github.com/Crisy1084/music-free-plugins/raw/release/musicdl/kuwo/index.js",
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
