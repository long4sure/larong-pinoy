/* tools/browser.js - shared helpers: CLI options, puppeteer lookup, headless Edge. */
'use strict';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..');

/** --name value / --flag  ->  { name: 'value', flag: true } */
function options(defaults) {
  const out = { ...defaults };
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) throw new Error('Unexpected argument: ' + argv[i]);
    const key = argv[i].slice(2);
    if (!(key in defaults)) throw new Error('Unknown option --' + key + '. Options: ' + Object.keys(defaults).map((k) => '--' + k).join(' '));
    const hasValue = argv[i + 1] !== undefined && !argv[i + 1].startsWith('--');
    const v = hasValue ? argv[++i] : true;
    out[key] = typeof defaults[key] === 'number' ? Number(v) : v;
    if (Number.isNaN(out[key])) throw new Error('--' + key + ' needs a number');
  }
  return out;
}

/** puppeteer-core from tools/node_modules, or from the DAILY_ARCADE_TOOLS folder. */
function puppeteer() {
  const places = [__dirname, process.env.DAILY_ARCADE_TOOLS].filter(Boolean);
  let file;
  try { file = require.resolve('puppeteer-core', { paths: places }); } catch (e) {
    throw new Error('puppeteer-core not found. Run "npm install" inside the tools folder first.');
  }
  return require(file);
}

function browserPath() {
  const env = process.env;
  const list = [
    env.BROWSER_PATH,
    ...[env['ProgramFiles(x86)'], env.ProgramFiles, env.LOCALAPPDATA].filter(Boolean).flatMap((d) => [
      path.join(d, 'Microsoft/Edge/Application/msedge.exe'),
      path.join(d, 'Google/Chrome/Application/chrome.exe'),
    ]),
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/microsoft-edge', '/usr/bin/google-chrome', '/usr/bin/chromium',
  ];
  const found = list.find((p) => p && fs.existsSync(p));
  if (!found) throw new Error('No Edge or Chrome found. Set BROWSER_PATH to the browser executable.');
  return found;
}

const launch = () => puppeteer().launch({ executablePath: browserPath(), headless: true, args: ['--mute-audio'] });

/** Opens a game stepped by hand (?manual=1). Page problems collect in page.problems. */
async function openGame(browser, { game, width, height, params = {} }) {
  const file = path.join(ROOT, 'games', game, 'index.html');
  if (!fs.existsSync(file)) throw new Error('No such game: ' + file);
  return openPage(browser, file, params, { width, height });
}

async function openPage(browser, file, params, { width, height, wait = 10000 }) {
  const page = await browser.newPage();
  page.problems = [];
  page.on('console', (m) => { if (['error', 'warn', 'warning'].includes(m.type())) page.problems.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => page.problems.push('exception: ' + (e.stack || e)));
  page.on('requestfailed', (r) => page.problems.push('request failed: ' + r.url()));
  await page.setViewport({ width, height });
  await page.goto(pathToFileURL(file) + '?' + new URLSearchParams({ manual: '1', ...params }));
  await page.waitForFunction('window.__arcade && window.__arcade.scenes.top', { timeout: wait }).catch(() => { throw new Error('The page did not start. ' + page.problems.join(' | ')); });
  return page;
}

/** Opens tools/trailer/ stepped by hand, with one of its config files. */
async function openTrailer(browser, { config, width, height }) {
  if (!/^[\w-]+$/.test(config) || !fs.existsSync(path.join(ROOT, 'tools', 'trailer', config + '.js'))) throw new Error('No such trailer config: tools/trailer/' + config + '.js');
  return openPage(browser, path.join(ROOT, 'tools', 'trailer', 'index.html'), { config }, { width, height, wait: 90000 }); // it plays every clip up to its moment first
}

module.exports = { ROOT, options, launch, openGame, openTrailer };
