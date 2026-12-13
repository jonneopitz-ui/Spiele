/**
 * Zero-dependency ISO/IEC 18004 QR Code Matrix Generator (Versions 1–10, ECC Level M, Byte Mode).
 * Generates a 2D boolean matrix (true = dark module, false = light module) completely offline.
 */

type VersionSpec = readonly [
  totalCodewords: number,
  ecCodewordsPerBlock: number,
  numBlocksGroup1: number,
  dataCodewordsGroup1: number,
  numBlocksGroup2: number,
  dataCodewordsGroup2: number,
];

const VERSION_INFO_M: Record<number, VersionSpec> = {
  1: [26, 10, 1, 16, 0, 0],
  2: [44, 16, 1, 28, 0, 0],
  3: [70, 26, 1, 44, 0, 0],
  4: [100, 18, 2, 32, 0, 0],
  5: [134, 24, 2, 43, 0, 0],
  6: [172, 16, 4, 27, 0, 0],
  7: [196, 18, 4, 31, 0, 0],
  8: [242, 22, 2, 38, 2, 39],
  9: [292, 22, 3, 36, 2, 37],
  10: [346, 26, 4, 43, 1, 44],
};

const ALIGNMENT_POSITIONS: Record<number, readonly number[]> = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
};

// Precomputed 15-bit format information for ECC Level M + Masks 0..7
const FORMAT_INFO_M: readonly number[] = [
  0x5412,
  0x5125,
  0x5e7c,
  0x5b4b,
  0x45f9,
  0x40ce,
  0x4f97,
  0x4aa0,
];

const VERSION_BITS: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
};

