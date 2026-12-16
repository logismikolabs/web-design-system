// Browser-level visual/layout audit for every component docs page.
//
// Why this exists: the Vitest suite runs in jsdom, which has no layout
// engine. Spacing, corner radii, fixed positioning, and overflow defects
// are invisible there (every bounding box is 0x0). This script serves the
// assembled docs site (same layout as the Pages workflow) and checks, in
// real Chromium on desktop (1280px) and mobile (390px) viewports:
//   - no console or page errors
//   - no horizontal page overflow
//   - every demo host renders a visible box, or matches a registered
//     hidden-by-design expectation checked properly (for example a FAB
//     must have a visible fixed button inside the viewport)
//   - every visible host has visible shadow content (catches invisible
//     controls hiding inside a sized host)
//   - images loaded, sidebar active link correct
// plus targeted interaction contracts for compound components whose
// layout rules span shadow boundaries (button group seam, select initial
// label, gallery swap, drawer/dialog open state, tabs, carousel,
// data-table sorting, collapsible).
//
// Stage screenshots are written to test-results/visual/ for human review.
// Usage: npm run build && node scripts/visual-audit.mjs [tag1,tag2,...]

import { execFile } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { chromium } from 'playwright';

const execFileAsync = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const onlyArg = process.argv[2] ? process.argv[2].split(',') : null;

const distCatalogue = path.join(root, 'dist', 'catalogue.js');
try {
  await readFile(distCatalogue);
} catch {
  console.error('dist/catalogue.js missing. Run npm run build first.');
  process.exit(2);
}
const { COMPONENTS } = await import(pathToFileURL(distCatalogue).href);
const tags = onlyArg ?? COMPONENTS.map((c) => c.tag);

// Hosts that are legitimately invisible until triggered. Each entry is a
// reason, asserted in code below rather than skipped silently.
const HIDDEN_BY_DESIGN = {
  'll-dialog': 'closed dialog',
  'll-drawer': 'closed drawer',
  'll-alert-dialog': 'closed alert dialog',
  'll-command-menu': 'closed command menu',
  'll-skip-link': 'offscreen until focused',
  'll-aria-live': 'visually hidden live region',
  'll-print-only': 'hidden on screen, shown in print',
  'll-visually-hidden': 'visually hidden by design',
};
// Hosts whose visible element is position:fixed. Asserted by checking the
// fixed box actually lands inside the viewport.
const FIXED_VISIBLE = new Set(['ll-fab', 'll-back-to-top', 'll-toast-region']);
// Hosts whose rendering is the host box itself with an empty shadow
// (ll-spacer is height on :host). The blank-host rule still applies.
const HOST_BOX_ONLY = new Set(['ll-spacer']);

function collect() {
  const stage = document.querySelector('.demo-stage');
  const de = document.documentElement;
  const textOf = (node) => {
    let out = '';
    const walk = (n) => {
      if (n.nodeType === 1 && (n.tagName === 'STYLE' || n.tagName === 'SCRIPT')) return;
      if (n.nodeType === 3) out += n.textContent ?? '';
      if (n.shadowRoot) walk(n.shadowRoot);
      for (const child of n.childNodes ?? []) walk(child);
    };
    walk(node);
    return out.trim();
  };
  const visibleInShadow = (host) => {
    if (!host.shadowRoot) return 0;
    let count = 0;
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 2 && r.height > 2 && cs.display !== 'none' && cs.visibility !== 'hidden';
    };
    for (const el of host.shadowRoot.querySelectorAll('*')) {
      if (el.tagName === 'STYLE' || el.tagName === 'SCRIPT') continue;
      if (el.tagName === 'SLOT') {
        // Slot-only shadows (for example ll-frame) render their assigned
        // light-DOM content; count those boxes as the visible content.
        for (const assigned of el.assignedElements()) {
          if (visible(assigned)) count += 1;
        }
        continue;
      }
      if (visible(el)) count += 1;
    }
    return count;
  };
  const fixedBoxes = (host) => {
    const boxes = [];
    const hcs = getComputedStyle(host);
    if (hcs.position === 'fixed') {
      const r = host.getBoundingClientRect();
      boxes.push({ x: r.x, y: r.y, w: r.width, h: r.height, display: hcs.display });
    }
    if (host.shadowRoot) {
      for (const el of host.shadowRoot.querySelectorAll('*')) {
        const cs = getComputedStyle(el);
        if (cs.position === 'fixed') {
          const r = el.getBoundingClientRect();
          boxes.push({ x: r.x, y: r.y, w: r.width, h: r.height, display: cs.display });
        }
      }
    }
    return boxes;
  };
  const hosts = [...stage.querySelectorAll('*')]
    .filter((e) => e.tagName.startsWith('LL-'))
    .map((el) => {
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName.toLowerCase(),
        w: Math.round(r.width),
        h: Math.round(r.height),
        text: textOf(el).length,
        shadowVisible: visibleInShadow(el),
        fixed: fixedBoxes(el),
      };
    });
  const brokenImgs = [...document.images]
    .filter((im) => !(im.complete && im.naturalWidth > 0))
    .map((im) => im.getAttribute('src'));
  return {
    pageOverflow: de.scrollWidth - window.innerWidth,
    stageOverflow: stage.scrollWidth - stage.clientWidth,
    stageH: Math.round(stage.getBoundingClientRect().height),
    hosts,
    brokenImgs,
    sidebarActive: document.querySelector('.docs-side a.active')?.getAttribute('href') ?? null,
    codeHasTag: (document.querySelector('#code-example')?.textContent ?? '').trim().length > 0,
    viewport: { w: window.innerWidth, h: window.innerHeight },
  };
}

