import path from 'path';
import fs from 'fs';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition, openBrowser } from '@remotion/renderer';

const LOCAL_BROWSERS = [
  'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];
const browserExecutable = LOCAL_BROWSERS.find((p) => fs.existsSync(p)) ?? null;

const FRAMES = [
  { name: 's1-hook', frame: 110 },
  { name: 's2-mood-path', frame: 880 },
  { name: 's3a-camera-L', frame: 1420 },
  { name: 's3b-camera-Z', frame: 1800 },
  { name: 's4-live-suara', frame: 2450 },
  { name: 's5-wellness', frame: 3000 },
  { name: 's6-finale', frame: 3450 },
];

const main = async () => {
  const outDir = path.resolve('out');
  fs.mkdirSync(outDir, { recursive: true });

  const serveUrl = await bundle({
    entryPoint: path.resolve('src/index.ts'),
  });

  const puppeteerInstance = await openBrowser('chrome', {
    browserExecutable,
    chromeMode: 'chrome-for-testing',
  });

  try {
    const composition = await selectComposition({
      serveUrl,
      id: 'TuturTanganShowcase',
      puppeteerInstance,
    });

    for (const item of FRAMES) {
      const output = path.join(outDir, `preview-${item.name}.png`);
      await renderStill({
        composition,
        serveUrl,
        output,
        frame: item.frame,
        puppeteerInstance,
      });
      console.log('Rendered', output);
    }
  } finally {
    await puppeteerInstance.close({ silent: true });
  }
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
