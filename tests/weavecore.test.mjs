import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bmp } from '../src/app/tools/weavecore/model.ts';
import { readIndexedBmp } from '../src/app/tools/weavecore/indexed-bmp.ts';

test('trial preserves duplicate RGB slots and odd-width row ordering', () => {
  const palette = [[0, 0, 0], [210, 160, 30], [210, 160, 30]];
  const pixels = Uint8Array.from([0, 1, 2, 2, 1, 0]);
  const encoded = bmp({ width: 3, height: 2, palette, pixels });
  const imported = readIndexedBmp(encoded.buffer);
  assert.deepEqual(imported.palette.slice(0, 3), palette);
  assert.deepEqual(Array.from(pixels, (_, i) => imported.indexAt(i % 3, Math.floor(i / 3))), [...pixels]);
  assert.throws(() => readIndexedBmp(encoded.buffer.slice(0, -1)));
});

test('repeat detection recovers a two-axis fabric period and rejects flat ground', async () => {
  const { detectRepeat } = await import('../src/app/tools/weavecore/repeat-detection.ts');
  const width = 40, height = 30;
  const signal = Uint8Array.from({ length: width * height }, (_, i) => {
    const x = i % width % 10;
    const y = Math.floor(i / width) % 6;
    return x >= 2 && x <= 5 && y >= 1 && y <= 2 ? 210 : 25;
  });
  assert.deepEqual(detectRepeat(signal, width, height), { columns: 10, rows: 6 });
  assert.deepEqual(detectRepeat(new Uint8Array(width * height).fill(100), width, height), { columns: null, rows: null });
});

test('adaptive palette keeps dark motif distinct from dark ground at eight colors', async () => {
  const { adaptivePalette } = await import('../src/app/tools/weavecore/photo-palette.ts');
  const colors = Uint8Array.from({ length: 3072 }, (_, offset) => {
    const cell = Math.floor(offset / 3);
    return (cell % 23 === 0 ? 107 : 25) + cell % 11 + offset % 3;
  });
  const result = adaptivePalette(colors, 8);
  assert.ok(result.palette.length <= 8);
  assert.ok(result.palette[result.pixels[0]][0] > 100);
  assert.ok(result.palette[result.pixels[1]][0] < 40);
  assert.notEqual(result.pixels[0], result.pixels[1]);
});

test('palette reduction keeps exact tones when they fit the selected budget', async () => {
  const { adaptivePalette } = await import('../src/app/tools/weavecore/photo-palette.ts');
  const result = adaptivePalette(Uint8Array.of(20, 12, 25, 23, 13, 27, 20, 12, 25), 2);
  assert.deepEqual(result.palette, [[20, 12, 25], [23, 13, 27]]);
  assert.deepEqual([...result.pixels], [0, 1, 0]);
  assert.equal(result.error, 0);
});

test('masked repeat recovery keeps observations, fills consensus and flags disagreement', async () => {
  const { reconstructRepeat, CellSource } = await import('../src/lib/weavecore/reconstruct-repeat.ts');
  const copy = (indices, observed) => ({ indices: Uint8Array.from(indices), observed: Uint8Array.from(observed) });
  const ref = copy([0, 8, 8, 8, 8], [1, 0, 0, 0, 0]);
  const result = reconstructRepeat(ref, [
    copy([9, 0, 1, 1, 2], [1, 1, 1, 1, 0]),
    copy([9, 0, 2, 2, 2], [1, 1, 1, 1, 1]),
    copy([9, 0, 2, 3, 2], [1, 1, 1, 1, 0]),
  ]);
  const { Observed, MatchingRepeats, Unresolved } = CellSource;
  assert.deepEqual([...result.indices], [0, 0, 0, 0, 0]);
  assert.deepEqual([...result.source], [Observed, MatchingRepeats, Unresolved, Unresolved, Unresolved]);
  assert.deepEqual([...result.support], [1, 3, 0, 0, 0]);
  assert.deepEqual([...ref.indices], [0, 8, 8, 8, 8]);
});

test('repeat detection ignores masked obstruction colors', async () => {
  const { detectRepeat } = await import('../src/app/tools/weavecore/repeat-detection.ts');
  const width = 48, height = 24;
  const observed = Uint8Array.from({ length: width * height }, (_, i) => i % width < 7 && i < width * 6 ? 0 : 1);
  const signal = Uint8Array.from(observed, (valid, i) => valid
    ? (i % width % 8 < 3 && Math.floor(i / width) % 8 < 3 ? 210 : 35)
    : 12 + i % 111);
  assert.deepEqual(detectRepeat(signal, width, height, observed), { columns: 8, rows: 8 });
});

test('tiling to exact dimensions keeps indexed dots and crops the final copies', async () => {
  const { tileToSize } = await import('../src/app/tools/weavecore/model.ts');
  const input = { width: 2, height: 2, pixels: Uint8Array.of(0, 1, 2, 3),
    palette: [[0, 0, 0], [10, 10, 10], [20, 20, 20], [30, 30, 30]],
    names: ['A', 'B', 'C', 'D'], regions: [] };
  const panel = tileToSize(input, 5, 3);
  assert.deepEqual([panel.width, panel.height], [5, 3]);
  assert.deepEqual([...panel.pixels], [0, 1, 0, 1, 0, 2, 3, 2, 3, 2, 0, 1, 0, 1, 0]);
  assert.deepEqual(panel.palette, input.palette);
  assert.throws(() => tileToSize(input, 5000, 5000));
});

