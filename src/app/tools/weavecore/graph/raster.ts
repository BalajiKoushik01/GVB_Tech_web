import { Box, Raster, threadMask } from './detect';
import { Design, RGB, sizeOK } from '../model';

export function raster(image: HTMLImageElement, area: Box, max = 512): ImageData {
  const c = document.createElement('canvas'),
    ratio = Math.min(1, max / Math.max(area.width, area.height));
  c.width = Math.max(1, Math.round(area.width * ratio));
  c.height = Math.max(1, Math.round(area.height * ratio));
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, c.width, c.height);
  return ctx.getImageData(0, 0, c.width, c.height);
}
export function readBMP(buffer: ArrayBuffer, w: number, h: number) {
  const v = new DataView(buffer);
  if (v.byteLength < 54 || v.getUint16(0, true) !== 19778 || v.getUint16(28, true) !== 8) return;
  const offset = v.getUint32(10, true),
    stride = (w + 3) & ~3,
    head = v.getUint32(14, true),
    count = v.getUint32(46, true) || 256;
  if (
    head < 40 ||
    v.getUint32(30, true) ||
    count > 256 ||
    14 + head + 4 * count > offset ||
    offset + w + (h - 1) * stride > v.byteLength ||
    w !== v.getInt32(18, true) ||
    h !== Math.abs(v.getInt32(22, true))
  )
    throw Error('Save the image as an uncompressed 8-bit BMP and try again.');
  const palette = Array.from(
    { length: count },
    (_, i) => [2, 1, 0].map((c) => v.getUint8(14 + head + i * 4 + c)) as RGB,
  );
  const bottom = v.getInt32(22, true) > 0;
  return {
    palette,
    index: (x: number, y: number) => v.getUint8(offset + (bottom ? h - 1 - y : y) * stride + x),
  };
}
function transform(points: number[][], w: number, h: number) {
  const [[a, b], [c, d], [e, f], [g, k]] = points;
  if (
    points.some(([x, y], i) => {
      const [x1, y1] = points[(i + 1) % 4],
        [x2, y2] = points[(i + 2) % 4];
      return (
        !Number.isFinite(x + y) ||
        x < 0 ||
        x >= w ||
        y < 0 ||
        y >= h ||
        (x1 - x) * (y2 - y1) - (x2 - x1) * (y1 - y) <= 0
      );
    })
  )
    throw Error('Pin four corners clockwise starting at the top left.');
  const A = c - e,
    B = g - e,
    C = a - c + e - g,
    D = d - f,
    E = k - f,
    F = b - d + f - k;
  const u = (C * E - B * F) / (A * E - B * D),
    v = (A * F - C * D) / (A * E - B * D);
  return (x: number, y: number) => {
    const z = 1 + u * x + v * y;
    return [
      Math.round((a + (c * (1 + u) - a) * x + (g * (1 + v) - a) * y) / z),
      Math.round((b + (d * (1 + u) - b) * x + (k * (1 + v) - b) * y) / z),
    ];
  };
}
export function sample(
  im: Raster,
  box: Box,
  points: number[][],
  width: number,
  height: number,
  indexed?: ReturnType<typeof readBMP>,
) {
  if (!sizeOK(width, height)) throw Error('Choose up to four million cells.');
  const warp = points.length === 4 ? transform(points, im.width, im.height) : null;
  const data = new Uint8ClampedArray(width * height * 4),
    slots = indexed ? new Uint8Array(width * height) : undefined;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const [sx, sy] = warp
        ? warp(width === 1 ? 0.5 : x / (width - 1), height === 1 ? 0.5 : y / (height - 1))
        : [
            box.x + Math.floor(((x + 0.5) * box.width) / width),
            box.y + Math.floor(((y + 0.5) * box.height) / height),
          ];
      const i = y * width + x,
        p = (sx + sy * im.width) * 4;
      if (im.data[p + 3] !== 255) throw Error('Flatten transparency onto the silk ground before extracting.');
      for (let c = 0; c < 4; c++) data[i * 4 + c] = im.data[p + c];
      if (indexed && slots) {
        slots[i] = indexed.index(sx, sy);
        if (!indexed.palette[slots[i]]) throw Error('Invalid palette index.');
      }
    }
  return { data, width, height, slots, palette: indexed?.palette };
}
type Sample = ReturnType<typeof sample>;
export function graph(
  im: Sample,
  mode: string,
  colors: number,
  bias: number,
  clean: boolean,
  ground?: number[],
): Design {
  const { width, height, data } = im;
  const pixels = new Uint8Array(width * height);
  let palette: RGB[] = [];
  const notes: string[] = [];
  if (mode === 'zari') {
    const { mask, split } = threadMask(im, bias, ground);
    if (split < 1) throw Error('No contrast found. Select a larger area with both ground and motif.');
    pixels.set(mask);
    if (clean)
      for (let y = 1; y < height - 1; y++)
        for (let x = 1; x < width - 1; x++) {
          const i = y * width + x;
          let neighbours = 0;
          for (let j = -1; j <= 1; j++)
            for (let k = -1; k <= 1; k++) neighbours += +(mask[i] === mask[i + j * width + k]);
          if (neighbours === 1) pixels[i] = 1 - mask[i];
        }
    const sums = [
        [0, 0, 0],
        [0, 0, 0],
      ],
      count = [0, 0];
    pixels.forEach((s, i) => {
      count[s]++;
      for (let c = 0; c < 3; c++) sums[s][c] += data[i * 4 + c];
    });
    if (!count[0] || !count[1])
      throw Error('Only one tone detected. Adjust sensitivity or sample the ground again.');
    palette = sums.map((sum, i) => sum.map((v) => Math.round(v / count[i])) as RGB);
    notes.push('Estimated ground and zari. Sample a ground colour if reversed. Verify fine lines and gaps.');
  } else if (mode === 'preserve' && im.slots && im.palette) {
    pixels.set(im.slots);
    palette = im.palette;
  } else {
    if (!Number.isInteger(colors) || colors < 2 || colors > 256) throw Error('Choose 2 to 256 colours.');
    const reduce = mode === 'reduce';
    const bins = new Map<number, number>();
    const key = (p: number) =>
      ((data[p] << 16) | (data[p + 1] << 8) | data[p + 2]) & (reduce ? 0xf8f8f8 : 0xffffff);
    for (let p = 0; p < data.length; p += 4) {
      const k = key(p);
      bins.set(k, (bins.get(k) ?? 0) + 1);
      if (!reduce && bins.size > 256)
        throw Error('More than 256 colours. Choose silk and zari or a reduced palette.');
    }
    if (reduce) {
      // Weighted median cut on a bounded histogram. Average original RGB below.
      const group = (keys: number[]) => {
        let span = -1,
          shift = 0;
        for (const c of [0, 8, 16]) {
          let lo = 255,
            hi = 0;
          for (const k of keys) {
            const v = (k >> c) & 255;
            lo = Math.min(v, lo);
            hi = Math.max(v, hi);
          }
          if (hi - lo > span) {
            span = hi - lo;
            shift = c;
          }
        }
        const mass = keys.reduce((s, k) => s + bins.get(k)!, 0);
        return { keys, shift, mass, score: span * Math.sqrt(mass) };
      };
      const groups = [group([...bins.keys()])];
      while (groups.length < colors && groups.length < bins.size) {
        groups.sort((a, b) => a.score - b.score);
        const { keys, shift, mass } = groups.pop()!;
        keys.sort((a, b) => ((a >> shift) & 255) - ((b >> shift) & 255));
        let mid = 0,
          s = 0;
        while (mid < keys.length - 1 && s < mass / 2) s += bins.get(keys[mid++])!;
        groups.push(group(keys.slice(0, mid)), group(keys.slice(mid)));
      }
      groups.forEach(({ keys }, i) => {
        keys.forEach((k) => bins.set(k, i));
        palette.push([0, 0, 0]);
      });
    } else
      for (const k of bins.keys()) {
        bins.set(k, palette.length);
        palette.push([0, 0, 0]);
      }
    const counts = new Uint32Array(palette.length);
    for (let i = 0; i < pixels.length; i++) {
      const s = bins.get(key(i * 4))!;
      pixels[i] = s;
      counts[s]++;
      for (let c = 0; c < 3; c++) palette[s][c] += data[i * 4 + c];
    }
    palette.forEach((rgb, i) => rgb.forEach((v, c) => (rgb[c] = Math.round(v / counts[i]))));
  }
  let error = 0;
  pixels.forEach((s, i) => {
    for (let c = 0; c < 3; c++) error += Math.abs(palette[s][c] - data[i * 4 + c]);
  });
  return {
    schema: 'weavecore.indexed.v1',
    width,
    height,
    pixels,
    palette,
    names: mode === 'zari' ? ['Silk ground', 'Zari'] : palette.map((_, i) => 'Color ' + i),
    regions: [],
    provenance: { mode, colors, bias, clean, ground },
    report: {
      used_colors: new Set(pixels).size,
      rgb_mae: error / (pixels.length * 3),
      exact_sampled_rgb: error === 0,
      notes,
    },
  };
}
export function render(d: Design, el: HTMLCanvasElement) {
  el.width = d.width;
  el.height = d.height;
  const ctx = el.getContext('2d')!,
    data = ctx.createImageData(d.width, d.height);
  d.pixels.forEach((s, i) => {
    const c = d.palette[s];
    data.data[i * 4] = c[0];
    data.data[i * 4 + 1] = c[1];
    data.data[i * 4 + 2] = c[2];
    data.data[i * 4 + 3] = 255;
  });
  ctx.putImageData(data, 0, 0);
}

