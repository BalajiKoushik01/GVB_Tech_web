'use client';
/* eslint-disable @next/next/no-img-element -- local artwork stays in the browser */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pieces,
  Piece,
  bmp,
  clone,
  crop,
  Design,
  fill,
  flip,
  fromJSON,
  Region,
  RGB,
  seams,
  serialize,
  stroke,
  validRegion,
} from '../model';
import './studio.css';

const shopPhoto = '/weavecore/folded-saree.jpg';
type Tool = 'pencil' | 'fill' | 'pick' | 'select';
const hex = (c: RGB) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
function save(data: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

import { Assembly } from './Assembly';
import { printGraph } from './print';
import Reference from './Reference';
import Expansion from './Expansion';
import { NumberField } from './fields';
import { render } from './raster';
import { demo } from './demo';
import { Upload, ArrowRight, Grid3X3 } from 'lucide-react';

export default function Studio() {
  const [design, setDesign] = useState<Design | null>(null),
    [file, setFile] = useState<File | null>(null);
  const [sourceURL, setSourceURL] = useState(''),
    [choosing, setChoosing] = useState(false);
  const [parts, setParts] = useState<Pieces>({});
  const [review, setReview] = useState(true);
  const overlay = useRef<HTMLCanvasElement>(null);
  const [group, setGroup] = useState(8),
    [session, setSession] = useState(0);
  const [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const [tool, setTool] = useState<Tool>('pencil'),
    [paletteIndex, setActive] = useState(0),
    [brush, setBrush] = useState(1);
  const [zoom, setZoom] = useState(1),
    [grid, setGrid] = useState(true),
    [inkView, setInkView] = useState(false),
    [repeat, setRepeat] = useState(false);
  const [showAllColors, setShowAllColors] = useState(false);
  const [selection, setSelection] = useState<Region | null>(null),
    [regionName, setRegionName] = useState('Body');

  const [hooks, setHooks] = useState(0);
  const [history, setHistory] = useState<Design[]>([]),
    [future, setFuture] = useState<Design[]>([]);
  const [dirty, setDirty] = useState(false),
    [cursor, setCursor] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null),
    preview = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{
    before: Design;
    working: Design;
    last: [number, number];
    start: [number, number];
    tool: Tool;
  } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const active = Math.min(paletteIndex, (design?.palette.length ?? 1) - 1);

  function fitZoom(d: Design) {
    const w = window.innerWidth,
      space = w < 740 ? w - 76 : w < 1120 ? w - 340 : w - 645;
    const scale = Math.min(space / d.width, (innerHeight * 0.55 - 48) / d.height);
    return Math.min(32, Math.max(0.01, scale < 4 ? scale : Math.floor(scale)));
  }
  function resizeIfNeeded(next: Design) {
    if (design?.width === next.width && design?.height === next.height) return;
    setZoom(fitZoom(next));
    setCursor('');
    canvas.current?.closest('.canvas-scroll')?.scrollTo(0, 0);
  }
  const install = (d: Design) => {
    drag.current = null;
    setDesign(d);
    setActive(d.provenance.mode === 'zari' ? 1 : d.pixels[0]);
    setSelection(null);
    setHistory([]);
    setFuture([]);
    setHooks(0);
    setChoosing(false);
    setSession((i) => i + 1);
    setTool('pencil');
    setCursor('');
    setDirty(true);
    setRepeat(false);
    setZoom(fitZoom(d));
  };
  const commit = (next: Design, before = design) => {
    if (!before) return;
    setHistory((h) => {
      const stack = [...h, before];
      let bytes = 0;
      for (let i = stack.length - 1; i >= 0; i--) {
        bytes +=
          stack[i].pixels.length +
          ((stack[i].provenance.master as { indices?: string })?.indices?.length || 0);
        if (bytes > 32000000 || stack.length - i > 40) return stack.slice(i + 1);
      }
      return stack;
    });
    setFuture([]);
    resizeIfNeeded(next);
    setDesign(next);
    setDirty(true);
  };
  const undo = () => {
    if (!design || !history.length) return;
    setFuture((f) => [design, ...f]);
    resizeIfNeeded(history[history.length - 1]);
    setDesign(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    setSelection(null);
    setDirty(true);
  };
  const redo = () => {
    if (!design || !future.length) return;
    setHistory((h) => [...h, design]);
    resizeIfNeeded(future[0]);
    setDesign(future[0]);
    setFuture((f) => f.slice(1));
    setSelection(null);
    setDirty(true);
  };
  useEffect(() => {
    const fn = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', fn);
    return () => window.removeEventListener('beforeunload', fn);
  }, [dirty]);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (choosing || (e.target as HTMLElement).matches('input,select,textarea')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  });
  useEffect(
    () => () => {
      if (sourceURL) URL.revokeObjectURL(sourceURL);
    },
    [sourceURL],
  );

  useEffect(() => {
    if (!design || !canvas.current || choosing) return;
    render(inkChart(design, inkView), canvas.current);
    if (repeat && preview.current) {
      const p = preview.current,
        scale = Math.min(1, 650 / Math.max(design.width, design.height));
      const w = Math.max(1, Math.round(design.width * scale)),
        h = Math.max(1, Math.round(design.height * scale));
      p.width = w * 3;
      p.height = h * 3;
      const ctx = p.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 3; x++) ctx.drawImage(canvas.current, x * w, y * h, w, h);
    }
  }, [design, repeat, choosing, inkView]);
  function fail(message: string) {
    setError(message);
    setNotice('');
  }
  async function choose(f: File) {
    fail('');
    if (f.size > (/\.json$/i.test(f.name) ? 80 : 20) * 1024 * 1024) {
      fail('Choose an image up to 20 MB or project up to 80 MB.');
      return;
    }
    if (/\.json$/i.test(f.name)) {
      try {
        const raw = JSON.parse(await f.text()),
          d = fromJSON(raw);
        const saved: Pieces = {};
        for (const key of ['Body', 'Left border', 'Right border', 'Pallu'] as Piece[])
          if (raw.parts?.[key]) saved[key] = fromJSON(raw.parts[key]);
        if (
          dirty &&
          Object.keys(parts).length &&
          !window.confirm(
            'Open another project and replace stored sections? Save first to keep the current work.',
          )
        )
          return;
        setParts(saved);
        if ([4, 8, 10, 12, 16].includes(raw.group)) setGroup(raw.group);
        install(d);
        if (dirty && design) setHistory([design]);
        setDirty(false);
        setFile(null);
        setSourceURL('');
        setNotice('Project opened. Palette slots and pixel data restored.');
      } catch (e) {
        fail((e as Error).message);
      }
      return;
    }
    setFile(f);
    setSourceURL(URL.createObjectURL(f));
    setChoosing(true);
  }
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const f = e.clipboardData?.files[0];
      if (f?.type.startsWith('image/')) {
        e.preventDefault();
        void choose(f);
      }
    };
    window.addEventListener('paste', paste);
    return () => window.removeEventListener('paste', paste);
  });
  const open = () => fileInput.current?.click();
  function point(e: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const rect = e.currentTarget.getBoundingClientRect();
    return [
      Math.max(
        0,
        Math.min(design!.width - 1, Math.floor(((e.clientX - rect.left) * design!.width) / rect.width)),
      ),
      Math.max(
        0,
        Math.min(design!.height - 1, Math.floor(((e.clientY - rect.top) * design!.height) / rect.height)),
      ),
    ];
  }
  function pointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!design || e.button !== 0) return;
    const p = point(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'pick') {
      setActive(design.pixels[p[1] * design.width + p[0]]);
      setTool('pencil');
      return;
    }
    const working = clone(design);
    if (tool === 'fill') {
      fill(working, ...p, active);
      commit(working);
      return;
    }
    drag.current = { before: design, working, last: p, start: p, tool };
    if (tool === 'select') setSelection({ name: regionName, x: p[0], y: p[1], width: 1, height: 1 });
    else {
      stroke(working, p, p, active, brush);
      render(inkChart(working, inkView), canvas.current!);
    }
  }
  function pointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!design) return;
    const p = point(e);
    setCursor(`Column ${p[0] + 1} · Row ${p[1] + 1} · Index ${design.pixels[p[1] * design.width + p[0]]}`);
    const d = drag.current;
    if (!d) return;
    if (d.tool === 'select')
      setSelection({
        name: regionName,
        x: Math.min(d.start[0], p[0]),
        y: Math.min(d.start[1], p[1]),
        width: Math.abs(d.start[0] - p[0]) + 1,
        height: Math.abs(d.start[1] - p[1]) + 1,
      });
    else {
      stroke(d.working, d.last, p, active, brush);
      render(inkChart(d.working, inkView), canvas.current!);
    }
    d.last = p;
  }
  function finish() {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    if (d.tool === 'pencil') commit(d.working, d.before);
  }
  function operation(fn: () => Design) {
    try {
      fail('');
      commit(fn());
      setSelection(null);
      setCursor('');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  function exportBMP(d = design) {
    if (!d) return;
    if (hooks !== 0 && hooks !== d.width) {
      setError(
        `Export width is ${d.width}; the required width is ${hooks}. Change the requirement or edit the design; export will not silently resize it.`,
      );
      return;
    }
    save(bmp(d) as BlobPart, 'weavecore-design.bmp', 'image/bmp');
    setNotice(
      '8-bit indexed BMP exported with unchanged palette indices. Verify weave mapping in your factory CAD.',
    );
    setError('');
  }
  const reviewBits = useMemo(() => {
    const mask = design?.provenance.review;
    if (!design || typeof mask !== 'string') return '';
    try {
      const bits = atob(mask);
      if (bits.length === Math.ceil(design.pixels.length / 8)) return bits;
    } catch {}
    return '';
  }, [design]);
  useEffect(() => {
    if (!overlay.current || !design || !reviewBits || !review) return;
    const el = overlay.current;
    el.width = design.width;
    el.height = design.height;
    const ctx = el.getContext('2d')!,
      im = ctx.createImageData(el.width, el.height);
    for (let i = 0; i < design.pixels.length; i++)
      if (reviewBits.charCodeAt(i >> 3) & (1 << (i % 8))) im.data.set([255, 80, 35, 178], i * 4);
    ctx.putImageData(im, 0, 0);
  }, [reviewBits, review, choosing, design]);
  const seam = useMemo(() => (design ? seams(design) : null), [design]);
  const counts = useMemo(() => {
    const values = new Uint32Array(design?.palette.length || 1);
    design?.pixels.forEach((i) => values[i]++);
    return values;
  }, [design]);

  return (
    <div
      className="studio"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const f = e.dataTransfer.files[0];
        if (f) void choose(f);
      }}
    >
      <header className="studio-header">
        <div className="studio-brand">
          <span className="weave-mark">
            <Grid3X3 />
          </span>
          <span>
            WeaveCore<small>SILK DESIGN STUDIO</small>
          </span>
        </div>
        <span className="studio-tag">On-device editing</span>
        {design && !choosing && (
          <button
            className="primary"
            onClick={() => document.getElementById('export')?.scrollIntoView({ block: 'nearest' })}
          >
            Save & export
          </button>
        )}
        {design && sourceURL && (
          <button
            onClick={() => {
              fail('');
              setChoosing(!choosing);
            }}
          >
            {choosing ? 'Back to graph' : 'Change crop'}
          </button>
        )}
        <button onClick={open}>
          <Upload /> Open image / project
        </button>
        <input
          ref={fileInput}
          hidden
          type="file"
          accept=".png,.jpg,.jpeg,.webp,.bmp,.json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void choose(f);
            e.target.value = '';
          }}
        />
      </header>
      {(error || notice) && (
        <div className={error ? 'studio-message error' : 'studio-message'} role={error ? 'alert' : 'status'}>
          {error || notice}
          <button aria-label="Dismiss" onClick={() => fail('')}>
            ×
          </button>
        </div>
      )}
      {file && (
        <div hidden={!choosing}>
          <Reference
            auto={!dirty || Object.values(parts).includes(design!)}
            key={sourceURL}
            file={file}
            url={sourceURL}
            open={open}
            fail={fail}
            install={(d) => {
              if (
                dirty &&
                design &&
                !Object.values(parts).includes(design) &&
                !window.confirm(
                  'Replace your unsaved graph with the new extraction? Stored sections are kept.',
                )
              )
                return;
              install(d);
              fail('');
              requestAnimationFrame(() =>
                document.querySelector('.wc-graph')?.scrollIntoView({ block: 'start' }),
              );
              const copies = Number(d.provenance.copies) || 0;
              setNotice(
                (d.provenance.match
                  ? 'Suggested repeat · ' + d.provenance.match + '% correlation. '
                  : 'Candidate graph. ') +
                  (copies >= 3
                    ? copies +
                      ' copies compared. ' +
                      d.provenance.changed +
                      ' cells replaced by majority vote. '
                    : d.provenance.mode === 'zari'
                      ? 'Too few matching copies to repair folds. '
                      : '') +
                  'Check the crop and grid size before expanding.',
              );
            }}
          />
        </div>
      )}
      {!choosing &&
        (!design ? (
          <Welcome
            open={open}
            shopExample={async () => {
              try {
                const response = await fetch(shopPhoto);
                if (!response.ok) throw new Error('Sample unavailable. Open a photo from your device.');
                await choose(
                  new File([await response.blob()], 'GVB-folded-saree.jpg', { type: 'image/jpeg' }),
                );
              } catch (error) {
                fail((error as Error).message);
              }
            }}
            example={() =>
              demo()
                .then(choose)
                .catch((e) => fail(e.message))
            }
          />
        ) : (
          <div className="studio-layout">
            <aside className="studio-left">
              {sourceURL && (
                <section>
                  <h2>Reference</h2>
                  <div className="source-scroll">
                    <SourcePreview design={design} url={sourceURL} />
                  </div>
                </section>
              )}
              {design && (
                <section>
                  <h2>
                    Palette <span>{counts.filter((v) => v > 0).length} used</span>
                  </h2>
                  <div className="palette">
                    {design.palette.map(
                      (c, i) =>
                        (showAllColors || counts[i] > 0 || i === active) && (
                          <button
                            key={i}
                            className={i === active ? 'chosen' : ''}
                            style={{ background: hex(c), opacity: counts[i] ? 1 : 0.45 }}
                            title={`${i} · ${design.names[i]} · ${counts[i]} pixels`}
                            aria-label={`Palette index ${i}`}
                            onClick={() => setActive(i)}
                          >
                            {i === active ? '✓' : ''}
                          </button>
                        ),
                    )}
                  </div>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={showAllColors}
                      onChange={(e) => setShowAllColors(e.target.checked)}
                    />
                    Show unused slots
                  </label>
                  <label>
                    Index {active} · {counts[active]} pixels
                    <input
                      value={design.names[active]}
                      maxLength={80}
                      onChange={(e) => {
                        const n = clone(design);
                        n.names[active] = e.target.value;
                        commit(n);
                      }}
                    />
                  </label>
                  <label>
                    Display color (keeps index)
                    <input
                      type="color"
                      value={hex(design.palette[active])}
                      onChange={(e) => {
                        const v = e.target.value;
                        const n = clone(design);
                        n.palette[active] = [1, 3, 5].map((k) => parseInt(v.slice(k, k + 2), 16)) as RGB;
                        commit(n);
                      }}
                    />
                  </label>
                  <button
                    disabled={design.palette.length >= 256}
                    onClick={() => {
                      const n = clone(design);
                      n.palette.push([255, 255, 255]);
                      n.names.push('New color');
                      commit(n);
                      setActive(n.palette.length - 1);
                    }}
                  >
                    ＋ Add palette slot
                  </button>
                </section>
              )}
              <Assembly
                design={design}
                parts={parts}
                update={(v) => {
                  setParts(v);
                  setDirty(true);
                  setError('');
                  setNotice('Layout updated. Save the project to keep all stored sections.');
                }}
                apply={operation}
              />
            </aside>
            <section className="studio-center">
              <div className="editor-toolbar">
                <div className="button-row">
                  {(['pencil', 'fill', 'pick', 'select'] as Tool[]).map((t) => (
                    <button className={tool === t ? 'active' : ''} key={t} onClick={() => setTool(t)}>
                      {
                        { pencil: 'Pencil', fill: 'Flood fill', pick: 'Pick color', select: 'Select panel' }[
                          t
                        ]
                      }
                    </button>
                  ))}
                </div>
                <div className="button-row">
                  <button disabled={!history.length} onClick={undo}>
                    Undo
                  </button>
                  <button disabled={!future.length} onClick={redo}>
                    Redo
                  </button>
                </div>
              </div>
              <div className="editor-options">
                <label>
                  Zoom
                  <select value={zoom} onChange={(e) => setZoom(Number(e.target.value))}>
                    {Array.from(new Set([zoom, 0.25, 0.5, 1, 2, 4, 6, 8, 12, 16, 24, 32, 48]))
                      .sort((a, b) => a - b)
                      .map((v) => (
                        <option value={v} key={v}>
                          {Math.round(v * 100)}%
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Brush
                  <select value={brush} onChange={(e) => setBrush(Number(e.target.value))}>
                    {[1, 2, 3, 5, 9].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label className="check">
                  <input type="checkbox" checked={grid} onChange={(e) => setGrid(e.target.checked)} />
                  Pixel grid
                </label>
                <label>
                  Group
                  <select value={group} onChange={(e) => setGroup(+e.target.value)}>
                    {[4, 8, 10, 12, 16].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                {design.palette.length === 2 && (
                  <label className="check" title="Preview only. Exports keep the thread colours.">
                    <input type="checkbox" checked={inkView} onChange={(e) => setInkView(e.target.checked)} />
                    Black &amp; white view
                  </label>
                )}
                <button onClick={() => setZoom(fitZoom(design))}>Fit graph</button>
                {zoom < 4 && (
                  <button
                    onClick={() => {
                      setZoom(8);
                      setGrid(true);
                    }}
                  >
                    See cells
                  </button>
                )}
              </div>
              {reviewBits && (
                <label className="check">
                  <input type="checkbox" checked={review} onChange={(e) => setReview(e.target.checked)} />
                  Show {Number(design.provenance.disputed)} disputed cells in orange · reference only
                </label>
              )}
              <div className="canvas-scroll">
                <div
                  className="pixel-surface"
                  style={{ width: design.width * zoom, height: design.height * zoom }}
                >
                  <canvas
                    ref={canvas}
                    aria-label="Editable indexed design"
                    style={{ width: '100%', height: '100%' }}
                    onPointerDown={pointerDown}
                    onPointerMove={pointerMove}
                    onPointerUp={finish}
                    onPointerCancel={finish}
                    onLostPointerCapture={finish}
                  />
                  {reviewBits && review && (
                    <canvas ref={overlay} className="disputes" aria-label="Disagreements between copies" />
                  )}
                  {grid && zoom >= 1.25 && (
                    <div
                      className={zoom < 4 ? 'pixel-grid fine' : 'pixel-grid'}
                      style={{
                        backgroundSize: `${zoom}px ${zoom}px,${zoom}px ${zoom}px,${zoom * group}px ${zoom * group}px,${zoom * group}px ${zoom * group}px`,
                      }}
                    />
                  )}
                  {selection && (
                    <div
                      className="pixel-selection"
                      style={{
                        left: selection.x * zoom,
                        top: selection.y * zoom,
                        width: selection.width * zoom,
                        height: selection.height * zoom,
                      }}
                    />
                  )}
                </div>
              </div>
              <div className="canvas-status">
                <span>
                  {design.width} × {design.height} cells · 8-bit indexed
                </span>
                <span>{cursor || 'Zoom in to inspect individual cells'}</span>
              </div>
              <div className="repeat-heading">
                <h2>Repeat inspection</h2>
                <button onClick={() => setRepeat((v) => !v)}>{repeat ? 'Hide' : 'Show 3 × 3 preview'}</button>
              </div>
              {repeat && (
                <div className="repeat-preview">
                  <canvas ref={preview} />
                </div>
              )}
              <p className="muted">
                Edge index differences: horizontal {(seam!.x * 100).toFixed(1)}% · vertical{' '}
                {(seam!.y * 100).toFixed(1)}%. This is a seam diagnostic, not a guarantee of a seamless motif.
              </p>

              <section className="panels">
                <h2>Named panels</h2>
                <p className="muted">
                  Drag with Select panel to isolate a body, border, pallu or motif. Rectangles stay editable
                  in the project.
                </p>
                <label>
                  Panel name
                  <input value={regionName} maxLength={80} onChange={(e) => setRegionName(e.target.value)} />
                </label>
                {selection && (
                  <>
                    <div className="field-row">
                      <NumberField
                        label="X (from 0)"
                        min={0}
                        value={selection.x}
                        onChange={(v) => setSelection({ ...selection, x: v })}
                      />
                      <NumberField
                        label="Y (from 0)"
                        min={0}
                        value={selection.y}
                        onChange={(v) => setSelection({ ...selection, y: v })}
                      />
                    </div>
                    <div className="field-row">
                      <NumberField
                        label="Width"
                        value={selection.width}
                        onChange={(v) => setSelection({ ...selection, width: v })}
                      />
                      <NumberField
                        label="Height"
                        value={selection.height}
                        onChange={(v) => setSelection({ ...selection, height: v })}
                      />
                    </div>
                    <div className="button-row">
                      <button
                        onClick={() => {
                          if (
                            !validRegion(selection, design.width, design.height) ||
                            design.regions.length >= 100
                          ) {
                            setError('Invalid selection or panel limit reached.');
                            return;
                          }
                          const n = clone(design);
                          n.regions.push({ ...selection, name: regionName });
                          commit(n);
                        }}
                      >
                        Save panel
                      </button>
                      <button onClick={() => operation(() => crop(design, selection))}>Crop to panel</button>
                    </div>
                  </>
                )}
                {design.regions.map((r, i) => (
                  <div className="region-row" key={i}>
                    <button
                      onClick={() => {
                        setSelection(r);
                        setRegionName(r.name);
                      }}
                    >
                      {r.name}{' '}
                      <small>
                        {r.width} × {r.height}
                      </small>
                    </button>
                    <button
                      aria-label={`Delete ${r.name}`}
                      onClick={() => {
                        const n = clone(design);
                        n.regions.splice(i, 1);
                        commit(n);
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
                <div className="button-row">
                  <button onClick={() => operation(() => flip(design, true))}>Mirror ↔</button>
                  <button onClick={() => operation(() => flip(design, false))}>Mirror ↕</button>
                </div>
              </section>
              <section>
                <h2>Extraction evidence</h2>
                <dl>
                  <dt>Sampled RGB preserved</dt>
                  <dd>
                    {design.report.exact_sampled_rgb === null
                      ? 'Not measured'
                      : design.report.exact_sampled_rgb
                        ? 'Yes, at extraction'
                        : 'No — colors reduced'}
                  </dd>
                  <dt>Mean RGB error at extraction</dt>
                  <dd>
                    {design.report.rgb_mae === null
                      ? 'Not measured'
                      : design.report.rgb_mae.toFixed(2) + ' / 255'}
                  </dd>
                </dl>
                <p className="muted">
                  Compared with sampled input, before manual edits. This does not measure recovery of the
                  original loom design.
                </p>
                {design.report.notes.map((note, i) => (
                  <p className="report-note" key={i}>
                    {note}
                  </p>
                ))}
              </section>
            </section>
            <aside className="studio-right">
              <Expansion
                key={session + '-' + design.width + '-' + design.height}
                design={design}
                apply={operation}
              />{' '}
              <section id="export">
                <h2>Save & export</h2>
                <NumberField
                  label="Required export width (0 = any)"
                  min={0}
                  value={hooks}
                  onChange={setHooks}
                />
                <p className="muted">
                  No resizing or palette remapping during export. Assign weave structures and verify
                  controller compatibility in your factory workflow.
                </p>
                <button className="primary" onClick={() => exportBMP()}>
                  Export indexed BMP
                </button>
                <button
                  onClick={() => {
                    save(
                      JSON.stringify({
                        ...serialize(design),
                        group,
                        parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, serialize(v)])),
                      }),
                      'weavecore-project.json',
                      'application/json',
                    );
                    setDirty(false);
                    setError('');
                    setNotice('Editable project saved. Keep this file to resume your work.');
                  }}
                >
                  Save editable project{dirty ? ' •' : ''}
                </button>
                <button
                  onClick={() => {
                    const d = document.createElement('canvas');
                    render(design, d);
                    d.toBlob((b) => {
                      if (b) save(b, 'weavecore-preview.png', 'image/png');
                    });
                  }}
                >
                  Export PNG preview
                </button>
                <button
                  onClick={() => {
                    try {
                      printGraph(design, group);
                    } catch (e) {
                      fail((e as Error).message);
                    }
                  }}
                >
                  Print numbered graph
                </button>
                <button
                  disabled={!selection}
                  onClick={() => {
                    if (selection) {
                      try {
                        const d = crop(design, selection);
                        save(bmp(d) as BlobPart, 'weavecore-panel.bmp', 'image/bmp');
                      } catch (e) {
                        setError((e as Error).message);
                      }
                    }
                  }}
                >
                  Export selected panel BMP
                </button>
              </section>
            </aside>
          </div>
        ))}
      <footer>
        WeaveCore · Silk saree artwork <span>Save the project before closing.</span>
      </footer>
    </div>
  );
}
function inkChart(d: Design, enabled: boolean): Design {
  return enabled && d.palette.length === 2
    ? {
        ...d,
        palette: [
          [254, 253, 250],
          [22, 33, 53],
        ],
      }
    : d;
}
function Welcome({
  open,
  example,
  shopExample,
}: {
  open: () => void;
  example: () => void;
  shopExample: () => void;
}) {
  return (
    <div className="intro">
      <section>
        <div className="eyebrow">SCREENSHOT TO DESIGN</div>
        <h2>
          From silk to
          <br />
          <em>graph paper.</em>
        </h2>
        <p>Find one butta, refine its shape cell by cell and repeat it across a body, border or pallu.</p>
        <div className="start">
          <button className="primary" onClick={open}>
            <Upload /> Open a screenshot
          </button>
          <button onClick={example}>
            Try a sample <ArrowRight />
          </button>
        </div>
        <p className="muted">
          Drop a file here or paste a screenshot with Ctrl + V.
          <br />
          PNG, JPEG, WebP, BMP or a saved JSON project
        </p>
        <button className="shop-photo" onClick={shopExample}>
          <img src={shopPhoto} alt="" width="72" height="42" />
          Try a Saree Shop photo <ArrowRight />
        </button>
      </section>
      <button className="swatch" aria-label="Open sample repeat" onClick={example}>
        <div className="cloth">
          {Array.from({ length: 20 }, (_, i) => (
            <div className="sprig" key={i} />
          ))}
        </div>
        <div className="swatch-label">
          01　·　BUTTA STUDY <span>72 × 84</span>
        </div>
      </button>
    </div>
  );
}

function SourcePreview({ design, url }: { design: Design; url: string }) {
  const box = design.provenance.box as { x: number; y: number; width: number; height: number } | undefined;
  const size = design.provenance.source_size as number[] | undefined;
  return (
    <div className="reference-map">
      <img alt="Source screenshot" src={url} />
      {box && size && size[0] > 0 && size[1] > 0 && (
        <div
          className="crop-box"
          style={{
            left: (100 * box.x) / size[0] + '%',
            top: (100 * box.y) / size[1] + '%',
            width: (100 * box.width) / size[0] + '%',
            height: (100 * box.height) / size[1] + '%',
          }}
        />
      )}
    </div>
  );
}
