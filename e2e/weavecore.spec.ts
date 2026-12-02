import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('visitors can open the trial, edit a sample and export indexed artwork', async ({ page }) => {
  await page.goto('/services');
  await page.getByRole('main').getByRole('link', { name: 'Try WeaveCore' }).click();
  await expect(page.getByRole('heading', { name: 'Try WeaveCore' })).toBeVisible();
  await page.getByRole('button', { name: 'Try the sample design' }).click();
  const canvas = page.getByLabel('Editable indexed design');
  await expect(canvas).toBeVisible();
  await page.getByRole('button', { name: 'Palette index 1', exact: true }).click();
  await canvas.click({ position: { x: 2, y: 2 } });
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeEnabled();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export indexed BMP', exact: true }).click();
  const file = await readFile(await (await download).path());
  expect(file.readUInt16LE(28)).toBe(8);
  expect(file.readInt32LE(18)).toBe(192);
  expect(file.readInt32LE(22)).toBe(144);
  await page.locator('.studio-header input[type=file]').setInputFiles({ name: 'edited.bmp', mimeType: 'image/bmp', buffer: file });
  await page.getByRole('button', { name: 'Extract a new design', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Extraction ready');
  await expect(page.getByText('Original BMP palette slots and sampled indices preserved.')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('saree photo mode requires a fabric selection and extracts a smaller repeat', async ({ page }) => {
  await page.goto('/tools/weavecore');
  await expect(page.locator('.studio')).toHaveAttribute('data-ready', 'true');
  const encoded = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ff8888';
    ctx.fillRect(0, 0, 96, 64);
    ctx.fillStyle = '#000033';
    ctx.fillRect(16, 8, 64, 48);
    ctx.fillStyle = '#ffee99';
    for (let y = 8; y < 56; y += 8) {
      for (let x = 16; x < 80; x += 8) ctx.fillRect(x + 1, y + 2, 3, 3);
    }
    return canvas.toDataURL().split(',')[1];
  });
  await page.locator('.studio-header input[type=file]').setInputFiles({ name: 'fabric.png', mimeType: 'image/png', buffer: Buffer.from(encoded, 'base64') });
  await page.getByLabel('Image type').selectOption('photo');
  const extract = page.getByRole('button', { name: 'Find and extract repeat' });
  await expect(extract).toBeDisabled();
  const image = page.getByAltText('Original design reference');
  await expect(image).toBeVisible();
  const box = (await image.boundingBox())!;
  for (const [x, y] of [[16, 8], [79, 8], [79, 55], [16, 55]]) {
    await image.click({ position: { x: x * box.width / 96, y: y * box.height / 64 } });
  }
  await page.getByLabel('Output columns').fill('64');
  await page.getByLabel('Output rows').fill('48');
  await extract.click();
  await expect(page.getByText('Repeat found on both axes.', { exact: false })).toBeVisible();
  await expect(page.getByText('Combined 9 visible copies', { exact: false })).toBeVisible();
  const canvas = page.getByLabel('Editable indexed design');
  await expect(canvas).toHaveAttribute('width', '8');
  await expect(canvas).toHaveAttribute('height', '8');
  await page.getByRole('button', { name: 'Mark an obstruction' }).click();
  for (const [x, y] of [[17, 10], [18, 11]]) {
    await image.click({ position: { x: x * box.width / 96, y: y * box.height / 64 } });
  }
  await extract.click();
  await expect(page.getByText(/Recovered [1-9]\d* masked cells/)).toBeVisible();
  await expect(canvas).toHaveAttribute('width', '8');
  await page.getByRole('button', { name: 'Clear obstruction' }).click();
  await page.getByLabel('I know how many copies are in the crop').check();
  await page.getByLabel('Copies across crop').fill('8');
  await page.getByLabel('Copies down crop').fill('6');
  await extract.click();
  await expect(page.getByText('Extracted one unit from the specified 8 × 6 layout.', { exact: false })).toBeVisible();
  await expect(canvas).toHaveAttribute('width', '8');
  await page.getByLabel('Target panel columns').fill('19');
  await page.getByLabel('Target panel rows').fill('11');
  await page.getByRole('button', { name: 'Tile to panel size' }).click();
  await expect(canvas).toHaveAttribute('width', '19');
  await expect(canvas).toHaveAttribute('height', '11');


});

test('assemble separate border and body projects and export the joined design', async ({ page }) => {
  await page.goto('/tools/weavecore');
  await expect(page.locator('.studio')).toHaveAttribute('data-ready', 'true');
  // Prove the client studio has hydrated before dispatching its file-input change.
  await page.getByRole('button', { name: 'Try the sample design' }).click();
  await expect(page.getByLabel('Editable indexed design')).toBeVisible();
  const makePanel = (name: string, palette: number[][], names: string[], indices: number[]) => ({
    name: name + '.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      schema: 'weavecore.indexed.v1', width: 3, height: 1, palette, names,
      regions: [], indices: Buffer.from(indices).toString('base64'),
    })),
  });
  await page.getByLabel('Import panel projects').setInputFiles([
    makePanel('Border', [[224, 181, 77], [224, 181, 77]], ['Zari A', 'Zari B'], [0, 1, 0]),
    makePanel('Body', [[10, 80, 55]], ['Ground'], [0, 0, 0]),
  ]);
  await expect(page.getByLabel('Panel 2 name')).toHaveValue('Body');
  await page.getByRole('button', { name: 'Move panel 2 earlier' }).click();
  await expect(page.getByLabel('Panel 1 name')).toHaveValue('Body');
  await page.getByRole('button', { name: 'Build assembled saree' }).click();
  const canvas = page.getByLabel('Editable indexed design');
  await expect(canvas).toHaveAttribute('width', '3');
  await expect(canvas).toHaveAttribute('height', '2');
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export indexed BMP', exact: true }).click();
  const bmp = await readFile(await (await pending).path());
  const start = bmp.readUInt32LE(10);
  expect([...bmp.subarray(start, start + 3)]).toEqual([1, 2, 1]);
  expect([...bmp.subarray(start + 4, start + 7)]).toEqual([0, 0, 0]);
});

