const icon =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADQAAABACAAAAABwoAvgAAACtklEQVRIDV3BgWHjOAAEMUz/Re+Tkn3JB2hNGFqTv6ZpCKM1OUZD/pqmkWNqyDGaJn9Ma+QYNUeYq8kfQyPHKEMYmib/M00jxyhzhNE0+W00V44hc4ShOfLLNA05hoyWYzSN/DNXI8camSvMo5HX0DSEuRqNMDQaLdNoHjnmajRyDI3WaLRGQ445ah455mhkNDIaco1Wa45cczQajUZz5BqtHJPXHE2j0TRHrjURRstjjhhNmCOPNdFcLR9DyzUN+VjTNEcjP0bWkB9zNM3RyI+5GvJjtKbRHPkxV0N+jNZkMeTHXA35McJiGvJjZJn8MjQ1NPKxXMvkWj5GU0MjrxFGI4y8RlNDk4+RNRph5FqjKdZoeYym0WgZuaY5yjJNHqNpNJpGrmlkjdbIMa9Gk2mOMJqmkSGM1sjHaE2OEdNojjCv/DOPHEOmaa4wNPkxGjnmaMIcuUaTX6aRa47EXGHNkd+macJcteYIozX5bbQmzFVrjjBak/+ZmDBXrTnC0OSPaeSYo9aQazT5Yxo55mqNPObIX9PINUeTx2ho5GuupslrTR7zS17zS15r8pijeeUxr4y81uQxR/PKNR8Zea0Jo9F85JqvRiOshTmahoxcQ4amOWItzKsRJtcIo3mFHPNLa+QxWaP5iBzzaMgcscyVaT4ix2g0Yo5Y5so0RyNyTEwj5sjEENMQEzkmJhNGTBgxmjCRY2Qy+Zr8M01MyDWZTL5GvqaJCfmapiGskWPIyFe+pmkIa7QwNOQjX9M0cqzRcoymyStfQyPHNJowV5NXPqZp5JijkWO0Rh75mOYKczVyjKbJI6/RGsLQGjlG0+SR1zSNHENr5BrNkSuvORphjuZoYTRNrjymaeRYI0ML82hy5BiaK0yjeYShaYgwNA1hNI8mx9A0pNE0GjlGQ9PkGBpN8x+mHARGLi4LWAAAAABJRU5ErkJggg==';
// A labelled, measurable test image built from WeaveCore's own textile library.
export async function demo() {
  const im = new Image();
  im.src = icon;
  await im.decode();
  const c = document.createElement('canvas');
  c.width = 52;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(im, 0, 0);
  const mask = ctx.getImageData(0, 0, 52, 64).data;
  c.width = 864;
  c.height = 756;
  ctx.fillStyle = '#193f40';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#efc37b';
  for (let i = 0; i < 52 * 64; i++)
    if (mask[i * 4] > 127)
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 3; k++)
          ctx.fillRect((j * 72 + (i % 52) + 10) * 3, (k * 84 + Math.floor(i / 52) + 10) * 3, 3, 3);
  const blob = await new Promise<Blob>((resolve) => c.toBlob((b) => resolve(b!)));
  return new File([blob], 'Butta study.png', { type: 'image/png' });
}