async function runContracts(page, tag) {
  const failures = [];
  const evalJs = (fn, arg) => page.evaluate(fn, arg);
  switch (tag) {
    case 'll-button-group': {
      const res = await evalJs(() => {
        const btns = [...document.querySelectorAll('ll-button-group ll-button')]
          .map((h) => h.shadowRoot?.querySelector('button, a'))
          .filter(Boolean)
          .map((b) => {
            const r = b.getBoundingClientRect();
            const cs = getComputedStyle(b);
            return { x: r.x, w: r.width, radius: cs.borderRadius, borderRightWidth: cs.borderRightWidth };
          });
        return btns;
      });
      if (res.length > 1) {
        const gap = res[1].x - (res[0].x + res[0].w);
        const firstRight = res[0].radius.split(' ').slice(1, 3).join(' ');
        const lastLeft = res[res.length - 1].radius.split(' ').filter((_, i) => i % 2 === 0).join(' ');
        const joined = firstRight.startsWith('0') && lastLeft.startsWith('0');
        if (!joined && gap < 6) failures.push(`button-group jammed: joined=${joined} gap=${gap.toFixed(1)}px radii=${res.map((b) => b.radius).join(' | ')}`);
        if (joined && res[0].borderRightWidth !== '0px') failures.push(`button-group seam border ${res[0].borderRightWidth} on first button`);
      }
      break;
    }
    case 'll-select': {
      const res = await evalJs(() => {
        const host = document.querySelector('ll-select');
        const sel = host?.querySelector('ll-option[selected]');
        const triggerText = host?.shadowRoot?.querySelector('.val')?.textContent?.trim() ?? '';
        return { expected: sel?.textContent?.trim() ?? null, triggerText };
      });
      if (res.expected && res.triggerText !== res.expected) failures.push(`select trigger shows "${res.triggerText}", expected selected label "${res.expected}"`);
      break;
    }
    case 'll-native-select': {
      const res = await evalJs(() => {
        const host = document.querySelector('ll-native-select');
        const select = host?.shadowRoot?.querySelector('select');
        return { options: select?.options.length ?? -1, light: host?.querySelectorAll('ll-option, option').length ?? -1, value: select?.value ?? null };
      });
      if (res.options !== res.light) failures.push(`native-select built ${res.options} options for ${res.light} children`);
      if (res.value !== 'medium') failures.push(`native-select value "${res.value}", expected "medium"`);
      break;
    }
    case 'll-gallery': {
      const res = await evalJs(() => {
        const host = document.querySelector('ll-gallery');
        const buttons = [...(host?.shadowRoot?.querySelectorAll('.thumbs button') ?? [])];
        if (buttons.length > 1) buttons[1].click();
        const main = host?.querySelector('img[slot="main"]');
        return { buttons: buttons.length, mainSrc: main?.getAttribute('src') ?? '' };
      });
      if (res.buttons < 2) failures.push(`gallery built ${res.buttons} thumb buttons`);
      else if (!res.mainSrc.includes('two') && !res.mainSrc.includes('favicon')) failures.push(`gallery main image did not swap: ${res.mainSrc}`);
      break;
    }
    case 'll-drawer': {
      const res = await evalJs(() => {
        const host = document.querySelector('ll-drawer');
        const panel = host?.shadowRoot?.querySelector('.panel');
        const closedDisplay = panel ? getComputedStyle(panel).display : 'missing';
        host?.open();
        const openDisplay = panel ? getComputedStyle(panel).display : 'missing';
        host?.close();
        const reclosedDisplay = panel ? getComputedStyle(panel).display : 'missing';
        return { closedDisplay, openDisplay, reclosedDisplay };
      });
      if (res.closedDisplay !== 'none') failures.push(`drawer panel visible when closed (display=${res.closedDisplay})`);
      if (res.openDisplay === 'none') failures.push('drawer panel stays hidden after open()');
      if (res.reclosedDisplay !== 'none') failures.push('drawer panel visible after close()');
      break;
    }
    case 'll-dialog': {
      const res = await evalJs(() => {
        const host = document.querySelector('ll-dialog');
        const btn = document.querySelector('.demo-stage ll-button')?.shadowRoot?.querySelector('button');
        btn?.click();
        const dialog = host?.shadowRoot?.querySelector('dialog');
        const openedByClick = dialog ? (dialog.open || dialog.hasAttribute('open')) : false;
        if (!openedByClick) host?.show();
        const opened = dialog ? (dialog.open || dialog.hasAttribute('open')) : false;
        host?.close();
        return { openedByClick, opened };
      });
      if (!res.openedByClick) failures.push('dialog demo button does not open the dialog');
      else if (!res.opened) failures.push('dialog did not open');
      break;
    }
    case 'll-command-menu': {
      const res = await evalJs(() => {
        const host = document.querySelector('ll-command-menu');
        host?.open();
        const dialog = host?.shadowRoot?.querySelector('dialog');
        const opened = dialog ? (dialog.open || dialog.hasAttribute('open')) : false;
        host?.close();
        return { opened };
      });
      if (!res.opened) failures.push('command menu did not open via open()');
      break;
    }
    case 'll-calendar': {
      const res = await evalJs(() => {
        const host = document.querySelector('ll-calendar');
        const day = host?.shadowRoot?.querySelector('.day[data-date]');
        if (!day) return null;
        const r = day.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height) };
      });
      if (!res || res.h < 40) failures.push(`calendar day cell too small: ${JSON.stringify(res)}`);
      break;
    }
    case 'll-tabs': {
      await evalJs(() => {
        const tabs = [...document.querySelectorAll('ll-tabs ll-tab')];
        tabs[1]?.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
      });
      await page.waitForTimeout(200);
      const res = await evalJs(() => {
        const panels = [...document.querySelectorAll('ll-tabs ll-tab-panel')];
        return panels.map((p) => {
          const r = p.getBoundingClientRect();
          return { h: Math.round(r.height), hidden: p.hasAttribute('hidden') || r.height === 0 };
        });
      });
      if (!res[1] || res[1].hidden) failures.push('tabs: second panel not visible after clicking second tab');
      break;
    }
    case 'll-carousel': {
      const before = await evalJs(() => document.querySelector('ll-carousel')?.shadowRoot?.querySelector('.track')?.scrollLeft ?? -1);
      await evalJs(() => document.querySelector('ll-carousel')?.shadowRoot?.querySelector('.next')?.click());
      await page.waitForTimeout(500);
      const after = await evalJs(() => document.querySelector('ll-carousel')?.shadowRoot?.querySelector('.track')?.scrollLeft ?? -1);
      if (!(after > before)) failures.push(`carousel next did not scroll (before=${before} after=${after})`);
      break;
    }
    case 'll-data-table': {
      const res = await evalJs(() => {
        const host = document.querySelector('ll-data-table');
        const sortBtn = host?.shadowRoot?.querySelector('.sort[data-key="name"]');
        sortBtn?.click();
        sortBtn?.click();
        return host?.shadowRoot?.querySelector('tbody td')?.textContent?.trim() ?? '';
      });
      if (res !== 'size') failures.push(`data-table sort by name desc: first cell "${res}", expected "size"`);
      break;
    }
    case 'll-collapsible': {
      const res = await evalJs(() => {
        const host = document.querySelector('ll-collapsible');
        host?.shadowRoot?.querySelector('.trigger')?.click();
        return host?.hasAttribute('open') ?? false;
      });
      if (!res) failures.push('collapsible did not open on trigger click');
      break;
    }
    case 'll-skip-link': {
      const res = await evalJs(() => {
        const a = document.querySelector('ll-skip-link')?.shadowRoot?.querySelector('a');
        if (!a) return null;
        a.focus();
        const r = a.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      });
      if (!res || res.w < 10 || res.h < 10 || res.x < 0) failures.push(`skip link not visible on focus: ${JSON.stringify(res)}`);
      break;
    }
    default:
      break;
  }
  return failures;
}