// Compare aligned visible repeats only. Strict majority required for changes.
// Retain disagreements as a review overlay, outside the indexed artwork.
export function recover(
  d: Design,
  im: Raster,
  box: Box,
  area: Box,
  bias: number,
  ground?: number[],
  axis?: 'x' | 'y',
) {
  const votes = new Uint8Array(d.pixels),
    n = votes.length;
  const offsets = [];
  for (let y = -2; y <= 2; y++)
    for (let x = -2; x <= 2; x++) {
      if ((!x && !y) || (axis === 'x' && y) || (axis === 'y' && x)) continue;
      const a = box.x + x * box.width,
        b = box.y + y * box.height;
      if (
        a >= area.x &&
        b >= area.y &&
        a + box.width <= area.x + area.width &&
        b + box.height <= area.y + area.height
      )
        offsets.push({ x: a, y: b, width: box.width, height: box.height, distance: x * x + y * y });
    }
  let copies = 1;
  for (const other of offsets.sort((a, b) => a.distance - b.distance).slice(0, 8)) {
    if (n * (copies + 1) > 12000000) break;
    const candidate = sample(im, other, [], d.width, d.height);
    const { mask, split } = threadMask(candidate, bias, ground);
    if (split < 4) continue;
    let both = 0,
      total = 0;
    for (let i = 0; i < n; i++) {
      both += mask[i] * d.pixels[i];
      total += mask[i] + d.pixels[i];
    }
    // Require agreement on both threads, even on zari-heavy panels.
    const groundTotal = 2 * n - total;
    if (!total || !groundTotal || (2 * both) / total < 0.62 || (2 * (n - total + both)) / groundTotal < 0.62)
      continue;
    copies++;
    for (let i = 0; i < n; i++) votes[i] += mask[i];
  }
  const bits = new Uint8Array(Math.ceil(n / 8));
  let disputed = 0,
    changed = 0;
  for (let i = 0; i < n; i++) {
    if (votes[i] === 0 || votes[i] === copies) continue;
    bits[i >> 3] |= 1 << (i % 8);
    disputed++;
    if (copies < 3 || votes[i] * 2 === copies) continue;
    const majority = +(votes[i] * 2 > copies);
    if (d.pixels[i] !== majority) {
      changed++;
      d.pixels[i] = majority;
    }
  }
  let binary = '';
  for (let i = 0; i < bits.length; i += 8192) binary += String.fromCharCode(...bits.subarray(i, i + 8192));
  if (disputed) d.provenance.review = btoa(binary);
  d.provenance.copies = copies;
  d.provenance.changed = changed;
  d.provenance.disputed = disputed;
  if (copies < 3)
    d.report.notes.push('Too few aligned copies to replace cells. Original selection retained.');
  if (changed) {
    d.report.exact_sampled_rgb = false;
    d.report.rgb_mae = null;
  }
  return d;
}
