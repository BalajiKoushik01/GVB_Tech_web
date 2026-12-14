import { Design } from '../model';
import { render } from './raster';

// Paper sheets have fixed cell size and global one-based scales, so the
// designer can join pages without resetting the thread count.
export function printGraph(d: Design, group: number) {
  const across = group * Math.floor(72 / group),
    down = group * Math.floor(100 / group);
  const pages = Math.ceil(d.width / across) * Math.ceil(d.height / down);
  if (pages > 80)
    throw Error('This would print ' + pages + ' pages. Crop to a smaller panel first (maximum 80 sheets).');
  const win = window.open('', '_blank');
  if (!win) throw Error('Allow the print window in your browser.');
  win.opener = null;
  const doc = win.document;
  doc.title = 'WeaveCore graph';
  const style = doc.createElement('style');
  style.textContent =
    '@page{size:A4 portrait;margin:10mm}body{margin:0}canvas{display:block;width:187mm;max-width:100%;break-after:page;margin:auto}canvas:last-child{break-after:auto}button{display:block;margin:12px auto;padding:10px 20px}@media print{button{display:none}}';
  doc.head.append(style);
  const button = doc.createElement('button');
  button.textContent = 'Print or save as PDF · ' + pages + ' sheets';
  button.onclick = () => win.print();
  doc.body.append(button);
  const image = doc.createElement('canvas');
  render(d, image);
  let page = 0;
  for (let y = 0; y < d.height; y += down)
    for (let x = 0; x < d.width; x += across) {
      const c = doc.createElement('canvas');
      c.width = 1152;
      c.height = 1584;
      const ctx = c.getContext('2d')!,
        w = Math.min(across, d.width - x),
        h = Math.min(down, d.height - y);
      ctx.fillStyle = '#173937';
      ctx.font = 'bold 28px Arial';
      ctx.fillText('WeaveCore    /    ' + d.width + ' × ' + d.height, 30, 40);
      ctx.font = '19px Arial';
      ctx.fillText(
        'Sheet ' +
          ++page +
          ' of ' +
          pages +
          '     ·     Columns ' +
          (x + 1) +
          '–' +
          (x + w) +
          '     ·     Rows ' +
          (y + 1) +
          '–' +
          (y + h) +
          '     ·     Group ' +
          group,
        30,
        76,
      );
      ctx.translate(84, 128);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(image, x, y, w, h, 0, 0, w * 14, h * 14);
      ctx.font = '16px Arial';
      ctx.fillStyle = '#182f2d';
      for (const vertical of [true, false]) {
        const n = vertical ? w : h;
        for (let i = 0; i <= n; i++) {
          const heavy = i % group === 0 || i === n;
          ctx.strokeStyle = heavy ? '#141a19' : '#757575aa';
          ctx.lineWidth = heavy ? 2 : 1;
          ctx.beginPath();
          ctx.moveTo(vertical ? i * 14 : 0, vertical ? 0 : i * 14);
          ctx.lineTo(vertical ? i * 14 : w * 14, vertical ? h * 14 : i * 14);
          ctx.stroke();
          if (heavy && i < n)
            ctx.fillText(
              String((vertical ? x : y) + i + 1),
              vertical ? i * 14 : -72,
              vertical ? -12 : i * 14 + 14,
            );
        }
      }
      doc.body.append(c);
    }
}