// GF(256) lookup tables with primitive polynomial 0x11D
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeRemainder(data: number[], degree: number): number[] {
  const gen = rsGeneratorPoly(degree);
  const rem = new Array<number>(degree).fill(0);
  for (const b of data) {
    const factor = b ^ rem[0];
    rem.shift();
    rem.push(0);
    for (let j = 0; j < degree; j++) {
      rem[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return rem;
}

function encodeUtf8Bytes(text: string): number[] {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(text));
  }
  const encoded = unescape(encodeURIComponent(text));
  const bytes: number[] = [];
  for (let i = 0; i < encoded.length; i++) {
    bytes.push(encoded.charCodeAt(i));
  }
  return bytes;
}

/**
 * Encodes a UTF-8 string (such as a URL) into an ISO/IEC 18004 QR Code matrix.
 */
export function generateQrMatrix(text: string): boolean[][] {
  const rawBytes = encodeUtf8Bytes(text);
  const nBytes = rawBytes.length;

  let chosenVersion = 0;
  for (let v = 1; v <= 10; v++) {
    const [, , b1, d1, b2, d2] = VERSION_INFO_M[v];
    const totalDataCw = b1 * d1 + b2 * d2;
    const ccBits = v <= 9 ? 8 : 16;
    if (4 + ccBits + nBytes * 8 <= totalDataCw * 8) {
      chosenVersion = v;
      break;
    }
  }

  if (chosenVersion === 0) {
    throw new Error('Text ist zu lang für den QR-Code-Generator.');
  }

  const v = chosenVersion;
  const [, ecCwPerBlock, b1, d1, b2, d2] = VERSION_INFO_M[v];
  const totalDataCw = b1 * d1 + b2 * d2;
  const ccBits = v <= 9 ? 8 : 16;

  const bits: number[] = [];
  const pushBits = (val: number, length: number) => {
    for (let shift = length - 1; shift >= 0; shift--) {
      bits.push((val >> shift) & 1);
    }
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(nBytes, ccBits);
  for (const b of rawBytes) {
    pushBits(b, 8);
  }

  const maxBits = totalDataCw * 8;
  pushBits(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const dataCw: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byteVal = 0;
    for (let j = 0; j < 8; j++) {
      byteVal = (byteVal << 1) | bits[i + j];
    }
    dataCw.push(byteVal);
  }

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataCw.length < totalDataCw) {
    dataCw.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  const blocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;

  for (let i = 0; i < b1; i++) {
    const blk = dataCw.slice(offset, offset + d1);
    offset += d1;
    blocks.push(blk);
    ecBlocks.push(rsComputeRemainder(blk, ecCwPerBlock));
  }
  for (let i = 0; i < b2; i++) {
    const blk = dataCw.slice(offset, offset + d2);
    offset += d2;
    blocks.push(blk);
    ecBlocks.push(rsComputeRemainder(blk, ecCwPerBlock));
  }

  const finalCw: number[] = [];
  const maxD = Math.max(d1, d2);
  for (let i = 0; i < maxD; i++) {
    for (const blk of blocks) {
      if (i < blk.length) finalCw.push(blk[i]);
    }
  }
  for (let i = 0; i < ecCwPerBlock; i++) {
    for (const ec of ecBlocks) {
      finalCw.push(ec[i]);
    }
  }

  const size = 17 + 4 * v;
  const modules: boolean[][] = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false)
  );
  const isFunction: boolean[][] = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false)
  );

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      modules[r][c] = dark;
      isFunction[r][c] = true;
    }
  };

  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r >= 0 && r < size && c >= 0 && c < size) {
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, inOuter && (onBorder || inCenter));
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  const alignCoords = ALIGNMENT_POSITIONS[v];
  for (const rCenter of alignCoords) {
    for (const cCenter of alignCoords) {
      if (
        (rCenter <= 8 && cCenter <= 8) ||
        (rCenter <= 8 && cCenter >= size - 9) ||
        (rCenter >= size - 9 && cCenter <= 8)
      ) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          setFunc(
            rCenter + dr,
            cCenter + dc,
            Math.max(Math.abs(dr), Math.abs(dc)) !== 1
          );
        }
      }
    }
  }

  for (let i = 8; i < size - 8; i++) {
    const dark = i % 2 === 0;
    if (!isFunction[6][i]) setFunc(6, i, dark);
    if (!isFunction[i][6]) setFunc(i, 6, dark);
  }

  setFunc(size - 8, 8, true);
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
    if (i < 7) setFunc(size - 1 - i, 8, false);
  }

  if (v >= 7) {
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 3; j++) {
        setFunc(i, size - 11 + j, false);
        setFunc(size - 11 + j, i, false);
      }
    }
  }

  const bitStream: number[] = [];
  for (const cw of finalCw) {
    for (let s = 7; s >= 0; s--) {
      bitStream.push((cw >> s) & 1);
    }
  }

  let bitIdx = 0;
  let upward = true;
  let col = size - 1;
  while (col > 0) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (const dc of [0, -1]) {
        const c = col + dc;
        if (!isFunction[row][c]) {
          const b = bitIdx < bitStream.length ? bitStream[bitIdx] : 0;
          bitIdx++;
          modules[row][c] = Boolean(b);
        }
      }
    }
    upward = !upward;
    col -= 2;
  }

  const applyMask = (maskId: number): boolean[][] => {
    const grid = modules.map((row) => [...row]);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (isFunction[r][c]) continue;
        let cond = false;
        switch (maskId) {
          case 0:
            cond = (r + c) % 2 === 0;
            break;
          case 1:
            cond = r % 2 === 0;
            break;
          case 2:
            cond = c % 3 === 0;
            break;
          case 3:
            cond = (r + c) % 3 === 0;
            break;
          case 4:
            cond = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
            break;
          case 5:
            cond = ((r * c) % 2) + ((r * c) % 3) === 0;
            break;
          case 6:
            cond = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
            break;
          case 7:
            cond = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
            break;
        }
        if (cond) grid[r][c] = !grid[r][c];
      }
    }

    const fmt = FORMAT_INFO_M[maskId];
    for (let i = 0; i < 6; i++) {
      grid[8][i] = Boolean((fmt >> (14 - i)) & 1);
    }
    grid[8][7] = Boolean((fmt >> 8) & 1);
    grid[8][8] = Boolean((fmt >> 7) & 1);
    grid[7][8] = Boolean((fmt >> 6) & 1);
    for (let i = 0; i < 6; i++) {
      grid[5 - i][8] = Boolean((fmt >> (5 - i)) & 1);
    }

    for (let i = 0; i < 7; i++) {
      grid[size - 1 - i][8] = Boolean((fmt >> (14 - i)) & 1);
    }
    for (let i = 0; i < 8; i++) {
      grid[8][size - 8 + i] = Boolean((fmt >> (7 - i)) & 1);
    }

    if (v >= 7) {
      const vbits = VERSION_BITS[v];
      for (let i = 0; i < 18; i++) {
        const bit = Boolean((vbits >> i) & 1);
        const a = Math.floor(i / 3);
        const b = i % 3;
        grid[a][size - 11 + b] = bit;
        grid[size - 11 + b][a] = bit;
      }
    }

    return grid;
  };

  const penalty = (grid: boolean[][]): number => {
    let score = 0;
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 1; c < size; c++) {
        if (grid[r][c] === grid[r][c - 1]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else {
          run = 1;
        }
      }
    }
    for (let c = 0; c < size; c++) {
      let run = 1;
      for (let r = 1; r < size; r++) {
        if (grid[r][c] === grid[r - 1][c]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else {
          run = 1;
        }
      }
    }
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const val = grid[r][c];
        if (
          val === grid[r][c + 1] &&
          val === grid[r + 1][c] &&
          val === grid[r + 1][c + 1]
        ) {
          score += 3;
        }
      }
    }
    let darkCount = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c]) darkCount++;
      }
    }
    const pct = (darkCount * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  };

  let bestGrid = applyMask(0);
  let bestScore = penalty(bestGrid);

  for (let m = 1; m < 8; m++) {
    const g = applyMask(m);
    const s = penalty(g);
    if (s < bestScore) {
      bestScore = s;
      bestGrid = g;
    }
  }

  return bestGrid;
}
