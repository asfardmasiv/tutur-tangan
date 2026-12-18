import fs from 'fs';
import { Config } from '@remotion/cli/config';

const LOCAL_BROWSERS = [
  'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

const foundBrowser = LOCAL_BROWSERS.find((p) => fs.existsSync(p));

if (foundBrowser) {
  Config.setBrowserExecutable(foundBrowser);
  Config.setChromeMode('chrome-for-testing');
}

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