test('automatic panel proposals prepare an editable draft without crop clicks', async ({ page }) => {
  const outline = [[100, 100], [900, 100], [900, 900], [100, 900]];
  await page.route('**/api/weavecore/analyze', route => route.fulfill({ json: {
    saree: [outline], zari: [outline],
    panels: [
      { kind: 'pallu', outline, crop: [[200, 200], [800, 200], [800, 800], [200, 800]] },
      { kind: 'border', outline, crop: null },
    ],
  } }));
  await page.goto('/tools/weavecore');
  await expect(page.locator('.studio')).toHaveAttribute('data-ready', 'true');
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#093f78';
    ctx.fillRect(0, 0, 96, 96);
    return canvas.toDataURL().split(',')[1];
  });
  await page.locator('.studio-header input[type=file]').setInputFiles({ name: 'saree.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await page.getByRole('button', { name: 'Analyze saree photo' }).click();
  await expect(page.getByText('No usable patch was identified.', { exact: false })).toBeVisible();
  await page.getByLabel('Photo outline overlay').selectOption('zari');
  await expect(page.locator('.photo-outline-zari')).toHaveCount(1);
  await page.getByRole('button', { name: 'Open pallu draft' }).click();
  await expect(page.getByLabel('Editable indexed design')).toHaveAttribute('width', '57');
});

test('a hosted layer edit returns a PNG source while preserving the indexed design', async ({ page }) => {
  await page.route('https://www.photopea.com/**', route => route.fulfill({
    contentType: 'text/html',
    body: `<script>
      let artwork;
      window.onmessage = event => {
        if (event.data instanceof ArrayBuffer) artwork = event.data;
        else if (event.data === 'app.activeDocument.saveToOE("png");') parent.postMessage(artwork, event.origin);
        parent.postMessage('done', event.origin);
      };
      parent.postMessage('done', '*');
    </script>`,
  }));
  await page.goto('/tools/weavecore');
  await expect(page.locator('.studio')).toHaveAttribute('data-ready', 'true');
  await page.getByRole('button', { name: 'Try the sample design' }).click();
  await page.getByRole('button', { name: 'Open Photopea workspace' }).click();
  await page.getByRole('button', { name: 'Send current design copy' }).click();
  await page.getByRole('button', { name: 'Return active artwork' }).click();
  await expect(page.getByText('Composite loaded as source artwork.', { exact: false })).toBeVisible();
  await expect(page.getByLabel('Editable indexed design')).toBeVisible();
});

test('native drawing and transforms survive project reopen and indexed BMP export', async ({ page }) => {
  await page.goto('/tools/weavecore');
  await expect(page.locator('.studio')).toHaveAttribute('data-ready', 'true');
  await page.getByRole('button', {name: 'Try the sample design'}).click();
  const canvas = page.getByLabel('Editable indexed design');
  await expect(canvas).toBeVisible();
  await page.getByLabel('Output columns').fill('5');
  await page.getByLabel('Output rows').fill('3');
  await page.getByRole('button', {name: 'New blank design'}).click();
  await expect(canvas).toHaveAttribute('width', '5');
  await page.getByLabel('Zoom', {exact: true}).selectOption('8');
  await page.getByRole('button', {name: 'Line', exact: true}).click();
  await canvas.scrollIntoViewIfNeeded();
  const bounds = (await canvas.boundingBox())!;
  await page.mouse.move(bounds.x + 4, bounds.y + 4);
  await page.mouse.down();
  await page.mouse.move(bounds.x + 36, bounds.y + 4);
  await page.mouse.up();
  await page.getByRole('button', {name: 'Rotate right 90°'}).click();
  await expect(canvas).toHaveAttribute('width', '3');
  await page.getByRole('button', {name: 'Undo', exact: true}).click();
  await expect(canvas).toHaveAttribute('width', '5');
  await page.getByRole('button', {name: 'Redo', exact: true}).click();
  await expect(canvas).toHaveAttribute('width', '3');
  const saved = page.waitForEvent('download');
  await page.getByRole('button', {name: /Save editable project/}).click();
  await page.locator('.studio-header input[type=file]').setInputFiles(await (await saved).path().then(async path => ({
    name: 'roundtrip.json', mimeType: 'application/json', buffer: await readFile(path),
  })));
  await expect(page.getByText('Project opened. Palette slots and pixel data restored.')).toBeVisible();
  const output = page.waitForEvent('download');
  await page.getByRole('button', {name: 'Export indexed BMP', exact: true}).click();
  const data = await readFile(await (await output).path());
  expect(data.readUInt16LE(28)).toBe(8);
  expect(data.readInt32LE(18)).toBe(3);
  expect(data.readInt32LE(22)).toBe(5);
  const start = data.readUInt32LE(10);
  for (let row = 0; row < 5; row++) expect([...data.subarray(start + row * 4, start + row * 4 + 4)]).toEqual([0,0,1,0]);
});

