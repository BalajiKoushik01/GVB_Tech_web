// Analysis runs on a bounded reference thumbnail. All returned coordinates
// refer to the full resolution source, never to the thumbnail.
export type Box = { x: number; y: number; width: number; height: number };
export type Suggestion = Box & { label: string; match?: number; axis?: 'x' | 'y' };
export type Raster = { width: number; height: number; data: Uint8ClampedArray };
export const rectPins = ({ x, y, width: w, height: h }: Box) => [
  [x, y],
  [x + w - 1, y],
  [x + w - 1, y + h - 1],
  [x, y + h - 1],
];
export function groundColor({ data }: Raster) {
  const bins = new Uint32Array(4096);
  const key = (p: number) => (data[p] >> 4) * 256 + (data[p + 1] >> 4) * 16 + (data[p + 2] >> 4);
  let best = 0;
  for (let p = 0; p < data.length; p += 4) {
    const k = key(p);
    if (++bins[k] > bins[best]) best = k;
  }
  const sum = [0, 0, 0];
  for (let p = 0; p < data.length; p += 4)
    if (key(p) === best) for (let c = 0; c < 3; c++) sum[c] += data[p + c];
  return sum.map((v) => Math.round(v / bins[best]));
}
// Otsu split by RGB distance to the dominant silk, independent of light/dark zari.
export function separate(im: Raster, bias = 0, ground = groundColor(im)) {
  const { data, width, height } = im,
    dist = new Uint8Array(width * height),
    hist = new Uint32Array(256);
  let sum = 0;
  for (let i = 0; i < dist.length; i++) {
    const p = i * 4;
    const v = Math.round(
      Math.sqrt(
        ((data[p] - ground[0]) ** 2 + (data[p + 1] - ground[1]) ** 2 + (data[p + 2] - ground[2]) ** 2) / 3,
      ),
    );
    hist[v]++;
    sum += v;
    dist[i] = v;
  }
  let n = 0,
    s = 0,
    best = 0,
    split = 0;
  for (let v = 0; v < 255; v++) {
    n += hist[v];
    s += hist[v] * v;
    const other = dist.length - n;
    if (!n || !other) continue;
    const a = s / n,
      b = (sum - s) / other,
      score = n * other * (a - b) ** 2;
    if (score > best) {
      best = score;
      split = (a + b) / 2;
    }
  }
  const cutoff = Math.max(1, split * (1 - bias / 100));
  return { mask: dist.map((v) => +(v >= cutoff)), split };
}
// Find a fundamental translation by comparing actual 2D strips, rejecting
// flat backgrounds, nearly identical adjacent pixels and weaker harmonics.
function lag(mask: Uint8Array, w: number, h: number, vertical: boolean) {
  const n = vertical ? h : w,
    m = vertical ? w : h,
    step = vertical ? w : 1,
    cross = vertical ? 1 : w;
  const scores = [0],
    limit = Math.floor(n * 0.56);
  for (let d = 1; d <= limit; d++) {
    let a = 0,
      b = 0,
      ab = 0,
      total = 0;
    for (let k = 0; k < m; k += Math.ceil(m / 96))
      for (let i = k * cross, end = i + (n - d) * step; i < end; i += step) {
        const x = mask[i],
          y = mask[i + d * step];
        a += x;
        b += y;
        ab += x * y;
        total++;
      }
    scores.push((total * ab - a * b) / Math.max(1, Math.sqrt(a * b * (total - a) * (total - b))));
  }
  const peaks = scores
    .map((s, d) => ({ s, d }))
    .filter(
      ({ s, d }) =>
        d >= 4 &&
        s > 0.48 &&
        s >= scores[d - 1] &&
        s >= (scores[d + 1] ?? 0) &&
        s - Math.min(...scores.slice(1, d)) > 0.22,
    );
  const strongest = Math.max(...peaks.map((p) => p.s));
  return peaks.find((p) => p.s >= strongest - 0.085);
}
function origin(mask: Uint8Array, w: number, h: number, size: number, vertical: boolean) {
  const n = vertical ? h : w,
    m = vertical ? w : h;
  const ink = new Uint32Array(n);
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) ink[i] += mask[vertical ? i * w + k : k * w + i];
  let best = Infinity,
    pos = 0;
  for (let i = 0; i <= n - size; i++) {
    let clear = 0;
    while (clear < size / 3 && ink[i + clear] === 0 && ink[i + size - 1 - clear] === 0) clear++;
    const cost = (ink[i] + ink[i + size - 1]) / m + (Math.abs(i - (n - size) / 2) / n) * 0.07 - clear / size;
    if (cost < best) {
      pos = i;
      best = cost;
    }
  }
  return pos;
}
export function suggest(im: Raster, area: Box): Suggestion[] {
  const { width: w, height: h } = im,
    { mask, split } = separate(im);
  if (split < 5 || Math.min(w, h) < 4) return [];
  const ax = lag(mask, w, h, false),
    ay = lag(mask, w, h, true);
  const list: Suggestion[] = [];
  function add(x: number, y: number, bw: number, bh: number, label: string, match?: number) {
    const width = Math.round((bw * area.width) / w),
      height = Math.round((bh * area.height) / h);
    list.push({
      x: area.x + Math.min(area.width - width, Math.round((x * area.width) / w)),
      y: area.y + Math.min(area.height - height, Math.round((y * area.height) / h)),
      width,
      height,
      label,
      match,
    });
  }
  if (ax || ay) {
    const bw = ax?.d ?? w,
      bh = ay?.d ?? h;
    add(
      origin(mask, w, h, bw, false),
      origin(mask, w, h, bh, true),
      bw,
      bh,
      ax && ay ? 'Repeat block' : ax ? 'Horizontal strip' : 'Vertical strip',
      Math.round(Math.min(ax?.s ?? 1, ay?.s ?? 1) * 100),
    );
  }
  // Bridge tiny breaks only in the search mask. Never paint those bridges.
  const seen = new Uint8Array(mask.length),
    queue = new Int32Array(mask.length);
  const radius = Math.max(1, Math.min(3, Math.round(Math.min(w, h) / 120)));
  const parts = [];
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i] || seen[i]) continue;
    let end = 1,
      left = w,
      right = 0,
      top = h,
      bottom = 0;
    queue[0] = i;
    seen[i] = 1;
    for (let j = 0; j < end; j++) {
      const p = queue[j],
        x = p % w,
        y = Math.floor(p / w);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      for (let v = Math.max(0, y - radius); v <= Math.min(y + radius, h - 1); v++)
        for (let u = Math.max(0, x - radius); u <= Math.min(x + radius, w - 1); u++) {
          const q = v * w + u;
          if (mask[q] && !seen[q]) {
            seen[q] = 1;
            queue[end++] = q;
          }
        }
    }
    const bw = right - left + 1,
      bh = bottom - top + 1;
    if (
      left < 1 ||
      top < 1 ||
      right >= w - 1 ||
      bottom >= h - 1 ||
      end < Math.max(10, w * h * 0.0005) ||
      Math.min(bw, bh) < 4
    )
      continue;
    const centrality = 1 - Math.hypot((left + right - w) / w, (top + bottom - h) / h) * 0.3;
    parts.push({ x: left, y: top, width: bw, height: bh, score: end * centrality });
  }
  const picked: Box[] = [];
  for (const box of parts.sort((a, b) => b.score - a.score)) {
    if (
      picked.some(
        (p) =>
          Math.abs(p.width - box.width) < p.width * 0.12 && Math.abs(p.height - box.height) < p.height * 0.12,
      )
    )
      continue;
    picked.push(box);
    add(box.x - 1, box.y - 1, box.width + 2, box.height + 2, 'Butta candidate ' + picked.length);
    if (picked.length === 3) break;
  }
  return list;
}

