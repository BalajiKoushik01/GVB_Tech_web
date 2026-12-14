import type { Box, Raster, Suggestion } from './detect';

// A folded saree may show several independent sections and a packaging tie.
// Find translation peaks within narrow strips, on both fabric orientations.
// Normalising the local contrast suppresses broad folds and lighting gradients.
export function bandRepeats(im: Raster, area: Box): Suggestion[] {
  const { width: w, height: h, data } = im;
  if (Math.min(w, h) < 65) return [];
  const stride = w + 1;
  const integral = new Float64Array(stride * (h + 1)),
    signal = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    let sum = 0;
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      signal[p] = 0.24 * data[4 * p] + 0.61 * data[4 * p + 1] + 0.15 * data[4 * p + 2];
      sum += signal[p];
      integral[(y + 1) * stride + x + 1] = integral[y * stride + x + 1] + sum;
    }
  }
  const r = Math.max(4, Math.round(Math.min(w, h) * 0.036));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const l = Math.max(x - r, 0),
        t = Math.max(y - r, 0),
        right = Math.min(x + r + 1, w),
        bottom = Math.min(y + r + 1, h);
      const avg =
        (integral[bottom * stride + right] -
          integral[bottom * stride + l] -
          integral[t * stride + right] +
          integral[t * stride + l]) /
        ((right - l) * (bottom - t));
      const p = y * w + x;
      signal[p] = Math.max(-70, Math.min(70, signal[p] - avg));
    }
  const proposals: (Suggestion & { score: number })[] = [];
  for (const vertical of [true, false]) {
    const n = vertical ? h : w,
      m = vertical ? w : h,
      step = vertical ? w : 1,
      cross = vertical ? 1 : w;
    const span = Math.max(14, Math.round(Math.min(n, m) * 0.115)),
      margin = Math.floor(n * 0.13);
    const limit = Math.floor(n * 0.42),
      jump = Math.max(2, Math.floor(n / 80));
    const scores = new Float32Array(limit + 1);
    for (let start = Math.floor(m * 0.055); start + span < m * 0.95; start += Math.floor(span * 0.34)) {
      // Only compare the within-line variation. A stationary straight rib or
      // string cannot by itself explain a repeated decorative pattern.
      const lines = [];
      for (let x = start; x < start + span; x += Math.max(1, Math.floor(span / 10))) {
        const line = new Float32Array(n);
        let mean = 0;
        for (let y = margin; y < n - margin; y++) mean += signal[x * cross + y * step];
        mean /= n - 2 * margin;
        for (let y = margin; y < n - margin; y++) line[y] = signal[x * cross + y * step] - mean;
        lines.push(line);
      }
      let best = 0,
        pitch = 0,
        quality = 0;
      for (let lag = 1; lag <= limit; lag++) {
        let dot = 0,
          a = 0,
          b = 0,
          count = 0;
        for (const line of lines)
          for (let y = margin; y < n - margin - lag; y += jump) {
            const first = line[y],
              second = line[y + lag];
            a += first * first;
            b += second * second;
            dot += first * second;
            count++;
          }
        const corr = dot / Math.max(1, Math.sqrt(a * b));
        scores[lag] = corr;
        if (lag < Math.max(8, Math.floor(n * 0.036)) || corr < 0.37) continue;
        const strength = Math.sqrt(Math.min(a, b) / count);
        if (strength < 9) continue;
        const contrast = corr - Math.min(...scores.slice(Math.floor(lag * 0.45), Math.floor(lag * 0.88)));
        if (contrast < 0.34) continue;
        const merit =
          corr * Math.min(1, strength / 22) * Math.min(1, lag / 22) ** 0.5 * (1 - (lag / n) * 0.24);
        if (merit > best) {
          best = merit;
          pitch = lag;
          quality = corr;
        }
      }
      if (!pitch || best < 0.29) continue;
      // Extend the candidate to neighbouring lines that support the same lag.
      function agreement(x: number) {
        let dot = 0,
          a = 0,
          b = 0;
        for (let k = x; k < Math.min(m, x + 3); k++)
          for (let y = margin; y < n - margin - pitch; y++) {
            const i = k * cross + y * step,
              first = signal[i],
              second = signal[i + pitch * step];
            dot += first * second;
            a += first * first;
            b += second * second;
          }
        return dot / Math.max(1, Math.sqrt(a * b));
      }
      let l = start,
        right = start + span;
      const threshold = Math.max(0.19, quality * 0.49);
      while (l > 3 && start - l < span * 2 && agreement(l - 3) >= threshold) l -= 3;
      while (right < m - 3 && right - start < span * 3 && agreement(right) >= threshold) right += 3;
      while (l < right - 12 && agreement(l) < threshold) l++;
      while (right > l + 12 && agreement(right - 3) < threshold) right--;
      // Avoid cutting through a high-contrast feature when placing a seam.
      let pos = margin,
        cost = Infinity;
      for (let y = margin; y + pitch < n - margin; y++) {
        let ink = 0;
        for (let k = l; k < right; k++) {
          const i = k * cross + y * step;
          ink +=
            Math.abs(signal[i]) +
            Math.abs(signal[i + pitch * step]) +
            Math.abs(signal[i] - signal[i + pitch * step]);
        }
        const loss = ink / (right - l) + (Math.abs(y - (n - pitch) / 2) * 56) / n;
        if (loss < cost) {
          pos = y;
          cost = loss;
        }
      }
      const sx = area.width / w,
        sy = area.height / h;
      const width = Math.round((vertical ? right - l : pitch) * sx),
        height = Math.round((vertical ? pitch : right - l) * sy);
      const x = area.x + Math.min(area.width - width, Math.round((vertical ? l : pos) * sx));
      const y = area.y + Math.min(area.height - height, Math.round((vertical ? pos : l) * sy));
      proposals.push({
        x,
        y,
        width,
        height,
        label: vertical ? 'Border · down' : 'Border · across',
        axis: vertical ? 'y' : 'x',
        match: Math.round(quality * 100),
        score: best * Math.min(1.18, Math.sqrt((right - l) / span)),
      });
    }
  }
  const result: Suggestion[] = [];
  for (const q of proposals.sort((a, b) => b.score - a.score)) {
    if (
      result.some(
        (s) =>
          s.axis === q.axis &&
          (s.axis === 'y'
            ? Math.min(s.x + s.width, q.x + q.width) - Math.max(s.x, q.x) > 0.4 * Math.min(s.width, q.width)
            : Math.min(s.y + s.height, q.y + q.height) - Math.max(s.y, q.y) >
              0.4 * Math.min(s.height, q.height)),
      )
    )
      continue;
    result.push(q);
    if (result.length === 4) break;
  }
  return result;
}
