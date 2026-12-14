/* eslint-disable @next/next/no-img-element -- browser-local references require original geometry */
import { bandRepeats } from './bands';
import React, { useState, useEffect, useRef } from 'react';
import { Box, Suggestion, suggest, rectPins, refine, screenZoom, fabricField } from './detect';
import { graph, raster, sample, readBMP, render, recover } from './raster';
import { sizeOK, Design, validRegion } from '../model';
import { NumberField } from './fields';
import { ScanLine, Pipette, ArrowRight } from 'lucide-react';

const empty = { x: 0, y: 0, width: 0, height: 0 };
function fit(b: Box) {
  const ratio = Math.min(1, Math.sqrt(4000000 / (b.width * b.height)), 16384 / Math.max(b.width, b.height));
  return [Math.max(1, Math.floor(b.width * ratio)), Math.max(1, Math.floor(b.height * ratio))];
}
export default function Reference({
  file,
  url,
  install,
  open,
  fail,
  auto,
}: {
  auto: boolean;
  file: File;
  url: string;
  install: (d: Design) => void;
  open: () => void;
  fail: (msg: string) => void;
}) {
  const [full, setFull] = useState(empty),
    [box, setBox] = useState(empty);
  const [width, setWidth] = useState(240),
    [height, setHeight] = useState(480);
  const [mode, setMode] = useState('preserve'),
    [colors, setColors] = useState(6);
  const [bias, setBias] = useState(0),
    [clean, setClean] = useState(false),
    [ground, setGround] = useState<number[]>();
  const [list, setList] = useState<Suggestion[]>([]),
    [pins, setPins] = useState<number[][]>([]);
  const [tool, setTool] = useState('box'),
    [busy, setBusy] = useState(false),
    [zoom, setZoom] = useState(1);
  const [searchArea, setSearchArea] = useState(empty),
    [combine, setCombine] = useState(true);
  const [autoRun, setAutoRun] = useState(false);
  const matching = list.find(
    (item) =>
      item.match &&
      item.x === box.x &&
      item.y === box.y &&
      item.width === box.width &&
      item.height === box.height,
  );
  const [hint, setHint] = useState(''),
    [unreadable, setUnreadable] = useState(false);
  const image = useRef<HTMLImageElement>(null),
    preview = useRef<HTMLCanvasElement>(null),
    start = useRef<number[] | null>(null);
  const valid = validRegion({ ...box, name: '' }, full.width, full.height);
  const area = valid ? box : full;
  const isFull = area.width === full.width && area.height === full.height;
  const native = useRef<ImageData | null>(null);
  function original() {
    if (!native.current)
      native.current = raster(
        image.current!,
        { x: 0, y: 0, width: image.current!.naturalWidth, height: image.current!.naturalHeight },
        Infinity,
      );
    return native.current;
  }
  function pick(b: Suggestion) {
    const scale = screenZoom(original(), b);
    select(b, scale);
    setHint(
      scale > 1
        ? 'Estimated ' + scale + '× screenshot zoom from colour runs. Verify output dimensions.'
        : 'Review the box and set the output dimensions.',
    );
  }
  function select(b: Box, scale = 1) {
    setBox({ x: b.x, y: b.y, width: b.width, height: b.height });
    setTool('box');
    setPins([]);
    const [w, h] = fit({ ...b, width: Math.round(b.width / scale), height: Math.round(b.height / scale) });
    setWidth(w);
    setHeight(h);
  }
  function find(b: Box) {
    if (!image.current || !b.width) return;
    const thumbnail = raster(image.current, b);
    let found = suggest(thumbnail, b).map((item) => (item.match ? refine(original(), b, item) : item));
    // Shopping screenshots often mix a drape, background and app controls.
    // Look for a locally repeating textile field before trusting isolated shapes.
    if (
      ((found[0]?.match ?? 0) < 65 || found[0]?.label.includes('strip')) &&
      Math.min(b.width, b.height) > 120
    ) {
      const fields: Suggestion[] = [];
      const zones = [fabricField(thumbnail, b)];
      for (const [cx, cy] of [
        [0.5, 0.5],
        [0.27, 0.5],
        [0.73, 0.5],
        [0.5, 0.73],
        [0.5, 0.27],
      ]) {
        const zone = {
          x: b.x + Math.floor((cx - 0.25) * b.width),
          y: b.y + Math.floor((cy - 0.25) * b.height),
          width: Math.floor(b.width / 2),
          height: Math.floor(b.height / 2),
        };
        zones.push(zone);
      }
      for (const zone of zones) {
        if (zone.width === b.width && zone.height === b.height) continue;
        const item = suggest(raster(image.current, zone, 512), zone)[0];
        if (found[0]?.match && found[0].match >= 65 && item?.label !== 'Repeat block') continue;
        if (!item?.match || item.match < 65 || Math.min(item.width, item.height) < 10) continue;
        const refined = refine(original(), zone, item);
        if (fields.some((v) => v.width === refined.width && v.height === refined.height)) continue;
        fields.push({ ...refined, label: 'Local ' + item.label.toLowerCase() });
      }
      fields.sort(
        (a, b) =>
          Number(b.label.endsWith('block')) - Number(a.label.endsWith('block')) || b.match! - a.match!,
      );
      found = [...fields.slice(0, 2), ...found];
    }
    if (!found[0]?.match || found[0].match < 50) {
      const bands = bandRepeats(thumbnail, b);
      found = [
        ...bands,
        ...found.filter(
          (q) => q.width * q.height < 0.64 * b.width * b.height && Math.min(q.width, q.height) > 6,
        ),
      ];
    }
    setSearchArea(b);
    setList(found);
    setHint(
      found.length
        ? 'Select a suggestion or draw your own box.'
        : 'No clear repeat found. Drag around one complete motif or a smaller search area.',
    );
    return found;
  }
  function loaded() {
    const el = image.current!,
      b = { x: 0, y: 0, width: el.naturalWidth, height: el.naturalHeight };
    if (b.width * b.height > 24000000) {
      setUnreadable(true);
      fail('Source exceeds 24 million pixels. Crop the reference first.');
      return;
    }
    setFull(b);
    select(b);
    const found = find(b);
    const thumb = original(),
      tones = new Set<number>();
    for (let i = 0; i < thumb.data.length && tones.size <= 256; i += 4)
      tones.add(thumb.data[i] * 65536 + thumb.data[i + 1] * 256 + thumb.data[i + 2]);
    if (!/\.bmp$/i.test(file.name)) {
      if (tones.size > 256 || tones.size === 2) setMode('zari');
      const best = found?.[0];
      if (best) pick(best);
      if (auto && best) setAutoRun(true);
    }
  }
  useEffect(() => {
    if (!full.width || !valid || !image.current || !preview.current || !sizeOK(width, height)) return;
    const timer = setTimeout(() => {
      try {
        const small = raster(image.current!, box, 600);
        const ratio = Math.min(1, 320 / Math.max(width, height));
        const sampled = sample(
          small,
          { x: 0, y: 0, width: small.width, height: small.height },
          [],
          Math.max(1, Math.round(width * ratio)),
          Math.max(1, Math.round(height * ratio)),
        );
        const d = graph(
          sampled,
          mode === 'preserve' ? 'reduce' : mode,
          mode === 'preserve' ? 128 : colors,
          bias,
          clean,
          ground,
        );
        render(d, preview.current!);
        preview.current!.hidden = false;
      } catch {
        if (preview.current) preview.current.hidden = true;
      }
    }, 70);
    return () => clearTimeout(timer);
  }, [full, box, width, height, colors, mode, bias, clean, ground, valid, pins]);
  function coord(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.min(full.width - 1, Math.max(0, Math.floor(((e.clientX - r.left) * full.width) / r.width))),
      Math.min(full.height - 1, Math.max(0, Math.floor(((e.clientY - r.top) * full.height) / r.height))),
    ];
  }
  function down(e: React.PointerEvent<HTMLDivElement>) {
    if (!full.width || e.button !== 0) return;
    const [x, y] = coord(e);
    if (tool === 'ground') {
      setGround(Array.from(raster(image.current!, { x, y, width: 1, height: 1 }).data.slice(0, 3)));
      setTool('box');
      return;
    }
    if (tool === 'pin') {
      const points = [...pins, [x, y]];
      setPins(points);
      if (points.length === 4) {
        const xs = points.map((p) => p[0]),
          ys = points.map((p) => p[1]);
        const x = Math.min(...xs),
          y = Math.min(...ys);
        const b = { x, y, width: Math.max(...xs) - x + 1, height: Math.max(...ys) - y + 1 };
        setBox(b);
        const [w, h] = fit(b);
        setWidth(w);
        setHeight(h);
        setTool('box');
      }
      return;
    }
    start.current = [x, y];
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (!start.current) return;
    const [a, b] = start.current,
      [x, y] = coord(e);
    select({ x: Math.min(a, x), y: Math.min(b, y), width: Math.abs(x - a) + 1, height: Math.abs(y - b) + 1 });
  }
  async function extract() {
    setBusy(true);
    fail('');
    try {
      if (!sizeOK(width, height)) throw Error('Choose integer dimensions up to four million cells.');
      if (!valid || unreadable) throw Error('Keep the source box inside the image.');
      if (pins.length && pins.length !== 4) throw Error('Finish all four pins or choose Full image.');
      const corners = pins.length ? pins : isFull ? null : rectPins(box);
      if (!full.width) throw Error('This browser cannot decode this image. Try PNG or JPEG.');
      const bytes = await file.arrayBuffer(),
        header = new Uint8Array(bytes);
      const indexed = mode === 'preserve' ? readBMP(bytes, full.width, full.height) : undefined;
      const im = original();
      const result = graph(sample(im, box, pins, width, height, indexed), mode, colors, bias, clean, ground);
      if (combine && mode === 'zari' && !pins.length && matching)
        recover(result, im, box, searchArea, bias, ground, matching.axis);
      if (!indexed && mode === 'preserve' && header[0] === 137 && header[25] === 3)
        result.report.notes.push(
          'Browser sampling uses RGB. Original PNG palette numbering may change. Use 8-bit BMP to preserve original slots.',
        );
      result.provenance = {
        ...result.provenance,
        source_size: [full.width, full.height],
        corners,
        output_size: [width, height],
        source_sha256: crypto.subtle
          ? Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)))
              .map((x) => x.toString(16).padStart(2, '0'))
              .join('')
          : null,
      };
      if (!image.current) return;
      if (!pins.length && matching) result.provenance.match = matching.match;
      result.provenance.box = box;
      result.provenance.candidate = matching?.label;
      if (!matching && mode === 'zari')
        result.report.notes.push(
          'No verified aligned repeat. Review the complete crop for folds and obstructions.',
        );
      install(result);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const runExtraction = React.useEffectEvent(() => {
    setAutoRun(false);
    void extract();
  });
  useEffect(() => {
    if (!autoRun) return;
    const timer = window.setTimeout(() => runExtraction(), 0);
    return () => window.clearTimeout(timer);
  }, [autoRun]);
  return (
    <div className="studio-layout reference">
      <aside className="studio-left">
        <section>
          <h2>01　Find a motif</h2>
          <button className="upload-area" onClick={open}>
            {file.name}
            <small>
              {full.width ? full.width + ' × ' + full.height + ' px · Change reference' : 'Change reference'}
            </small>
          </button>
          <p className="muted">{hint}</p>
          {list.map((b, i) => (
            <button
              key={i}
              className={
                'suggestion ' +
                (valid && b.x === box.x && b.y === box.y && b.width === box.width && b.height === box.height
                  ? 'active'
                  : '')
              }
              onClick={() => pick(b)}
            >
              {b.label}
              <small>
                {b.width} × {b.height} px {b.match ? ' · ' + b.match + '% correlation' : ''}
              </small>
            </button>
          ))}
          <button disabled={!valid} onClick={() => find(box)}>
            <ScanLine /> Search inside box
          </button>
          <p className="muted">
            For a border, draw across several repeats. For a unique pallu scene, box it once and skip tiling.
          </p>
          {valid && (
            <p className="muted">
              Correlation measures how well shifted patterns line up. Check that the box contains the complete
              design.
            </p>
          )}
        </section>
      </aside>
      <section className="studio-center">
        <div className="editor-toolbar">
          <div className="button-row">
            <button
              className={tool === 'box' ? 'active' : ''}
              onClick={() => {
                setTool('box');
                setPins([]);
              }}
            >
              Draw box
            </button>
            <button
              className={tool === 'pin' ? 'active' : ''}
              onClick={() => {
                setTool('pin');
                setPins([]);
              }}
            >
              Pin crop corners
            </button>
            <button
              onClick={() => {
                select(full);
                find(full);
              }}
            >
              Full image
            </button>
          </div>
          <div className="button-row">
            <button onClick={() => setZoom(Math.max(1, zoom - 1))}>−</button>
            <button onClick={() => setZoom(1)}>{zoom}×</button>
            <button onClick={() => setZoom(Math.min(8, zoom + 1))}>+</button>
          </div>
        </div>
        <p className="muted">
          {tool === 'pin'
            ? 'Click top left, top right, bottom right, bottom left. ' + pins.length + '/4'
            : tool === 'ground'
              ? 'Click a plain area of the silk to sample its colour.'
              : 'Drag around the clearest complete butta, including any space you want repeated.'}
        </p>
        <div className="source-stage">
          <div
            className="frame"
            style={{
              width: zoom * 100 + '%',
              maxWidth: full.height
                ? ((window.innerWidth < 741 ? 42 : 60) * zoom * full.width) / full.height + 'vh'
                : undefined,
              margin: 'auto',
            }}
            onPointerDown={down}
            onPointerMove={move}
            onLostPointerCapture={() => (start.current = null)}
            onPointerUp={() => (start.current = null)}
            onPointerCancel={() => (start.current = null)}
          >
            <img
              draggable={false}
              ref={image}
              alt="Original design reference"
              src={url}
              onLoad={loaded}
              onError={() => {
                setUnreadable(true);
                setHint('Unsupported browser image. Try JPEG or PNG.');
              }}
            />
            {valid && !pins.length && (
              <div
                className="crop-box"
                style={{
                  left: (box.x / full.width) * 100 + '%',
                  top: (box.y / full.height) * 100 + '%',
                  width: (box.width / full.width) * 100 + '%',
                  height: (box.height / full.height) * 100 + '%',
                }}
              />
            )}
            {!!pins.length && (
              <svg viewBox={'0 0 ' + full.width + ' ' + full.height} preserveAspectRatio="none">
                <polygon
                  points={pins.map((p) => p.join(',')).join(' ')}
                  stroke="#ffd580"
                  strokeWidth="2"
                  fill="#e2bc6522"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            )}
            {pins.map(([x, y], i) => (
              <span
                key={i}
                className="pin"
                style={{ left: (x / full.width) * 100 + '%', top: (y / full.height) * 100 + '%' }}
              >
                {i + 1}
              </span>
            ))}
          </div>
        </div>
        {!pins.length && !!full.width && (
          <div className="field-row">
            {(['x', 'y', 'width', 'height'] as const).map((key) => (
              <NumberField
                key={key}
                label={'Box ' + key}
                min={key === 'x' || key === 'y' ? 0 : 1}
                max={Math.max(full.width, full.height)}
                value={box[key]}
                onChange={(v) => setBox({ ...box, [key]: v })}
              />
            ))}
          </div>
        )}
      </section>
      <aside className="studio-right">
        <section>
          <h2>02　Set the graph</h2>
          {!pins.length && valid && (
            <>
              <canvas aria-label="Approximate graph preview" className="mini" ref={preview} />
              <small>Quick preview · check cells after extraction</small>
            </>
          )}
          <label>
            Color handling
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="zari">Silk ground + zari</option>
              <option value="reduce">Reduce colours · multicolour</option>
              <option value="preserve">Preserve sampled colours</option>
            </select>
          </label>
          {mode === 'zari' && (
            <>
              <label>
                Sensitivity　{bias}
                <input
                  type="range"
                  min="-80"
                  max="80"
                  value={bias}
                  onChange={(e) => setBias(+e.target.value)}
                />
              </label>
              <div className="button-row">
                <button className={tool === 'ground' ? 'active' : ''} onClick={() => setTool('ground')}>
                  <Pipette /> Sample ground
                </button>
                {ground && <button onClick={() => setGround(undefined)}>Auto</button>}
              </div>
              {matching && !pins.length && (
                <label className="check">
                  <input type="checkbox" checked={combine} onChange={(e) => setCombine(e.target.checked)} />
                  Compare visible copies
                </label>
              )}
              <label className="check">
                <input type="checkbox" checked={clean} onChange={(e) => setClean(e.target.checked)} />
                Remove isolated dots
              </label>
            </>
          )}
          {mode === 'reduce' && (
            <NumberField label="Palette size" value={colors} min={2} max={256} onChange={setColors} />
          )}
          <div className="field-row">
            <NumberField label="Output columns" value={width} onChange={setWidth} />
            <NumberField label="Output rows" value={height} onChange={setHeight} />
          </div>
          {valid && (
            <div className="button-row">
              {[1, 2, 3, 4].map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setWidth(Math.max(1, Math.round(box.width / s)));
                    setHeight(Math.max(1, Math.round(box.height / s)));
                  }}
                >
                  {s}×
                </button>
              ))}
            </div>
          )}
          <small>Screenshot zoom · 3× means three source pixels per cell on each axis.</small>
          <button className="primary" disabled={busy || !valid || unreadable} onClick={extract}>
            {busy ? 'Extracting…' : 'Extract editable design'} <ArrowRight />
          </button>
          <p className="muted">
            Your image stays in this browser. Use 8-bit BMP to keep existing palette slots.
          </p>
        </section>
      </aside>
    </div>
  );
}
