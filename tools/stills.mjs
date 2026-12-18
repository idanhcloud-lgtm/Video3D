// Render several frames of a composition in one go (bundles once).
// Usage: node tools/stills.mjs <CompositionId> <outDir> <seconds,...> [--guides]
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';

const [id, outDir, list, flag] = process.argv.slice(2);
const props = {guides: flag === '--guides'};
// cloud container: preinstalled headless shell (version folder changes, so the symlink first), no GPU: software WebGL
const browserExecutable = ['/opt/pw-browsers/chromium_headless_shell', '/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell'].find((p) => fs.existsSync(p));
const cloud = Boolean(browserExecutable);
const opts = {
  browserExecutable: cloud ? browserExecutable : null,
  chromiumOptions: {gl: cloud ? 'swangle' : 'angle'},
};
fs.mkdirSync(outDir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id, inputProps: props, ...opts});
for (const sec of list.split(',').map(Number)) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(sec * composition.fps));
  const t0 = Date.now();
  await renderStill({composition, serveUrl, frame, inputProps: props, output: path.join(outDir, `t${sec.toFixed(2).padStart(7, '0')}.png`), ...opts});
  console.log(`t=${sec}s frame ${frame}  ${Date.now() - t0} ms`);
}
