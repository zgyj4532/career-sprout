/**
 * Pure-JS ISO/IEC 18004 QR Code SVG Path Generator (Versions 1–4, ECC Level L).
 * Zero external dependencies, deterministic, and offline-safe for A4 print & preview.
 * Supports UTF-8 URLs up to 78 bytes (e.g. https://github.com/username/project).
 */

// Version 1..4 ECC-L single-block parameters: [size, dataCodewords, ecCodewords, alignmentCenters]
const VERSION_SPECS = [
  { version: 1, size: 21, dataCw: 19, ecCw: 7, align: [] },
  { version: 2, size: 25, dataCw: 34, ecCw: 10, align: [6, 18] },
  { version: 3, size: 29, dataCw: 55, ecCw: 15, align: [6, 22] },
  { version: 4, size: 33, dataCw: 80, ecCw: 20, align: [6, 26] },
]

const EXP = new Uint8Array(512)
const LOG = new Uint8Array(256)
;(function initGalois() {
  let x = 1
  for (let i = 0; i < 255; i += 1) {
    EXP[i] = x
    LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i += 1) EXP[i] = EXP[i - 255]
})()

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]
}

function rsEncode(dataBytes, nsym) {
  let gen = [1]
  for (let i = 0; i < nsym; i += 1) {
    const next = new Array(gen.length + 1).fill(0)
    for (let j = 0; j < gen.length; j += 1) {
      next[j] ^= gen[j]
      next[j + 1] ^= gfMul(gen[j], EXP[i])
    }
    gen = next
  }
  const msg = [...dataBytes, ...new Array(nsym).fill(0)]
  for (let i = 0; i < dataBytes.length; i += 1) {
    const coef = msg[i]
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j += 1) {
        msg[i + j] ^= gfMul(gen[j], coef)
      }
    }
  }
  return msg.slice(dataBytes.length)
}

function toUtf8Bytes(str) {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(str))
  }
  const out = []
  for (let i = 0; i < str.length; i += 1) {
    out.push(str.charCodeAt(i) & 0xff)
  }
  return out
}

export function buildQrSvgData(text) {
  if (typeof text !== 'string') return null
  const clean = text.trim()
  if (!clean) return null
  const bytes = toUtf8Bytes(clean)
  if (!bytes.length || bytes.length > 78) return null

  const spec = VERSION_SPECS.find((item) => bytes.length + 2 <= item.dataCw)
  if (!spec) return null

  const { version, size: n, dataCw, ecCw, align } = spec

  // Byte mode (0100) + 8-bit length + payload + terminator
  let bits = `0100${bytes.length.toString(2).padStart(8, '0')}`
  for (const b of bytes) bits += b.toString(2).padStart(8, '0')
  const maxBits = dataCw * 8
  bits += '0'.repeat(Math.min(4, Math.max(0, maxBits - bits.length)))
  while (bits.length % 8 !== 0) bits += '0'

  const codewords = []
  for (let i = 0; i < bits.length; i += 8) {
    codewords.push(parseInt(bits.slice(i, i + 8), 2))
  }
  const pads = [0xec, 0x11]
  let padIdx = 0
  while (codewords.length < dataCw) {
    codewords.push(pads[padIdx % 2])
    padIdx += 1
  }

  const ec = rsEncode(codewords, ecCw)
  const allCw = [...codewords, ...ec]
  let stream = ''
  for (const b of allCw) stream += b.toString(2).padStart(8, '0')
  stream += '0000000'

  const grid = Array.from({ length: n }, () => new Array(n).fill(false))
  const isFunc = Array.from({ length: n }, () => new Array(n).fill(false))

  const setFunc = (r, c, val) => {
    if (r >= 0 && r < n && c >= 0 && c < n) {
      grid[r][c] = Boolean(val)
      isFunc[r][c] = true
    }
  }

  const placeFinder = (tr, tc) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const r = tr + dr
        const c = tc + dc
        if (r >= 0 && r < n && c >= 0 && c < n) {
          const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6
          const dark = inside && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4))
          setFunc(r, c, dark)
        }
      }
    }
  }

  placeFinder(0, 0)
  placeFinder(0, n - 7)
  placeFinder(n - 7, 0)

  if (align.length > 1) {
    for (const ar of align) {
      for (const ac of align) {
        const overlapsFinder = (ar <= 8 && ac <= 8) || (ar <= 8 && ac >= n - 8) || (ar >= n - 8 && ac <= 8)
        if (!overlapsFinder) {
          for (let dr = -2; dr <= 2; dr += 1) {
            for (let dc = -2; dc <= 2; dc += 1) {
              setFunc(ar + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1)
            }
          }
        }
      }
    }
  }

  for (let i = 8; i < n - 8; i += 1) {
    if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0)
    if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0)
  }

  // Dark module & format info reservations
  setFunc(4 * version + 9, 8, true)
  for (let i = 0; i < 9; i += 1) {
    if (!isFunc[8][i]) setFunc(8, i, false)
    if (!isFunc[i][8]) setFunc(i, 8, false)
  }
  for (let i = 0; i < 8; i += 1) {
    if (!isFunc[8][n - 1 - i]) setFunc(8, n - 1 - i, false)
    if (!isFunc[n - 1 - i][8]) setFunc(n - 1 - i, 8, false)
  }

  let bitIdx = 0
  let upward = true
  for (let col = n - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1
    for (let step = 0; step < n; step += 1) {
      const r = upward ? n - 1 - step : step
      for (const c of [col, col - 1]) {
        if (!isFunc[r][c]) {
          const rawBit = stream[bitIdx] === '1'
          bitIdx += 1
          // Mask 0: (r + c) % 2 === 0
          grid[r][c] = (r + c) % 2 === 0 ? !rawBit : rawBit
        }
      }
    }
    upward = !upward
  }

  // Format info for ECC Level L (01) + Mask 0 (000) => 0b01000 ^ BCH => 0x77c4 (bits 14..0)
  let rem = 0b01000 << 10
  for (let i = 4; i >= 0; i -= 1) {
    if (rem & (1 << (i + 10))) rem ^= 0x537 << i
  }
  const fmtBits = ((0b01000 << 10) | rem) ^ 0x5412

  const tlCoords = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ]
  const otherCoords = [
    [n - 1, 8], [n - 2, 8], [n - 3, 8], [n - 4, 8], [n - 5, 8], [n - 6, 8], [n - 7, 8],
    [8, n - 8], [8, n - 7], [8, n - 6], [8, n - 5], [8, n - 4], [8, n - 3], [8, n - 2], [8, n - 1],
  ]
  for (let i = 0; i < 15; i += 1) {
    const bit = Boolean((fmtBits >> (14 - i)) & 1)
    grid[tlCoords[i][0]][tlCoords[i][1]] = bit
    grid[otherCoords[i][0]][otherCoords[i][1]] = bit
  }

  let pathD = ''
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (grid[r][c]) pathD += `M${c},${r}h1v1h-1z`
    }
  }

  return {
    size: n,
    viewBox: `-1 -1 ${n + 2} ${n + 2}`,
    pathD,
  }
}