test('extract exactly one editable repeat from a flat screenshot and export just the tile', async ({ page }) => {
  await page.goto('/tools/weavecore');
  await expect(page.locator('.studio')).toHaveAttribute('data-ready', 'true');
  await page.getByRole('button',{ name: 'Try the sample design' }).click();
  const encoded = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 10;
    canvas.height = 7;
    const context = canvas.getContext('2d')!;
    const colors = ['#182042','#deb259','#496a51'];
    const tile = [0,1,2,2,0,1];
    for (let y = 0; y < 7; y++) for (let x = 0; x < 10; x++) {
      context.fillStyle = colors[tile[(y % 2) * 3 + x % 3]];
      context.fillRect(x,y,1,1);
    }
    return canvas.toDataURL().split(',')[1];
  });
  await page.locator('.studio-header input[type=file]').setInputFiles({ name: 'repeat.png', mimeType: 'image/png', buffer: Buffer.from(encoded, 'base64') });
  await expect(page.getByLabel('Output columns')).toHaveValue('10');
  await page.getByLabel('Output columns').fill('29');
  await page.getByLabel('Output rows').fill('11');
  await page.getByRole('button',{ name: 'Extract one exact repeat' }).click();
  await expect(page.getByText('One exact repeat extracted.', { exact: false })).toBeVisible();
  await expect(page.getByLabel('Editable indexed design')).toHaveAttribute('width','3');
  const output = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export indexed BMP', exact: true }).click();
  const data = await readFile(await (await output).path());
  expect(data.readUInt16LE(28)).toBe(8);
  expect([data.readInt32LE(18),data.readInt32LE(22)]).toEqual([3,2]);
  const start = data.readUInt32LE(10);
  expect([...data.subarray(start,start + 8)]).toEqual([2,0,1,0,0,1,2,0]);
});

test('designer BMP round trip keeps duplicate-color slot IDs and original dot grid', async ({page}) => {
  await page.goto('/tools/weavecore');
  await expect(page.locator('.studio')).toHaveAttribute('data-ready', 'true');
  const { bmp } = await import('../src/app/tools/weavecore/model');
  const master = [0, 1, 2, 2, 0, 1];
  const original = bmp({
    schema:'weavecore.indexed.v1', width:10, height:7,
    palette:[[4,12,30],[220,186,90],[220,186,90]], names:['Ground','Zari A','Zari B'],
    regions:[], provenance:{}, pixels: Uint8Array.from({length:70}, (_, i) => master[(Math.floor(i/10)%2)*3+i%10%3]),
    report:{used_colors:3,rgb_mae:0,exact_sampled_rgb:true,notes:[]},
  });
  const input = page.locator('.studio-header input[type=file]');
  await input.setInputFiles({name:'designer-source.bmp',mimeType:'image/bmp',buffer:Buffer.from(original)});
  await expect(page.getByLabel('Output columns')).toHaveValue('10');
  await page.getByLabel('Output columns').fill('29');
  await page.getByRole('button',{name:'Extract one exact repeat'}).click();
  const canvas = page.getByLabel('Editable indexed design');
  await expect(canvas).toHaveAttribute('width','3');
  await expect(canvas).toHaveAttribute('height','2');
  const download = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export indexed BMP',exact:true}).click();
  const file = await readFile(await (await download).path());
  const start = file.readUInt32LE(10);
  expect(file.readUInt16LE(28)).toBe(8);
  expect(file.subarray(54,1078)).toEqual(Buffer.from(original.subarray(54,1078)));
  expect([...file.subarray(start,start+8)]).toEqual([2,0,1,0,0,1,2,0]);
  await input.setInputFiles({name:'designer-tile.bmp',mimeType:'image/bmp',buffer:file});
  await expect(page.getByLabel('Output columns')).toHaveValue('3');
  await page.getByRole('button',{name:'Extract a new design'}).click();
  await expect(page.getByText('Original BMP palette slots and sampled indices preserved.')).toBeVisible();
  await page.getByRole('button',{name:'Palette index 2',exact:true}).click();
  await canvas.click({ position:{x:1,y:1} });
  const next = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export indexed BMP',exact:true}).click();
  const edit = await readFile(await (await next).path());
  expect([...edit.subarray(start,start+8)]).toEqual([2,0,1,0,2,1,2,0]);
});
