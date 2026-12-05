/** Renders stills of the presentation at the given frames, from one bundle: `tsx pres/stills.ts out/ 99 689 ...`. */
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';

const [dir = '/tmp', ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: new URL('../src/index.ts', import.meta.url).pathname });
const composition = await selectComposition({ serveUrl, id: 'Presentation' });
for (const f of frames) {
  await renderStill({ serveUrl, composition, frame: Number(f), output: `${dir}/f${f}.png`, scale: 0.5 });
  console.log(f);
}