// Recheck the coarse thumbnail lag at native resolution. A one-pixel error
// would accumulate at each join in a long border.
export function refine(im: Raster, area: Box, b: Suggestion) {
  const { data, width: w } = im;
  if (!b.match) return b;
  const radius = Math.ceil(Math.max(area.width, area.height) / 512);
  const result = { ...b };
  for (const vertical of [false, true]) {
    const key = vertical ? 'height' : 'width',
      pos = vertical ? 'y' : 'x';
    if (b[key] === area[key]) continue;
    const stride = vertical ? w : 1;
    let best = Infinity;
    const spacing = Math.max(1, Math.ceil(Math.sqrt((area.width * area.height) / 16000)));
    for (let lag = Math.max(3, b[key] - radius); lag <= Math.min(area[key] - 1, b[key] + radius); lag++) {
      let loss = 0,
        n = 0;
      const offset = lag * stride * 4;
      for (let y = area.y; y < area.y + area.height - (vertical ? lag : 0); y += spacing)
        for (let x = area.x; x < area.x + area.width - (vertical ? 0 : lag); x += spacing) {
          const p = (y * w + x) * 4;
          for (let c = p; c < p + 3; c++) loss += Math.abs(data[c] - data[c + offset]);
          n++;
        }
      const score = loss / n + 0.001 * Math.abs(lag - b[key]);
      if (score < best) {
        best = score;
        result[key] = lag;
      }
    }
    result[pos] = Math.min(
      area[pos] + area[key] - result[key],
      Math.max(area[pos], b[pos] + Math.round((b[key] - result[key]) / 2)),
    );
  }
  for (const vertical of [false, true]) {
    const key = vertical ? 'height' : 'width',
      pos = vertical ? 'y' : 'x';
    if (area[key] % result[key] === 0 && b.match >= 90)
      result[pos] = area[pos] + Math.floor((area[key] / result[key] - 1) / 2) * result[key];
  }
  return result;
}