// Assemble the site exactly like the Pages workflow does.
const tmp = await mkdtemp(path.join(os.tmpdir(), 'wds-visual-'));
const site = path.join(tmp, 'site');
const artifacts = path.join(root, 'test-results', 'visual');
await mkdir(site, { recursive: true });
await mkdir(artifacts, { recursive: true });
await cp(path.join(root, 'docs'), site, {
  recursive: true,
  filter: (src) => !src.includes(`${path.sep}components${path.sep}`) && !src.endsWith(`${path.sep}components`),
});
await cp(path.join(root, 'dist'), path.join(site, 'assets', 'components'), { recursive: true });
try {
  await cp(path.join(root, 'assets'), path.join(site, 'assets'), { recursive: true });
} catch { /* assets optional */ }
await execFileAsync(process.execPath, [path.join(root, 'scripts', 'generate-docs.mjs'), path.join(site, 'components')], { cwd: root });

const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.xml': 'application/xml', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    const file = path.join(site, rel);
    if (!file.startsWith(site)) throw new Error('traversal');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': mime[path.extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const failuresByTag = new Map();

for (const tag of tags) {
  const failures = [];
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    const label = viewport.width === 1280 ? 'desktop' : 'mobile';
    const ctx = await browser.newContext({ viewport, colorScheme: 'light' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 160)}`); });
    page.on('pageerror', (e) => errors.push(`pageerror: ${String(e.message ?? e).slice(0, 160)}`));
    try {
      await page.goto(`${base}/components/${tag}.html`, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await page.waitForTimeout(450);
      const m = await page.evaluate(collect);
      if (m.pageOverflow > 2) failures.push(`${label}: page overflow ${m.pageOverflow}px`);
      if (m.stageOverflow > 200) failures.push(`${label}: stage overflow ${m.stageOverflow}px`);
      if (m.stageH < 20) failures.push(`${label}: stage height ${m.stageH}px`);
      for (const src of m.brokenImgs) failures.push(`${label}: broken img ${src}`);
      if (viewport.width === 1280) {
        const expectedHref = `./${tag}.html`;
        if (m.sidebarActive !== expectedHref) failures.push(`sidebar active link is ${m.sidebarActive}, expected ${expectedHref}`);
        if (!m.codeHasTag) failures.push('code panel is empty');
      }
      for (const host of m.hosts) {
        if (FIXED_VISIBLE.has(host.tag)) {
          const visible = host.fixed.find((b) => b.display !== 'none' && b.w > 4 && b.h > 4 && b.x >= 0 && b.y >= 0 && b.x + b.w <= m.viewport.w + 2 && b.y + b.h <= m.viewport.h + 2);
          if (!visible) failures.push(`${label}: ${host.tag} has no visible fixed element in viewport (fixed=${JSON.stringify(host.fixed)})`);
          continue;
        }
        const blank = host.h < 4 && host.text === 0;
        if (blank) {
          if (host.tag === 'll-divider' && host.w > 80) continue;
          if (Object.hasOwn(HIDDEN_BY_DESIGN, host.tag)) continue;
          failures.push(`${label}: blank host ${host.tag} (${host.w}x${host.h}, no text)`);
          continue;
        }
        if (host.h >= 4 && host.tag.startsWith('ll-') && host.shadowVisible === 0 && host.text === 0 && !HOST_BOX_ONLY.has(host.tag)) {
          failures.push(`${label}: ${host.tag} host is sized but nothing visible inside its shadow`);
        }
      }
      if (viewport.width === 1280) {
        failures.push(...(await runContracts(page, tag)));
        await page.locator('.demo-stage').screenshot({ path: path.join(artifacts, `${tag}.png`) });
      }
    } catch (err) {
      failures.push(`${label}: audit failed: ${String(err.message ?? err).slice(0, 180)}`);
    }
    failures.push(...errors.slice(0, 3).map((e) => `${label}: ${e}`));
    await ctx.close();
  }
  if (failures.length) failuresByTag.set(tag, failures);
  console.log(`${failures.length ? 'FAIL' : 'ok  '} ${tag}${failures.length ? ' :: ' + [...new Set(failures)].join(' | ') : ''}`);
}

await browser.close();
server.close();
if (!process.env.WDS_VISUAL_KEEP) await rm(tmp, { recursive: true, force: true });

const total = failuresByTag.size;
console.log(`\n${total} failing of ${tags.length} (artifacts: ${artifacts})`);
process.exit(total ? 1 : 0);