test('photo analysis rejects a crop outside the saree and crossing a concave panel', async () => {
  const { analysisSchema, cropInsidePanel } = await import('../src/lib/weavecore/photo-analysis.ts');
  const outline = [[100, 100], [900, 100], [900, 900], [100, 900]];
  const panel = { kind: 'pallu', outline, crop: [[200, 200], [700, 200], [700, 700], [200, 700]] };
  assert.equal(analysisSchema.safeParse({ saree: [outline], panels: [panel], zari: [] }).success, true);
  assert.equal(cropInsidePanel(panel, [outline]), true);
  assert.equal(cropInsidePanel(panel, []), false);
  assert.equal(cropInsidePanel({ ...panel, outline: [[100, 100], [900, 100], [900, 900], [450, 450], [100, 900]] }, [outline]), false);
  assert.equal(cropInsidePanel({ ...panel, crop: [panel.crop[0], panel.crop[2], panel.crop[1], panel.crop[3]] }, [outline]), false);
  assert.equal(analysisSchema.safeParse({ saree: [outline], panels: [{ ...panel, kind: 'person' }], zari: [] }).success, false);
});

test('native transforms preserve duplicate RGB slot identities and named regions', async () => {
  const { rotateQuarter, resizeIndexed, paintSelection } = await import('../src/app/tools/weavecore/model.ts');
  const d = {
    schema: 'weavecore.indexed.v1', width: 3, height: 2, palette: [[0,0,0],[10,20,30],[10,20,30]],
    names: ['Ground','Zari A','Zari B'], pixels: Uint8Array.of(0,1,2,2,1,0),
    regions: [{ name: 'Border', x: 0, y: 0, width: 2, height: 1 }],
    provenance: {}, report: { used_colors: 3, rgb_mae: null, exact_sampled_rgb: null, notes: [] },
  };
  const r = rotateQuarter(d, true);
  assert.deepEqual([...r.pixels], [2,0,1,1,0,2]);
  assert.deepEqual(r.regions, [{ name: 'Border', x: 1, y: 0, width: 1, height: 2 }]);
  assert.deepEqual(rotateQuarter(r, false), d);
  const padded = resizeIndexed(d, 4, 2, 'canvas', 2);
  assert.deepEqual([...padded.pixels], [0,1,2,2,2,1,0,2]);
  assert.deepEqual(resizeIndexed(d, 6, 1, 'scale', 0).pixels, Uint8Array.of(0,0,1,1,2,2));
  assert.deepEqual([...paintSelection(d, d.regions[0], 2).pixels], [2,2,2,2,1,0]);
  assert.throws(() => resizeIndexed(d, 10000, 10000, 'scale', 0), /four million/);
  assert.deepEqual(d.pixels, Uint8Array.of(0,1,2,2,1,0));
});

test('layer composites keep unchanged duplicate slots and reject ambiguous, new or transparent colors', async () => {
  const { applyExactComposite } = await import('../src/app/tools/weavecore/model.ts');
  const design = {
    width: 3, height: 1, palette: [[0,0,0],[20,30,40],[20,30,40]],
    names: ['Ground','Zari A','Zari B'], regions: [], pixels: Uint8Array.of(0,1,2),
  };
  const image = Uint8ClampedArray.of(0,0,0,255,20,30,40,255,20,30,40,255);
  assert.deepEqual(applyExactComposite(design, 3, 1, image).pixels, design.pixels);
  image.set([0,0,0,255], 8);
  assert.deepEqual([...applyExactComposite(design, 3, 1, image).pixels], [0,1,0]);
  image.set([20,30,40,255], 0);
  assert.throws(() => applyExactComposite(design, 3, 1, image), /more than one yarn slot/);
  image[0] = 29;
  assert.throws(() => applyExactComposite(design, 3, 1, image), /new colors/);
  image[3] = 0;
  assert.throws(() => applyExactComposite(design, 3, 1, image), /transparency/);
  assert.throws(() => applyExactComposite(design, 1, 3, image), /different dimensions/);
});

test('exact repeat extracts the smallest tile and verifies partial final copies', async () => {
  const { extractExactRepeat, tileToSize } = await import('../src/app/tools/weavecore/model.ts');
  const tile = {
    schema: 'weavecore.indexed.v1', width: 3, height: 2,
    palette: [[0,0,0],[255,255,0],[255,255,0]], names: ['Ground','Gold A','Gold B'],
    pixels: Uint8Array.of(0,1,2,2,0,1), regions: [], provenance: {},
    report: { used_colors: 3, rgb_mae: 0, exact_sampled_rgb: true, notes: [] },
  };
  const full = tileToSize(tile, 10, 7);
  const r = extractExactRepeat(full);
  assert.deepEqual([r.width,r.height], [3,2]);
  assert.deepEqual(r.pixels, tile.pixels);
  assert.deepEqual(tileToSize(r, 10, 7).pixels, full.pixels);
  assert.throws(() => extractExactRepeat(tile), /No exact repeat/);
  assert.throws(() => extractExactRepeat({ ...full, pixels: new Uint8Array(70) }), /solid color/);
});

test('exact repeat native source geometry rejects skew and keeps inclusive crop pixels', async () => {
  const { nativePixelBounds } = await import('../src/app/tools/weavecore/model.ts');
  assert.deepEqual(nativePixelBounds(10,7,[]), {x:0,y:0,width:10,height:7});
  assert.deepEqual(nativePixelBounds(10,7,[[2,1],[5,1],[5,4],[2,4]]), {x:2,y:1,width:4,height:4});
  assert.throws(() => nativePixelBounds(10,7,[[2,1],[5,2],[5,4],[2,4]]), /straight rectangular/);
  assert.throws(() => nativePixelBounds(10,7,[[2,1],[10,1],[10,4],[2,4]]), /source rectangle/);
});
