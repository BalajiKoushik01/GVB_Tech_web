import React, { useEffect, useState, useRef } from 'react';
import { Design, expand, Layout, Plan, serialize, fromJSON } from '../model';
import { NumberField } from './fields';
import { render } from './raster';
export default function Expansion({ design, apply }: { design: Design; apply: (fn: () => Design) => void }) {
  const [layout, setLayout] = useState<Layout>('straight'),
    [gapX, x] = useState(0),
    [gapY, y] = useState(0);
  const [width, w] = useState(design.width * 2),
    [height, h] = useState(design.height * 2);
  const [ground, g] = useState(() => {
    const counts = new Uint32Array(design.palette.length);
    design.pixels.forEach((i) => counts[i]++);
    return counts.indexOf(Math.max(...counts));
  });
  const preview = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState('');
  const plan = React.useMemo<Plan>(
    () => ({
      width,
      height,
      gapX: layout === 'single' ? 0 : gapX,
      gapY: layout === 'single' ? 0 : gapY,
      ground: Math.min(ground, design.palette.length - 1),
      layout,
    }),
    [width, height, gapX, gapY, ground, layout, design.palette.length],
  );
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        render(expand(design, plan), preview.current!);
        setError('');
      } catch (e) {
        setError((e as Error).message);
      }
    }, 90);
    return () => clearTimeout(timer);
  }, [plan, design]);
  return (
    <section>
      <h2>Expand artwork</h2>
      <canvas hidden={!!error} className="mini" ref={preview} aria-label="Live panel preview" />
      {error && <p className="warn">{error}</p>}
      <label>
        Layout
        <select value={layout} onChange={(e) => setLayout(e.target.value as Layout)}>
          <option value="straight">Straight repeat</option>
          <option value="brick">Stagger alternate rows</option>
          <option value="drop">Half-drop columns</option>
          <option value="mirror">Mirror alternate columns</option>
          <option value="single">Resize one motif</option>
        </select>
      </label>
      <div className="field-row">
        <NumberField label="Panel columns" value={width} onChange={w} />
        <NumberField label="Panel rows" value={height} onChange={h} />
      </div>
      {layout !== 'single' && (
        <>
          <div className="field-row">
            <NumberField label="Gap across" value={gapX} min={0} onChange={x} />
            <NumberField label="Gap down" value={gapY} min={0} onChange={y} />
          </div>
          {(gapX > 0 || gapY > 0) && (
            <label>
              Gap colour
              <select value={plan.ground} onChange={(e) => g(+e.target.value)}>
                {design.palette.map((_, i) => (
                  <option key={i} value={i}>
                    {i} · {design.names[i]}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="button-row">
            {[2, 3, 4].map((i) => (
              <button
                key={i}
                onClick={() => {
                  w((design.width + gapX) * i);
                  h((design.height + gapY) * i);
                }}
              >
                {i} × {i}
              </button>
            ))}
          </div>
        </>
      )}
      <small>
        {layout === 'single'
          ? 'Nearest-cell resize can lose thin lines.'
          : 'Partial repeats are clipped at panel edges. Edit the master to update every copy before building.'}
      </small>
      <button
        className="primary"
        onClick={() =>
          apply(() => {
            const out = expand(design, plan);
            const provenance = { ...design.provenance };
            delete provenance.master;
            out.provenance.master = serialize({ ...design, provenance });
            return out;
          })
        }
      >
        {layout === 'single' ? 'Resize motif' : 'Build editable panel'}
      </button>
      {!!design.provenance.master && (
        <button onClick={() => apply(() => fromJSON(design.provenance.master))}>
          Return to master motif
        </button>
      )}
    </section>
  );
}
