'use client';

/* eslint-disable @next/next/no-img-element -- local blob previews require original pixel dimensions */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { applyExactComposite, bmp, clone, crop, Design, extractExactRepeat, fill, flip, fromJSON, pasteMotif, paintRectangle, paintSelection, resizeIndexed, rotateQuarter, Region, RepeatMode, repeatSource, replaceIndex, RGB, seams, serialize, sizeOK, stroke, tile, tileToSize, validRegion } from './model';
import { extractLocally, sampleDesign } from './local-extraction';
import { analyzePhoto } from './analyze-photo';
import { PanelAssembly } from './PanelAssembly';
import { LayerWorkspace } from './LayerWorkspace';
import './studio.css';

const toolNames = { pencil: 'Pencil', erase: 'Eraser', line: 'Line', rectangle: 'Rectangle', fill: 'Flood fill', pick: 'Pick color', select: 'Select panel' } as const;
type Tool = keyof typeof toolNames;
const shortcuts: Record<string, Tool> = { b: 'pencil', e: 'erase', l: 'line', r: 'rectangle', g: 'fill', i: 'pick', m: 'select' };
const hex = (c: RGB) => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
function save(data: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function NumberField({ label, value, onChange, min = 1, max = 16384 }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  return <label>{label}<input type="number" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))} /></label>;
}
const subscribeToReady = () => () => {};
export default function Studio() {
  const ready = useSyncExternalStore(subscribeToReady, () => true, () => false);
  const [design, setDesign] = useState<Design | null>(null), [file, setFile] = useState<File | null>(null);
  const [sourceURL, setSourceURL] = useState(''), [sourceSize, setSourceSize] = useState([0, 0]);
  const [width, setWidth] = useState(1200), [height, setHeight] = useState(800), [colors, setColors] = useState(16);
  const [mode, setMode] = useState('preserve'), [corners, setCorners] = useState<number[][]>([]), [pin, setPin] = useState(false);
  const [sourceKind, setSourceKind] = useState<'artwork' | 'photo'>('artwork');
  const [masking, setMasking] = useState(false);
  const [occlusion, setOcclusion] = useState<number[][]>([]);
  const [manualRepeats, setManualRepeats] = useState(false);
  const [copiesAcross, setCopiesAcross] = useState(2);
  const [copiesDown, setCopiesDown] = useState(1);
  const [panelWidth, setPanelWidth] = useState(192);
  const [panelHeight, setPanelHeight] = useState(144);
  const [photoTask, setPhotoTask] = useState<'repeat' | 'motif'>('repeat');
  const [layerComposite, setLayerComposite] = useState<{ file: File; base: Design } | null>(null);
  const [photoResult, setPhotoResult] = useState<Awaited<ReturnType<typeof analyzePhoto>> | null>(null);
  const [overlay, setOverlay] = useState<'panels' | 'saree' | 'zari' | 'off'>('panels');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [tool, setTool] = useState<Tool>('pencil'), [paletteIndex, setActive] = useState(0), [brush, setBrush] = useState(1);
  const [background, setBackground] = useState(0);
  const [solidShape, setSolidShape] = useState(false);
  const [resizeWidth, setResizeWidth] = useState(192), [resizeHeight, setResizeHeight] = useState(144);
  const [zoom, setZoom] = useState(1), [grid, setGrid] = useState(true), [repeat, setRepeat] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('straight');
  const [motif, setMotif] = useState<Design | null>(null);
  const [motifMapping, setMotifMapping] = useState<Map<number, number> | null>(null);
  const [motifGround, setMotifGround] = useState(-1);
  const motifIndices = useMemo(() => motif ? [...new Set(motif.pixels)].sort((a, b) => a - b) : [], [motif]);
  const [pasteX, setPasteX] = useState(0);
  const [pasteY, setPasteY] = useState(0);
  const [transparent, setTransparent] = useState(false);
  const [replaceTarget, setReplaceTarget] = useState(0);
  const [showAllColors, setShowAllColors] = useState(false);
  const [selection, setSelection] = useState<Region | null>(null), [regionName, setRegionName] = useState('Body');
  const [across, setAcross] = useState(2), [down, setDown] = useState(2), [hooks, setHooks] = useState(0);
  const [history, setHistory] = useState<Design[]>([]), [future, setFuture] = useState<Design[]>([]);
  const [dirty, setDirty] = useState(false), [cursor, setCursor] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null), preview = useRef<HTMLCanvasElement>(null);
  const latestDesign = useRef<Design | null>(null);
  const layerSentBase = useRef<Design | null>(null);
  useLayoutEffect(() => { latestDesign.current = design; }, [design]);
  const drag = useRef<{ before: Design; working: Design; last: [number, number]; start: [number, number]; tool: Tool; index: number; brush: number; solid: boolean } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null), sourceRef = useRef<HTMLImageElement>(null);
  const active = Math.min(paletteIndex, (design?.palette.length ?? 1) - 1);
  const undoLimit = (d: Design) => Math.max(2, Math.min(40, Math.floor(32_000_000 / d.pixels.length)));
  const install = (d: Design) => { drag.current = null; setLayerComposite(null); setMotif(null); setMotifMapping(null); setMotifGround(-1); setReplaceTarget(0); setDesign(d); setBackground(0); setResizeWidth(d.width); setResizeHeight(d.height); setActive(d.pixels[0]); setSelection(null); setHistory([]); setFuture([]); setDirty(true); setRepeat(false); setZoom(Math.min(2, 700 / d.width)); };
  const commit = (next: Design, before = design) => {
    if (!before) return;
    setHistory(h => [...h, before].slice(-undoLimit(next))); setFuture([]); setDesign(next); setDirty(true);
  };
  const undo = () => { if (!design || !history.length) return; const prior = history[history.length - 1]; syncDimensions(design, prior); setFuture(f => [design, ...f]); setDesign(prior); setHistory(h => h.slice(0, -1)); setSelection(null); setDirty(true); };
  const redo = () => { if (!design || !future.length) return; syncDimensions(design, future[0]); setHistory(h => [...h, design]); setDesign(future[0]); setFuture(f => f.slice(1)); setSelection(null); setDirty(true); };
  useEffect(() => { const fn = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', fn); return () => window.removeEventListener('beforeunload', fn); }, [dirty]);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (!design || busy || (e.target as HTMLElement | null)?.closest('input,select,textarea,[contenteditable]')) return;
      const key = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) {
        if (key === 'z' || key === 'y') { e.preventDefault(); if (key === 'y' || e.shiftKey) redo(); else undo(); }
        if (key === 's' && !e.shiftKey) { e.preventDefault(); saveProject(); }
        return;
      }
      if (e.altKey || e.shiftKey) return;
      if (shortcuts[key]) setTool(shortcuts[key]);
      if (key === 'escape') setSelection(null);
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  });
  useEffect(() => () => { if (sourceURL) URL.revokeObjectURL(sourceURL); }, [sourceURL]);
  function render(d: Design, el: HTMLCanvasElement) {
    el.width = d.width; el.height = d.height;
    const ctx = el.getContext('2d')!, data = ctx.createImageData(d.width, d.height);
    d.pixels.forEach((index, i) => { const c = d.palette[index]; data.data[i * 4] = c[0]; data.data[i * 4 + 1] = c[1]; data.data[i * 4 + 2] = c[2]; data.data[i * 4 + 3] = 255; });
    ctx.putImageData(data, 0, 0);
  }
  useEffect(() => {
    if (!design || !canvas.current) return;
    render(design, canvas.current);
    if (repeat && preview.current) {
      const p = preview.current;
      const scale = Math.min(1, 350 / design.width, 700 / design.height);
      const tileWidth = Math.max(1, Math.round(design.width * scale));
      const tileHeight = Math.max(1, Math.round(design.height * scale));
      p.width = tileWidth * 3;
      p.height = tileHeight * 3;
      const ctx = p.getContext('2d')!;
      const data = ctx.createImageData(p.width, p.height);
      for (let y = 0; y < p.height; y++) {
        for (let x = 0; x < p.width; x++) {
          const cellX = Math.floor(x * design.width / tileWidth);
          const cellY = Math.floor(y * design.height / tileHeight);
          const index = design.pixels[repeatSource(cellX, cellY, design.width, design.height, repeatMode)];
          const offset = (y * p.width + x) * 4;
          data.data.set(design.palette[index], offset);
          data.data[offset + 3] = 255;
        }
      }
      ctx.putImageData(data, 0, 0);
    }
  }, [design, repeat, repeatMode]);
  async function choose(f: File) {
    if (busy) return;
    setPhotoResult(null);
    setError(''); setNotice('');
    if (f.size > 20 * 1024 * 1024) { setError('Use a file of at most 20 MB.'); return; }
    if (f.name.endsWith('.json')) {
      try { const d = fromJSON(JSON.parse(await f.text())); install(d); setDirty(false); setNotice('Project opened. Palette slots and pixel data restored.'); }
      catch (e) { setError((e as Error).message); } return;
    }
    setManualRepeats(false); setFile(f); setSourceURL(URL.createObjectURL(f)); setCorners([]); setOcclusion([]); setMasking(false); setSourceSize([0, 0]);
    const photo = /\.jpe?g$/i.test(f.name);
    setSourceKind(photo ? 'photo' : 'artwork');
    setPin(photo);
    setNotice(photo ? 'Mark four corners around a flat patch of saree fabric.' : 'Choose Saree on a person if the image includes a model or background.');
  }
  async function openMotif(file: File) {
    try {
      if (file.size > 20 * 1024 * 1024) throw Error('Use a motif file of at most 20 MB.');
      const imported = fromJSON(JSON.parse(await file.text()));
      setMotif(imported);
      setMotifMapping(new Map());
      setMotifGround(-1);
      setPasteX(0);
      setPasteY(0);
      setError('');
      setNotice('Motif opened. Choose destination slots for its colors before pasting.');
    } catch (error) {
      setError((error as Error).message);
    }
  }
  async function runPhotoAnalysis() {
    if (!file || busy) return;
    setBusy(true);
    setError('');
    setNotice('Analyzing saree and preparing panel drafts…');
    setPhotoResult(null);
    try {
      const result = await analyzePhoto(file, colors);
      setPhotoResult(result);
      setOverlay('panels');
      setNotice(result.drafts.length
        ? 'Review the proposed panels and open a draft to edit.'
        : 'No clear saree panels were found. You can mark a patch manually.');
    } catch (cause) {
      setNotice('');
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function extract(oneRepeat = false) {
    if (!file) return;
    setBusy(true); setError(''); setNotice('');
    try {
      if (!oneRepeat && !sizeOK(width, height)) throw Error('Choose valid dimensions, up to four million pixels.');
      if (corners.length !== 0 && corners.length !== 4) throw Error('Finish all four corners or clear the crop.');
      if (occlusion.length === 1 && sourceKind === 'photo' && photoTask === 'repeat') throw Error('Mark the second corner of the obstruction.');
      const extracted = await extractLocally(file, { width, height, colors, mode: sourceKind === "photo" ? "reduce" : mode, corners, nativeExact: oneRepeat, photo: sourceKind === "photo" ? photoTask : undefined, occlusion: sourceKind === "photo" && photoTask === "repeat" ? occlusion : undefined, repeatCounts: sourceKind === "photo" && photoTask === "repeat" && manualRepeats ? { across: copiesAcross, down: copiesDown } : undefined });
      const next = oneRepeat ? extractExactRepeat(extracted) : extracted;
      install(next);
      if (oneRepeat || (sourceKind === 'photo' && photoTask === 'repeat')) {
        setRepeatMode('straight');
        setPanelWidth(next.width * 2);
        setPanelHeight(next.height * 2);
        setRepeat(true);
      }
      setNotice(oneRepeat ? 'One exact repeat extracted. Edit or export this block on its own.' : 'Extraction ready. Compare with the source, then correct individual pixels.');
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  function point(e: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const rect = e.currentTarget.getBoundingClientRect();
    return [Math.max(0, Math.min(design!.width - 1, Math.floor((e.clientX - rect.left) * design!.width / rect.width))), Math.max(0, Math.min(design!.height - 1, Math.floor((e.clientY - rect.top) * design!.height / rect.height)))];
  }
  function pointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!design || busy || e.button !== 0) return;
    const p = point(e); e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'pick') { setActive(design.pixels[p[1] * design.width + p[0]]); return; }
    const working = clone(design);
    if (tool === 'fill') { fill(working, ...p, active); commit(working); return; }
    const index = tool === 'erase' ? Math.min(background, design.palette.length - 1) : active;
    drag.current = { before: design, working, last: p, start: p, tool, index, brush, solid: solidShape };
    if (tool === 'select') setSelection({ name: regionName, x: p[0], y: p[1], width: 1, height: 1 });
    else drawDrag(drag.current, p);
  }
  function drawDrag(d: NonNullable<typeof drag.current>, p: [number, number]) {
    if (d.tool === 'line' || d.tool === 'rectangle') d.working.pixels.set(d.before.pixels);
    if (d.tool === 'rectangle') paintRectangle(d.working, d.start, p, d.index, d.solid, d.brush);
    else stroke(d.working, d.tool === 'line' ? d.start : d.last, p, d.index, d.brush);
    if (canvas.current) render(d.working, canvas.current);
  }
  function pointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!design) return;
    const p = point(e); setCursor(`Column ${p[0]} · Row ${p[1]} · Index ${design.pixels[p[1] * design.width + p[0]]}`);
    const d = drag.current; if (!d) return;
    if (d.tool === 'select') setSelection({ name: regionName, x: Math.min(d.start[0], p[0]), y: Math.min(d.start[1], p[1]), width: Math.abs(d.start[0] - p[0]) + 1, height: Math.abs(d.start[1] - p[1]) + 1 });
    else drawDrag(d, p);
    d.last = p;
  }
  function finish(e: React.PointerEvent<HTMLCanvasElement>) {
    const d = drag.current; if (!d) return;
    drag.current = null;
    if (d.tool === 'select') return;
    if (e.type !== 'pointerup') { if (canvas.current) render(d.before, canvas.current); return; }
    drawDrag(d, point(e));
    if (d.working.pixels.some((v, i) => v !== d.before.pixels[i])) commit(d.working, d.before);
  }
  async function applyLayerComposite() {
    if (!design || !layerComposite || busy) return;
    if (layerComposite.base !== design) { setError('The indexed design changed after this composite arrived. Return the composite again or extract it as new artwork.'); return; }
    setBusy(true);
    try {
      const image = await createImageBitmap(layerComposite.file);
      try {
        if (latestDesign.current !== design) throw Error('The indexed design changed. The composite was not applied.');
        if (image.width !== design.width || image.height !== design.height) throw Error('The composite has different dimensions. Extract it as new artwork instead.');
        const bitmap = document.createElement('canvas');
        bitmap.width = design.width; bitmap.height = design.height;
        const context = bitmap.getContext('2d');
        if (!context) throw Error('Could not read this composite.');
        context.drawImage(image, 0, 0);
        const out = applyExactComposite(design, design.width, design.height, context.getImageData(0, 0, design.width, design.height).data);
        commit(out);
        setLayerComposite(null);
        setError('');
        setNotice('Composite applied. Unchanged yarn slots were preserved.');
      } finally { image.close(); }
    } catch (cause) { setError((cause as Error).message); }
    finally { setBusy(false); }
  }
  function saveProject() {
    if (!design) return;
    save(JSON.stringify(serialize(design)), 'weavecore-project.json', 'application/json');
    setDirty(false);
    setNotice('Editable project saved. Keep this file to resume your work.');
  }
  function syncDimensions(before: Design, next: Design) {
    if (before.width !== next.width) setZoom(Math.min(2, 700 / next.width));
    setResizeWidth(next.width);
    setResizeHeight(next.height);
  }
  function operation(fn: () => Design) {
    try { setError(''); const next = fn(); commit(next); setSelection(null); if (design) syncDimensions(design, next); }
    catch (e) { setError((e as Error).message); }
  }
  function newDesign() {
    if (!sizeOK(width, height)) { setError('Choose valid dimensions, up to four million cells.'); return; }
    if (dirty && !window.confirm('Replace the current design? Save your project first if you need it.')) return;
    install({
      schema: 'weavecore.indexed.v1', width, height, pixels: new Uint8Array(width * height),
      palette: [[255, 255, 255], [0, 0, 0]], names: ['Ground', 'Motif'], regions: [],
      provenance: { created: 'blank' },
      report: { used_colors: 1, rgb_mae: null, exact_sampled_rgb: null, notes: [] },
    });
    setActive(1); setHooks(0); setError(''); setNotice('Blank indexed artwork created.');
  }
  function exportBMP(d = design) {
    if (!d) return;
    if (hooks && hooks !== d.width) { setError(`Export width is ${d.width}; the required width is ${hooks}. Change the requirement or edit the design; export will not silently resize it.`); return; }
    save(bmp(d) as BlobPart, 'weavecore-design.bmp', 'image/bmp'); setNotice('8-bit indexed BMP exported with unchanged palette indices. Verify weave mapping in your factory CAD.'); setError('');
  }
  const seam = useMemo(() => design ? seams(design) : null, [design]);
  const counts = useMemo(() => { const values = new Uint32Array(design?.palette.length || 1); design?.pixels.forEach(i => values[i]++); return values; }, [design]);
  return <div className="studio" data-ready={ready}>
    <header className="studio-header"><div className="studio-brand"><span className="weave-mark">▦</span><span>WeaveCore<small>INDEXED DESIGN STUDIO</small></span></div><span className="studio-tag">From reference to editable pixels</span><div className="button-row"><button disabled={!ready} onClick={newDesign}>New blank design</button><button disabled={!ready} onClick={() => fileInput.current?.click()}>Open image / project</button></div><input ref={fileInput} hidden disabled={!ready} type="file" accept=".png,.jpg,.jpeg,.webp,.bmp,.tif,.tiff,.json" onChange={e => { if (e.target.files?.[0]) void choose(e.target.files[0]); e.target.value = ''; }} /></header>
    <div className="studio-banner"><p>Public trial · Local editing and optional AI photo analysis</p><button type="button" disabled={!ready} onClick={() => { if (!dirty || window.confirm("Replace the current design? Save your project first if you need it.")) { install(sampleDesign()); setDirty(false); setError(""); setNotice("Sample loaded. Choose a swatch and try the pencil."); } }}>Load sample design</button></div>
    {(error || notice) && <div className={error ? 'studio-message error' : 'studio-message'} role={error ? 'alert' : 'status'}>{error || notice}</div>}
    <div className="studio-layout">
      <aside className="studio-left">
        <section><h2>Reference & extraction</h2><p className="muted">Start with a flat CAD screenshot or the clearest visible repeat. Remove app controls with the four-point crop.</p>
          <button className="upload-area" disabled={!ready} onClick={() => fileInput.current?.click()}>{file ? file.name : '＋ Choose a saree design'}<small>PNG · JPG · BMP · TIFF · WebP · Project</small></button>
          {file && <label>Image type
            <select value={sourceKind} onChange={event => {
              const photo = event.target.value === 'photo';
              setSourceKind(photo ? 'photo' : 'artwork');
              setCorners([]);
              setOcclusion([]);
              setMasking(false);
              setPin(photo);
            }}>
              <option value="artwork">Flat artwork or CAD screenshot</option>
              <option value="photo">Saree on a person</option>
            </select>
          </label>}
          {file && sourceKind === 'photo' && <>
            <p className="muted">Mark a flat fabric patch inside the saree. Leave out skin, background and deep folds. Include two or more copies for repeat detection.</p>
            <label>Photo extraction
              <select value={photoTask} onChange={event => { setMasking(false); setOcclusion([]); setPhotoTask(event.target.value === 'repeat' ? 'repeat' : 'motif'); }}>
                <option value="repeat">Find a repeating unit</option>
                <option value="motif">Extract one motif or panel</option>
              </select>
            </label>
          </>}
          {file && <div className="photo-analysis-controls">
            <button type="button" disabled={busy} aria-describedby="weavecore-photo-privacy" onClick={runPhotoAnalysis}>Analyze saree photo</button>
            <p className="muted" id="weavecore-photo-privacy">Photo analysis sends a reduced copy to the configured vision model. If this installation uses Gemini, Google may use free-tier inputs to improve its products. Manual editing stays on your device.</p>
            {photoResult && <>
              <label>Photo outline overlay
                <select value={overlay} onChange={event => setOverlay(event.target.value as typeof overlay)}>
                  <option value="panels">Body, border and pallu</option><option value="saree">Saree only</option>
                  <option value="zari">Proposed zari</option><option value="off">Hide outlines</option>
                </select>
              </label>
              <ul className="assembly-list">
                {photoResult.drafts.map((draft, index) => <li key={index}>
                  <strong>{draft.kind}</strong>{' · '}
                  {draft.design ? <>
                    <span>{draft.repeat ? 'Repeat draft' : 'Visible patch'}</span>
                    <button type="button" disabled={!sourceSize[0] || !photoResult.analysis.panels[index]?.crop} onClick={() => {
                      const proposal = photoResult.analysis.panels[index]?.crop;
                      if (!proposal || !sourceSize[0]) return;
                      const [w, h] = sourceSize;
                      const points = proposal.map(([x, y]) => [Math.round(x * (w - 1) / 1000), Math.round(y * (h - 1) / 1000)]);
                      const distance = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
                      setWidth(Math.max(2, Math.min(512, Math.round((distance(points[0], points[1]) + distance(points[3], points[2])) / 2))));
                      setHeight(Math.max(2, Math.min(512, Math.round((distance(points[0], points[3]) + distance(points[1], points[2])) / 2))));
                      setSourceKind('photo'); setPhotoTask(draft.repeat ? 'repeat' : 'motif');
                      setCorners(points); setOcclusion([]); setMasking(false); setManualRepeats(false); setPin(true);
                      setNotice('Proposed crop loaded. Review it and adjust the corners before extracting.');
                    }}>Review {draft.kind} crop</button>
                    <button type="button" onClick={() => {
                      if (!draft.design || (dirty && !window.confirm('Replace the current work with this draft?'))) return;
                      install(draft.design);
                      if (draft.repeat) setRepeat(true);
                      setNotice(`Opened the ${draft.kind} draft. Review before export.`);
                    }}>Open {draft.kind} draft</button>
                  </> : <span>{draft.error}</span>}
                </li>)}
              </ul>
            </>}
          </div>}
          {sourceURL && <><div className="source-scroll"><div className={'source-frame ' + (pin ? 'pinning' : '')}><img ref={sourceRef} src={sourceURL} alt="Original design reference" onLoad={e => { const im = e.currentTarget; setSourceSize([im.naturalWidth, im.naturalHeight]); if (im.naturalWidth * im.naturalHeight <= 4_000_000) { setWidth(im.naturalWidth); setHeight(im.naturalHeight); } }} onClick={e => {
            if ((!masking && (!pin || corners.length >= 4)) || sourceSize[0] === 0) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const point = [
              Math.min(sourceSize[0] - 1, Math.max(0, Math.round((e.clientX - rect.left) * sourceSize[0] / rect.width))),
              Math.min(sourceSize[1] - 1, Math.max(0, Math.round((e.clientY - rect.top) * sourceSize[1] / rect.height))),
            ];
            if (masking) {
              setOcclusion([...occlusion, point]);
              if (occlusion.length === 1) setMasking(false);
            } else {
              setCorners([...corners, point]);
            }
          }} />{photoResult && overlay !== 'off' && (overlay === 'panels'
            ? photoResult.analysis.panels.map(panel => ({ points: panel.outline, kind: panel.kind }))
            : photoResult.analysis[overlay].map(points => ({ points, kind: overlay }))
          ).map(({ points, kind }, index) => <span key={index} aria-hidden="true"
              className={`photo-outline photo-outline-${kind}`}
              style={{ clipPath: `polygon(${points.map(([x, y]) => `${x / 10}% ${y / 10}%`).join(',')})` }} />)}
          {sourceSize[0] > 0 && corners.map((p, i) => <span key={i} className="pin" style={{ left: `${p[0] / sourceSize[0] * 100}%`, top: `${p[1] / sourceSize[1] * 100}%` }}>{i + 1}</span>)}{occlusion.length === 2 && <span className="occlusion-mark" aria-hidden="true" style={{
              left: `${Math.min(occlusion[0][0], occlusion[1][0]) / sourceSize[0] * 100}%`,
              top: `${Math.min(occlusion[0][1], occlusion[1][1]) / sourceSize[1] * 100}%`,
              width: `${(Math.abs(occlusion[1][0] - occlusion[0][0]) + 1) / sourceSize[0] * 100}%`,
              height: `${(Math.abs(occlusion[1][1] - occlusion[0][1]) + 1) / sourceSize[1] * 100}%`,
            }} />}</div></div><div className="button-row"><button onClick={() => { setCorners([]); setOcclusion([]); setMasking(false); setPin(true); }}>Pin crop corners</button>{pin && corners.length > 0 && <button type="button" onClick={() => { setCorners(corners.slice(0, -1)); setOcclusion([]); setMasking(false); }}>Undo last corner</button>}{sourceKind === 'artwork' && <button onClick={() => { setCorners([]); setPin(false); }}>Full image</button>}</div>{pin && <p className="muted">Click top-left → top-right → bottom-right → bottom-left. {corners.length}/4 selected.</p>}</>}
          {file && sourceKind === 'photo' && photoTask === 'repeat' && <>
            <label className="check"><input type="checkbox" checked={manualRepeats} onChange={event => setManualRepeats(event.target.checked)} />I know how many copies are in the crop</label>
            {manualRepeats && <>
              <p className="muted">Outline complete copies. Set the crop grid to a multiple of the copy count on each axis.</p>
              <div className="field-row">
                <NumberField label="Copies across crop" max={64} value={copiesAcross} onChange={setCopiesAcross} />
                <NumberField label="Copies down crop" max={64} value={copiesDown} onChange={setCopiesDown} />
              </div>
            </>}
          </>}
          {sourceKind === 'photo' && photoTask === 'repeat' && corners.length === 4 && <>
            <div className="button-row">
              <button type="button" onClick={() => { setOcclusion([]); setMasking(true); }}>Mark an obstruction</button>
              {occlusion.length > 0 && <button type="button" onClick={() => { setOcclusion([]); setMasking(false); }}>Clear obstruction</button>}
            </div>
            {masking && <p role="status">Click opposite corners around the obstruction ({occlusion.length}/2).</p>}
            {occlusion.length === 2 && <p className="muted">Obstruction marked. Recovery needs two agreeing copies for each missing cell.</p>}
          </>}
          <div className="field-row"><NumberField label="Output columns" value={width} onChange={setWidth} /><NumberField label="Output rows" value={height} onChange={setHeight} /></div>
          {sourceKind === 'artwork' && <label>Color handling<select value={mode} onChange={e => setMode(e.target.value)}><option value="preserve">Preserve exact sampled colors</option><option value="reduce">Reduce colors for a photograph</option></select></label>}
          {(sourceKind === 'photo' || mode === 'reduce') && <NumberField label="Maximum palette colors" min={2} max={256} value={colors} onChange={setColors} />}
          <button className="primary" disabled={!file || busy || (sourceKind === 'photo' && corners.length !== 4)} onClick={() => extract()}>{busy ? 'Extracting…' : sourceKind === 'photo' ? (photoTask === 'repeat' ? 'Find and extract repeat' : 'Extract fabric patch') : design ? 'Extract a new design' : 'Extract editable design'}</button>
          {file && sourceKind === 'artwork' && <button type="button" disabled={busy || mode !== 'preserve'} onClick={() => extract(true)}>Extract one exact repeat</button>}
          {file && sourceKind === 'artwork' && <p className="muted">Exact repeat uses the file’s original pixel grid, ignoring the output size fields. Use flat artwork with two visible copies and a straight rectangular crop if needed.</p>}
          <p className="muted">Photos can lose or hide details. Color reduction is an approximation; missing motifs are never silently replaced.</p>
        </section>
        {design && <section><h2>Palette <span>{counts.filter(v => v > 0).length} used</span></h2><div className="palette">{design.palette.map((c, i) => (showAllColors || counts[i] > 0 || i === active) && <button key={i} className={i === active ? 'chosen' : ''} aria-pressed={i === active} style={{ background: hex(c), opacity: counts[i] ? 1 : .45 }} title={`${i} · ${design.names[i]} · ${counts[i]} pixels`} aria-label={`Palette index ${i}`} onClick={() => setActive(i)}>{i === active ? '✓' : ''}</button>)}</div><label className="check"><input type="checkbox" checked={showAllColors} onChange={e => setShowAllColors(e.target.checked)} />Show unused slots</label><label>Index {active} · {counts[active]} pixels<input value={design.names[active]} maxLength={80} onChange={e => { const n = clone(design); n.names[active] = e.target.value; commit(n); }} /></label><label>Display color (keeps index)<input type="color" value={hex(design.palette[active])} onChange={e => { const v = e.target.value; const n = clone(design); n.palette[active] = [1, 3, 5].map(k => parseInt(v.slice(k, k + 2), 16)) as RGB; commit(n); }} /></label><button disabled={design.palette.length >= 256} onClick={() => { const n = clone(design); n.palette.push([255, 255, 255]); n.names.push('New color'); commit(n); setActive(n.palette.length - 1); }}>＋ Add palette slot</button></section>}
      </aside>
      <section className="studio-center">
        {design ? <><div className="editor-toolbar"><div className="button-row">{(Object.keys(toolNames) as Tool[]).map(t => <button className={tool === t ? 'active' : ''} aria-pressed={tool === t} key={t} onClick={() => setTool(t)}>{toolNames[t]}</button>)}</div><div className="button-row"><button disabled={!history.length} onClick={undo}>Undo</button><button disabled={!future.length} onClick={redo}>Redo</button></div></div>
          <div className="editor-options"><label>Zoom<select aria-label="Zoom" value={zoom} onChange={e => setZoom(Number(e.target.value))}>{Array.from(new Set([zoom, .25, .5, 1, 2, 4, 8, 16])).sort((a, b) => a - b).map(v => <option value={v} key={v}>{Math.round(v * 100)}%</option>)}</select></label><label>Brush<select value={brush} onChange={e => setBrush(Number(e.target.value))}>{[1, 2, 3, 5, 9].map(v => <option key={v}>{v}</option>)}</select></label><label className="check"><input type="checkbox" checked={grid} onChange={e => setGrid(e.target.checked)} />Pixel grid</label><button onClick={() => setZoom(Math.min(2, 700 / design.width))}>Fit width</button></div>
          <div className="editor-options">
            <label>Background slot<select value={Math.min(background, design.palette.length - 1)} onChange={e => setBackground(Number(e.target.value))}>{design.names.map((name, i) => <option key={i} value={i}>{i} · {name}</option>)}</select></label>
            {tool === 'rectangle' && <label className="check"><input type="checkbox" checked={solidShape} onChange={e => setSolidShape(e.target.checked)} />Solid rectangle</label>}
            <span className="muted">Eraser paints the background slot. Keys: B pencil, E eraser, L line, R rectangle, G fill, I pick, M select.</span>
          </div>
          <div className="canvas-scroll"><div className="pixel-surface" style={{ width: design.width * zoom, height: design.height * zoom }}><canvas ref={canvas} aria-label="Editable indexed design" style={{ width: '100%', height: '100%' }} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} />{grid && zoom >= 8 && <div className="pixel-grid" style={{ backgroundSize: `${zoom}px ${zoom}px` }} />}{selection && <div className="pixel-selection" style={{ left: selection.x * zoom, top: selection.y * zoom, width: selection.width * zoom, height: selection.height * zoom }} />}</div></div>
          <div className="canvas-status"><span>{design.width} × {design.height} cells · 8-bit indexed</span><span>{cursor || 'Zoom in to inspect individual cells'}</span></div>
          <LayerWorkspace onArtwork={async file => {
            if (busy) return;
            await choose(file);
            setLayerComposite({ file, base: layerSentBase.current ?? design });
          }} snapshot={async () => {
            layerSentBase.current = design;
            const surface = document.createElement('canvas');
            render(design, surface);
            const png = await new Promise<Blob>((resolve, reject) => surface.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png'));
            return png.arrayBuffer();
          }} />
          {layerComposite && <div className="button-row">
            <button type="button" disabled={busy} onClick={applyLayerComposite}>Apply composite without changing yarn slots</button>
            <span className="muted">Requires unchanged dimensions and unambiguous colors. For other edits, use the reference extraction tools.</span>
          </div>}
          <div className="repeat-heading"><h2>Repeat inspection</h2><button onClick={() => setRepeat(v => !v)}>{repeat ? 'Hide' : 'Show 3 × 3 preview'}</button></div>{repeat && <div className="repeat-preview"><canvas ref={preview} /></div>}
          <p className="muted">Edge index differences: horizontal {(seam!.x * 100).toFixed(1)}% · vertical {(seam!.y * 100).toFixed(1)}%. This is a seam diagnostic, not a guarantee of a seamless motif.</p>
        </> : <div className="studio-empty"><div className="woven-art" /><span className="eyebrow">DESIGNED FOR THE DOT WORK</span><h1>Keep every<br />detail intentional.</h1><p>Extract your saree artwork into a real indexed canvas. Refine zari, meena, borders and repeats at the pixel level, then export an editable bitmap.</p><button className="primary" disabled={!ready} onClick={() => { install(sampleDesign()); setDirty(false); }}>Try the sample design</button><div className="empty-features"><span>Exact palette preservation</span><span>Pixel editing & undo</span><span>8-bit BMP export</span></div></div>}
      </section>
      <aside className="studio-right">
        <PanelAssembly design={design} selection={selection} onAssemble={assembled => {
          if (design) {
            commit(assembled);
            setSelection(null);
            setZoom(Math.min(2, 700 / assembled.width));
            setRepeat(false);
          } else {
            install(assembled);
          }
          setError('');
          setNotice('Saree panels assembled. Review the palette before exporting.');
        }} />
        {design ? <><section><h2>Panels & repeats</h2><p className="muted">Drag with Select panel to isolate a body, border, pallu or motif. Rectangles stay editable in the project.</p><label>Panel name<input value={regionName} maxLength={80} onChange={e => setRegionName(e.target.value)} /></label>
          {selection && <><div className="field-row"><NumberField label="X" min={0} value={selection.x} onChange={v => setSelection({ ...selection, x: v })} /><NumberField label="Y" min={0} value={selection.y} onChange={v => setSelection({ ...selection, y: v })} /></div><div className="field-row"><NumberField label="Width" value={selection.width} onChange={v => setSelection({ ...selection, width: v })} /><NumberField label="Height" value={selection.height} onChange={v => setSelection({ ...selection, height: v })} /></div><div className="button-row"><button onClick={() => { if (!validRegion(selection, design.width, design.height) || design.regions.length >= 100) { setError('Invalid selection or panel limit reached.'); return; } const n = clone(design); n.regions.push({ ...selection, name: regionName }); commit(n); }}>Save panel</button><button onClick={() => operation(() => crop(design, selection))}>Crop to panel</button><button onClick={() => operation(() => paintSelection(design, selection, active))}>Fill selection</button></div></>}
          {design.regions.map((r, i) => <div className="region-row" key={i}><button onClick={() => { setSelection(r); setRegionName(r.name); }}>{r.name} <small>{r.width} × {r.height}</small></button><button aria-label={`Delete ${r.name}`} onClick={() => { const n = clone(design); n.regions.splice(i, 1); commit(n); }}>×</button></div>)}
          <div className="button-row"><button onClick={() => operation(() => flip(design, true))}>Mirror ↔</button><button onClick={() => operation(() => flip(design, false))}>Mirror ↕</button></div><div className="field-row"><NumberField label="Across" max={64} value={across} onChange={setAcross} /><NumberField label="Down" max={64} value={down} onChange={setDown} /></div><label>Repeat layout
            <select value={repeatMode} onChange={event => setRepeatMode(event.target.value as RepeatMode)}>
              <option value="straight">Straight</option>
              <option value="mirror">Alternating mirror</option>
              <option value="half-drop">Half-drop columns</option>
              <option value="brick">Half-brick rows</option>
            </select>
          </label><button onClick={() => operation(() => tile(design, across, down, repeatMode))}>Build repeats</button>
          <div className="field-row">
            <NumberField label="Target panel columns" value={panelWidth} onChange={setPanelWidth} />
            <NumberField label="Target panel rows" value={panelHeight} onChange={setPanelHeight} />
          </div>
          <button onClick={() => operation(() => {
            const panel = tileToSize(design, panelWidth, panelHeight, repeatMode);
            return panel;
          })}>Tile to panel size</button>
          <p className="muted">Tile a clean repeat at its current pixel size. Partial copies end at the panel edge.</p></section>
          <section>
            <h2>Canvas transforms</h2>
            <div className="button-row">
              <button onClick={() => operation(() => rotateQuarter(design, false))}>Rotate left 90°</button>
              <button onClick={() => operation(() => rotateQuarter(design, true))}>Rotate right 90°</button>
            </div>
            <div className="field-row"><NumberField label="New canvas columns" value={resizeWidth} onChange={setResizeWidth} /><NumberField label="New canvas rows" value={resizeHeight} onChange={setResizeHeight} /></div>
            <div className="button-row">
              <button onClick={() => operation(() => resizeIndexed(design, resizeWidth, resizeHeight, 'canvas', Math.min(background, design.palette.length - 1)))}>Resize canvas only</button>
              <button onClick={() => operation(() => resizeIndexed(design, resizeWidth, resizeHeight, 'scale', Math.min(background, design.palette.length - 1)))}>Scale indexed artwork</button>
            </div>
            <p className="muted">Canvas resize keeps artwork anchored at top left. Scaling uses nearest-neighbor sampling, with no new colors.</p>
          </section>
          <section>
            <h2>Motif and palette edits</h2>
            <button disabled={!selection || !validRegion(selection, design.width, design.height)} onClick={() => {
              if (!selection) return;
              setMotif(crop(design, selection));
              setMotifMapping(null);
              setMotifGround(-1);
              setPasteX(selection.x);
              setPasteY(selection.y);
            }}>Copy selected motif</button>
            <label>Open saved motif
              <input type="file" accept=".json,application/json" onChange={event => {
                const file = event.currentTarget.files?.[0];
                if (file) void openMotif(file);
                event.currentTarget.value = '';
              }} />
            </label>
            {motif && <>
              <button onClick={() => save(JSON.stringify(serialize(motif)), 'weavecore-motif.json', 'application/json')}>
                Save motif file
              </button>
              <div className="field-row">
                <NumberField label="Paste column" min={0} value={pasteX} onChange={setPasteX} />
                <NumberField label="Paste row" min={0} value={pasteY} onChange={setPasteY} />
              </div>
              {motifMapping ? <>
                <label>Motif index to leave transparent
                  <select value={motifGround} onChange={event => setMotifGround(Number(event.target.value))}>
                    <option value={-1}>None</option>
                    {motifIndices.map(index => <option key={index} value={index}>{index} · {motif.names[index]}</option>)}
                  </select>
                </label>
                {motifIndices.filter(index => index !== motifGround).map(index => (
                  <label key={index}>Destination for motif index {index} · {motif.names[index]}
                    <select value={motifMapping.get(index) ?? -1} onChange={event => {
                      const target = Number(event.target.value);
                      setMotifMapping(previous => new Map(previous).set(index, target));
                    }}>
                      <option value={-1}>Choose a destination</option>
                      {design.names.map((name, target) => <option key={target} value={target}>{target} · {name}</option>)}
                    </select>
                  </label>
                ))}
              </> : <label className="check">
                <input type="checkbox" checked={transparent} onChange={event => setTransparent(event.target.checked)} />
                Skip active palette index when pasting ({active})
              </label>}
              <button onClick={() => operation(() => pasteMotif(
                design, motif, pasteX, pasteY,
                motifMapping ? motifGround : transparent ? active : null,
                motifMapping ?? undefined,
              ))}>
                Paste {motif.width} × {motif.height} motif
              </button>
            </>}
            <label>Replace active index {active} with
              <select value={Math.min(replaceTarget, design.palette.length - 1)} onChange={event => setReplaceTarget(Number(event.target.value))}>
                {design.names.map((name, index) => <option key={index} value={index}>{index} · {name}</option>)}
              </select>
            </label>
            <button disabled={active === Math.min(replaceTarget, design.palette.length - 1)}
              onClick={() => operation(() => replaceIndex(design, active, Math.min(replaceTarget, design.palette.length - 1), selection ?? undefined))}>
              Replace index in {selection ? 'selection' : 'canvas'}
            </button>
          </section>
          <section><h2>Extraction evidence</h2><dl><dt>Sampled RGB preserved</dt><dd>{design.report.exact_sampled_rgb === null ? 'Not measured' : design.report.exact_sampled_rgb ? 'Yes, at extraction' : 'No — colors reduced'}</dd><dt>Mean RGB error at extraction</dt><dd>{design.report.rgb_mae === null ? 'Not measured' : design.report.rgb_mae.toFixed(2) + ' / 255'}</dd></dl><p className="muted">Compared with sampled input, before manual edits. This does not measure recovery of the original loom design.</p>{design.report.notes.map((note, i) => <p className="report-note" key={i}>{note}</p>)}</section>
          <section><h2>Save & export</h2><NumberField label="Required export width (0 = any)" min={0} value={hooks} onChange={setHooks} /><p className="muted">No resizing or palette remapping during export. Assign weave structures and verify controller compatibility in your factory workflow.</p><button className="primary" onClick={() => exportBMP()}>Export indexed BMP</button><button onClick={saveProject}>Save editable project{dirty ? ' •' : ''}</button><button onClick={() => { const d = document.createElement('canvas'); render(design, d); d.toBlob(b => { if (b) save(b, 'weavecore-preview.png', 'image/png'); }); }}>Export PNG preview</button><button disabled={!selection} onClick={() => { if (selection) { try { const d = crop(design, selection); save(bmp(d) as BlobPart, 'weavecore-panel.bmp', 'image/bmp'); } catch (e) { setError((e as Error).message); } } }}>Export selected panel BMP</button></section>
        </> : <section><h2>A faithful starting point</h2><ol><li>Choose a source and set the intended grid dimensions.</li><li>Preserve exact colors for CAD screenshots, or explicitly reduce a photo’s colors.</li><li>Correct cells, name palette slots and inspect repeats.</li><li>Save the editable project and export an indexed BMP.</li></ol><p className="muted">Manual image processing, editing and exports run in your browser. Save an editable project to retain palette indices between sessions.</p></section>}
      </aside>
    </div>
    <footer>WeaveCore · Artwork preparation for silk saree designers <span>Save your project before closing this tab.</span></footer>
  </div>;
}