// A lossless integer zoom has a common divisor across colour run lengths.
// Discard outer runs, which may have been truncated by a crop.
export function screenZoom(im: Raster, box: Box) {
  let divisor = 0,
    count = 0;
  const pixels = new Uint32Array(im.data.buffer, im.data.byteOffset, im.data.length / 4);
  function gcd(a: number, b: number): number {
    return b ? gcd(b, a % b) : a;
  }
  for (const vert of [false, true]) {
    const n = vert ? box.height : box.width,
      m = vert ? box.width : box.height,
      step = vert ? im.width : 1;
    for (let j = 0; j < m; j += Math.ceil(m / 40)) {
      const start = box.y * im.width + box.x + j * (vert ? 1 : im.width);
      let last = 0;
      for (let i = 1; i < n; i++) {
        const p = start + i * step;
        if (pixels[p] === pixels[p - step]) continue;
        if (last) {
          divisor = gcd(divisor, i - last);
          count++;
          if (divisor === 1) return 1;
        }
        last = i;
      }
    }
  }
  return count >= 20 &&
    divisor >= 2 &&
    divisor <= 16 &&
    box.width % divisor === 0 &&
    box.height % divisor === 0
    ? divisor
    : 1;
}

// Estimate the contiguous fabric band around the centre. Catalogue chrome
// typically has very little of the central ground colour along a whole row.
export function fabricField(im: Raster, area: Box): Box {
  const { width: w, height: h, data } = im;
  const inner = new Uint8ClampedArray(4 * Math.floor(w / 2) * Math.floor(h / 2));
  let p = 0;
  for (let y = h >> 2; y < (h >> 2) + (h >> 1); y++) {
    const start = (y * w + (w >> 2)) * 4;
    inner.set(data.subarray(start, start + 4 * (w >> 1)), p);
    p += 4 * (w >> 1);
  }
  const [r, g, b] = groundColor({ data: inner, width: w >> 1, height: h >> 1 });
  const cols = new Uint32Array(w),
    rows = new Uint32Array(h);
  for (let i = 0; i < w * h; i++) {
    const q = 4 * i;
    if ((data[q] - r) ** 2 + (data[q + 1] - g) ** 2 + (data[q + 2] - b) ** 2 < 3 * 40 ** 2) {
      cols[i % w]++;
      rows[Math.floor(i / w)]++;
    }
  }
  function span(counts: Uint32Array, other: number) {
    let start = 0,
      end = counts.length;
    while (start < end && counts[start] < other * 0.16) start++;
    while (end > start && counts[end - 1] < other * 0.16) end--;
    return end - start >= counts.length * 0.35 ? [start, end] : [0, counts.length];
  }
  const [l, rgt] = span(cols, h),
    [t, btm] = span(rows, w);
  return {
    x: area.x + Math.floor((l * area.width) / w),
    y: area.y + Math.floor((t * area.height) / h),
    width: Math.floor(((rgt - l) * area.width) / w),
    height: Math.floor(((btm - t) * area.height) / h),
  };
}

// Compensate for slow changes in illumination on folded silk. Keep the
// original distance classifier for explicit colour samples and flat artwork.
export function threadMask(im: Raster, bias: number, ground?: number[]) {
  if (ground) return separate(im, bias, ground);
  const { data, width: w, height: h } = im,
    n = w * h;
  const tones = new Set<number>();
  for (let i = 0; i < data.length && tones.size < 32; i += 4)
    tones.add(data[i] * 65536 + data[i + 1] * 256 + data[i + 2]);
  if (tones.size < 32 || n < 90) return separate(im, bias);
  const stride = w + 1,
    integral = new Float64Array(stride * (h + 1));
  const luma = new Float32Array(n);
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        p = i * 4;
      luma[i] = 0.25 * data[p] + 0.6 * data[p + 1] + 0.15 * data[p + 2];
      row += luma[i];
      integral[(y + 1) * stride + x + 1] = row + integral[y * stride + x + 1];
    }
  }
  const mean = integral[integral.length - 1] / n;
  const radius = Math.max(4, Math.round(Math.min(w, h) * 0.19));
  let energy = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const l = Math.max(x - radius, 0),
        r = Math.min(x + radius + 1, w);
      const t = Math.max(y - radius, 0),
        b = Math.min(y + radius + 1, h);
      const local =
        (integral[b * stride + r] -
          integral[b * stride + l] -
          integral[t * stride + r] +
          integral[t * stride + l]) /
        ((r - l) * (b - t));
      const i = y * w + x;
      luma[i] -= 0.76 * local + 0.24 * mean;
      energy += luma[i] * luma[i];
    }
  const sigma = Math.sqrt(energy / n);
  if (sigma < 5) return separate(im, bias);
  // Two weighted centres, with clipped highlights so a packing cord
  // doesn't become the only visible thread.
  let split = 0;
  for (let pass = 0; pass < 5; pass++) {
    let a = 0,
      b = 0,
      left = 0;
    for (const v of luma)
      if (v < split) {
        a += Math.max(-2.5 * sigma, v);
        left++;
      } else b += Math.min(2.5 * sigma, v);
    if (!left || left === n) return separate(im, bias);
    split = (a / left + b / (n - left)) / 2;
  }
  const threshold = split - (sigma * bias) / 50;
  return { mask: Uint8Array.from(luma, (v) => +(v >= threshold)), split: sigma };
}
