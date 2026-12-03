// PWA 아이콘 PNG 생성기 (외부 의존성 없이 node 내장 zlib만 사용).
// 사용: node scripts/generate-icons.mjs  -> public/icons/*.png
// 디자인: 남색 타일(#23396b) 위 형광펜 노랑(#fbe870) 카드, 오른쪽 위에 한입 베어 문 자국 3개.
// 좌표는 256 단위 설계 그리드 기준이며 public/favicon.svg와 같은 도형이다.
// maskable은 카드를 더 작게 그려 중앙 반지름 40%(안전 영역) 안에 들어간다.
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const BG = [0x23, 0x39, 0x6b]
const FG = [0xfb, 0xe8, 0x70]
const SS = 4 // 슈퍼샘플링 (안티앨리어싱)

// 카드: (24,24)~(232,232), 모서리 반경 48. 자국: 아래 점들을 반경 25 호로 잇는다.
const CARD = { min: 24, max: 232, radius: 48 }
const BITE_POINTS = [
  [144, 24],
  [168, 60],
  [198, 84],
  [232, 108],
]
const BITE_RADIUS = 25

// 두 점을 지나는 반경 r 원의 중심 중 오른쪽 위(카드 바깥 쪽)에 있는 것
function biteCenter([x1, y1], [x2, y2]) {
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2
  const dx = x2 - x1
  const dy = y2 - y1
  const half = Math.hypot(dx, dy) / 2
  const h = Math.sqrt(BITE_RADIUS ** 2 - half ** 2)
  const nx = dy / (2 * half)
  const ny = -dx / (2 * half)
  return [mx + nx * h, my + ny * h]
}
const BITE_CENTERS = BITE_POINTS.slice(1).map((p, i) => biteCenter(BITE_POINTS[i], p))
// 자국 줄과 오른쪽 위 모서리로 둘러싼 영역(원 사이 틈까지 지운다)
const BITE_POLYGON = [...BITE_POINTS, [CARD.max, CARD.min]]

function insideRoundedRect(x, y) {
  const { min, max, radius } = CARD
  if (x < min || x > max || y < min || y > max) return false
  const cx = Math.min(Math.max(x, min + radius), max - radius)
  const cy = Math.min(Math.max(y, min + radius), max - radius)
  return Math.hypot(x - cx, y - cy) <= radius
}

function insidePolygon(x, y, polygon) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

function insideMark(x, y) {
  if (!insideRoundedRect(x, y)) return false
  if (insidePolygon(x, y, BITE_POLYGON)) return false
  return !BITE_CENTERS.some(([cx, cy]) => Math.hypot(x - cx, y - cy) < BITE_RADIUS)
}

// scale: 256 그리드 카드(208)가 이미지 한 변에서 차지하는 비율
function render(size, scale) {
  const unit = (size * scale) / 208 // 그리드 1단위가 차지하는 픽셀 수
  const offset = (size - 256 * unit) / 2
  const raw = Buffer.alloc(size * (size * 3 + 1))
  let o = 0
  for (let y = 0; y < size; y++) {
    raw[o++] = 0 // filter: none
    for (let x = 0; x < size; x++) {
      let hit = 0
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const gx = (x + (sx + 0.5) / SS - offset) / unit
          const gy = (y + (sy + 0.5) / SS - offset) / unit
          if (insideMark(gx, gy)) hit++
        }
      }
      const t = hit / (SS * SS)
      for (let c = 0; c < 3; c++) raw[o++] = Math.round(BG[c] + (FG[c] - BG[c]) * t)
    }
  }
  return raw
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

function png(size, scale) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // color type: RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(render(size, scale), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const outDir = path.resolve(import.meta.dirname, '../public/icons')
mkdirSync(outDir, { recursive: true })
// [크기, 카드 비율]. maskable은 카드 대각선 절반이 반지름 40% 안에 들도록 0.5
const targets = {
  'icon-192.png': [192, 0.62],
  'icon-512.png': [512, 0.62],
  'icon-maskable-512.png': [512, 0.5],
  'apple-touch-icon.png': [180, 0.62],
}
for (const [name, [size, scale]] of Object.entries(targets)) {
  writeFileSync(path.join(outDir, name), png(size, scale))
  console.log(`wrote ${name} (${size}x${size})`)
}
