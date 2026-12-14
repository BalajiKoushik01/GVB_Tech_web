import React, { useState } from 'react';
import { Design, Piece, Pieces, assemble } from '../model';
export function Assembly({
  design,
  parts,
  update,
  apply,
}: {
  design: Design;
  parts: Pieces;
  update: (value: Pieces) => void;
  apply: (fn: () => Design) => void;
}) {
  const [name, setName] = useState<Piece>('Body'),
    [top, setTop] = useState(false);
  const width =
    (parts.Body?.width ?? 0) + (parts['Left border']?.width ?? 0) + (parts['Right border']?.width ?? 0);
  return (
    <section>
      <h2>Saree layout</h2>
      <label>
        Store current graph as
        <select value={name} onChange={(e) => setName(e.target.value as Piece)}>
          {['Body', 'Left border', 'Right border', 'Pallu'].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <button onClick={() => update({ ...parts, [name]: design })}>
        {parts[name] ? 'Replace ' : 'Store '}
        {name}
      </button>
      {(Object.keys(parts) as Piece[]).map((key) => (
        <div className="region-row" key={key}>
          <button onClick={() => apply(() => parts[key]!)}>
            {key}
            <small>
              {parts[key]!.width} × {parts[key]!.height} · Open copy
            </small>
          </button>
          <button
            aria-label={'Remove ' + key}
            onClick={() => {
              const next = { ...parts };
              delete next[key];
              update(next);
            }}
          >
            ×
          </button>
        </div>
      ))}
      <p className="muted">
        Store each finished section before opening the next image. Borders tile down the body. The pallu spans{' '}
        {width || 'all'} columns once.
      </p>
      <label className="check">
        <input type="checkbox" checked={top} onChange={(e) => setTop(e.target.checked)} />
        Place pallu at top
      </label>
      <button disabled={!parts.Body} onClick={() => apply(() => assemble(parts, top))}>
        Assemble layout
      </button>
      <small>Assembly creates a combined palette. Store a section again after editing it.</small>
    </section>
  );
}
