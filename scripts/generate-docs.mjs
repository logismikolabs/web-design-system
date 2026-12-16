// Generates per-component documentation pages into an output directory
// (docs/components by default; CI passes _site/components).
// Usage: node scripts/generate-docs.mjs [outDir]
// Requires dist/catalogue.js (run npm run build first).
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPONENTS } from '../dist/catalogue.js';

const outDir = process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'components');

function esc(s) {
  return String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function code(s) { return `<code>${esc(s)}</code>`; }

// Curated metadata overrides for components whose API is richer than the
// catalogue one-liner. Everything else gets accurate generic defaults.
const META = {
  'll-button': {
    props: [['variant', 'primary | secondary | ghost | dark | danger | outline | link', 'Visual style'], ['size', 'sm | md | lg', 'Control height and padding'], ['href', 'string', 'Renders an anchor instead of a button'], ['disabled', 'boolean', 'Removes interactivity'], ['loading', 'boolean', 'Shows a spinner and aria-busy'], ['type', 'button | submit | reset', 'Native button type']],
    events: [['click', 'Native click on the inner button or anchor']],
    slots: ['(default) Label content', 'icon-start', 'icon-end'],
    example: '<ll-button variant="primary">Ship it</ll-button>\n<ll-button variant="outline">Preview</ll-button>\n<ll-button variant="danger" size="sm">Delete</ll-button>',
    a11y: 'Native button or anchor semantics. Loading adds aria-busy. Focus ring uses deep teal on light surfaces.',
    when: 'Use for the one primary action per view and secondary actions beside it. Use ll-link-button for navigation that merely looks like a button.',
    whenNot: 'Do not use for more than one primary action in a group.',
  },
  'll-input': {
    props: [['label', 'string', 'Visible label text'], ['placeholder', 'string', 'Placeholder text'], ['value', 'string', 'Current value'], ['name', 'string', 'Form field name'], ['required', 'boolean', 'Native required validation'], ['disabled', 'boolean', 'Disables the field'], ['readonly', 'boolean', 'Read-only field']],
    events: [['input / change', 'Native events from the inner input'], ['blur validation', 'Shows the native validation message when invalid']],
    slots: ['label (alternative to the label attribute)', 'help'],
    example: '<ll-input label="Email" type="email" required placeholder="you@example.com"></ll-input>',
    a11y: 'Label element wraps the control; errors use role=alert and aria-invalid. Form-associated via ElementInternals.',
  },
  'll-select': {
    props: [['label', 'string', 'Visible label'], ['value', 'string', 'Selected option value'], ['placeholder', 'string', 'Trigger text when nothing is selected'], ['name', 'string', 'Form field name'], ['disabled', 'boolean', 'Disables the control'], ['required', 'boolean', 'Required selection']],
    events: [['ll-change', 'detail.value holds the selected option value'], ['input / change', 'Native-style events after selection']],
    slots: ['(default) ll-option children', 'help'],
    example: '<ll-select label="Tier">\n  <ll-option value="simple">Simple</ll-option>\n  <ll-option value="medium" selected>Medium</ll-option>\n</ll-select>',
    a11y: 'Button with aria-haspopup=listbox and aria-expanded; options use role=option inside a listbox. Escape closes and refocuses the trigger.',
  },
  'll-calendar': {
    props: [['value', 'string (ISO date)', 'Selected date'], ['min / max', 'string (ISO date)', 'Bounds for selectable days']],
    events: [['ll-change', 'detail.value is the selected ISO date']],
    slots: [],
    example: '<ll-calendar value="2026-12-15"></ll-calendar>',
    a11y: 'Grid of day buttons with full aria-labels; arrow keys move by day or week, header buttons change month.',
  },
  'll-date-picker': {
    props: [['label', 'string', 'Field label'], ['value', 'string (ISO date)', 'Selected date'], ['placeholder', 'string', 'Trigger text when unset']],
    events: [['ll-change', 'detail.value is the selected ISO date']],
    slots: [],
    example: '<ll-date-picker label="Release date" value="2026-12-15"></ll-date-picker>',
    a11y: 'Trigger announces expanded state; the calendar inside handles arrow-key navigation; Escape closes.',
  },
  'll-data-table': {
    props: [['columns', 'JSON array', 'Columns as {key,label,sortable} objects'], ['rows', 'JSON array', 'Row objects keyed by column key'], ['page-size', 'number', 'Rows per page (default 10)'], ['filter', 'boolean', 'Show the filter input'], ['caption', 'string', 'Table caption']],
    events: [],
    slots: [],
    example: '<ll-data-table filter page-size="5"\n  columns=\'[{"key":"name","label":"Name","sortable":true},{"key":"size","label":"Size (MB)"}]\'\n  rows=\'[{"name":"alpha","size":12},{"name":"beta","size":4}]\'></ll-data-table>',
    a11y: 'Sort buttons expose aria-sort on headers; filter and pager are labeled; row count is announced politely.',
  },
  'll-dialog': {
    props: [['label', 'string', 'Accessible name for the dialog']],
    events: [['ll-close', 'Emitted when the dialog closes']],
    slots: ['title', '(default) Body content', 'footer'],
    example: '<ll-button id="open-it">Open</ll-button>\n<ll-dialog label="Confirm" id="confirm">\n  <span slot="title">Ship it?</span>\n  <p>Checks are green.</p>\n  <ll-button slot="footer" variant="primary">Ship</ll-button>\n</ll-dialog>',
    a11y: 'Native dialog element: modal backdrop, Escape closes by default, focus is trapped by the platform showModal path.',
  },
  'll-tabs': {
    props: [],
    events: [],
    slots: ['tab (ll-tab children)', 'panel (ll-tab-panel children in the same order)'],
    example: '<ll-tabs>\n  <ll-tab slot="tab" selected>Overview</ll-tab>\n  <ll-tab slot="tab">Budgets</ll-tab>\n  <ll-tab-panel slot="panel" selected>Scan summary.</ll-tab-panel>\n  <ll-tab-panel slot="panel">Size budgets.</ll-tab-panel>\n</ll-tabs>',
    a11y: 'tablist/tab/tabpanel roles; Left and Right arrows move between tabs; only the selected tab is tabbable.',
  },
  'll-toggle-group': {
    props: [['label', 'string', 'Group aria-label'], ['multiple', 'boolean', 'Allow several pressed buttons']],
    events: [['ll-change', 'detail.values lists pressed values']],
    slots: ['(default) ll-toggle-button children'],
    example: '<ll-toggle-group label="View">\n  <ll-toggle-button value="day" pressed>Day</ll-toggle-button>\n  <ll-toggle-button value="week">Week</ll-toggle-button>\n</ll-toggle-group>',
    a11y: 'Buttons keep aria-pressed; the group announces through ll-change only, so wire it to your view state.',
  },
  'll-input-otp': {
    props: [['length', 'number', 'Digit count (default 6)'], ['label', 'string', 'Group aria-label'], ['value', 'string', 'Initial code']],
    events: [['ll-change', 'detail.value is the partial code'], ['ll-complete', 'Fires when every box is filled, detail.value is the full code']],
    slots: [],
    example: '<ll-input-otp length="4" label="Verification code"></ll-input-otp>',
    a11y: 'Each box is labeled by position; auto-advance on type, Backspace returns to the previous box, paste distributes digits.',
  },
  'll-chart': {
    props: [['type', 'bar | line | area', 'Mark type'], ['data', 'JSON array', 'Points as {label, value} objects'], ['label', 'string', 'Accessible chart label']],
    events: [],
    slots: ['caption'],
    example: '<ll-chart type="line" label="Weekly releases" data=\'[{"label":"Mon","value":3},{"label":"Tue","value":7},{"label":"Wed","value":5}]\'></ll-chart>',
    a11y: 'SVG has role=img with an aria-label; every mark carries a title with its exact value.',
  },
  'll-toast-region': {
    props: [],
    events: [],
    slots: ['(default) ll-toast children'],
    example: '<ll-toast-region id="toasts"></ll-toast-region>\n<ll-button id="show-toast">Notify</ll-button>',
    a11y: 'Toasts use status/alert roles by variant and always expose a labeled dismiss button.',
  },
};

const CATEGORY_GUIDANCE = {
  Layout: {
    when: 'Use layout primitives to get spacing and responsiveness from tokens instead of ad-hoc margins.',
    whenNot: 'Do not nest containers inside cards or repeat stack wrappers for one-off margins; use space tokens directly.',
    a11y: 'Layout elements are presentational wrappers. Keep heading order and landmark structure in your page markup.',
  },
  Typography: {
    when: 'Use for consistent brand type scale across pages instead of one-off font styles.',
    whenNot: 'Do not use display sizes for body copy or headings out of order for visual effect alone.',
    a11y: 'll-heading renders a real h1-h6 by level. Keep a single h1 per page and descend without skipping levels.',
  },
  Actions: {
    when: 'Use for commands and navigation actions that need consistent sizing, focus, and button semantics.',
    whenNot: 'Do not use buttons for navigation that belongs in a link, and do not stack multiple primary buttons in one group.',
    a11y: 'Native button or anchor semantics with visible focus. Icon-only variants require the label attribute.',
  },
  Forms: {
    when: 'Use inside ll-form for labeled, validated fields that submit with the page.',
    whenNot: 'Do not use placeholder text as the only label, and do not rebuild validation the platform already provides.',
    a11y: 'Labels wrap or reference controls; errors use role=alert with aria-invalid. Form-associated controls submit real values.',
  },
  Feedback: {
    when: 'Use to show status, progress, and empty states close to the content they describe.',
    whenNot: 'Do not use alerts for routine success noise; prefer inline messages or toasts for transient confirmations.',
    a11y: 'Alerts use role=alert or status by severity; progress exposes valuemin/max/now; decorative loaders are aria-hidden.',
  },
  Navigation: {
    when: 'Use for wayfinding: tabs, breadcrumbs, pagination, menus, and steppers with keyboard patterns included.',
    whenNot: 'Do not use menus for primary page navigation that must be visible, and do not nest interactive landmarks.',
    a11y: 'Landmarks are labeled, tabs and menus support arrow keys and Escape, and current pages use aria-current.',
  },
  'Data display': {
    when: 'Use for presenting structured content: cards, tables, lists, stats, and charts.',
    whenNot: 'Do not force prose into key-value grids, and do not rely on color alone in charts (values are printed).',
    a11y: 'Tables use th scope, charts expose values as text titles, avatars carry role=img with names.',
  },
  Overlay: {
    when: 'Use for focused tasks and supplementary detail that should float above the page.',
    whenNot: 'Do not hide essential content behind hover-only surfaces; keep critical actions in the page flow.',
    a11y: 'Dialogs trap focus via the native element; popovers and menus close on Escape and outside click.',
  },
  Media: {
    when: 'Use for images, galleries, embeds, and audio with predictable ratios and controls.',
    whenNot: 'Do not autoplay media with sound, and do not use lightboxes as the only way to reach content.',
    a11y: 'Images need alt text (ll-image requires it by convention); players use native controls; lightbox closes with Escape.',
  },
  Sections: {
    when: 'Use to assemble pages from the same section rhythms as the Logismiko Labs sites.',
    whenNot: 'Do not stack multiple heroes on one page, and keep one h1 (usually in ll-hero or ll-page-header).',
    a11y: 'Sections are layout wrappers; keep landmarks (header, footer, nav) singular and headings ordered.',
  },
  Utilities: {
    when: 'Use for formatting, announcements, theme, and inclusion helpers instead of inline scripts.',
    whenNot: 'Do not use ll-include for untrusted URLs: it injects fetched HTML by design.',
    a11y: 'Live regions are polite by default; visually-hidden content stays available to screen readers.',
  },
  Advanced: {
    when: 'Use for product-grade patterns (calendars, data tables, resizable panes, pickers) that static primitives cannot express.',
    whenNot: 'Do not reach for these when a simple input or list would do; every advanced component carries more behavior to test.',
    a11y: 'Keyboard patterns follow the underlying widget (grid, listbox, dialog). Check each component page for specifics.',
  },
};

function genericExample(c) {
  const custom = {
    'll-button': '<ll-button variant="primary">Save</ll-button>',
    'll-input': '<ll-input label="Name" placeholder="Ada"></ll-input>',
    'll-card': '<ll-card><span slot="header">Card title</span><p>Card body text.</p></ll-card>',
    'll-badge': '<ll-badge tone="teal">Stable</ll-badge>',
    'll-alert': '<ll-alert variant="success">All checks passed.</ll-alert>',
    'll-avatar': '<ll-avatar name="Ada Lovelace"></ll-avatar>',
    'll-icon': '<ll-icon name="check" size="24"></ll-icon>',
    'll-skeleton': '<ll-skeleton variant="text" lines="3"></ll-skeleton>',
    'll-spinner': '<ll-spinner></ll-spinner>',
    'll-progress-bar': '<ll-progress-bar value="72" max="100" label="Upload"></ll-progress-bar>',
    'll-container': '<ll-container><p>Page content in a centered shell.</p></ll-container>',
    'll-stack': '<ll-stack gap="1rem"><p>First</p><p>Second</p></ll-stack>',
    'll-heading': '<ll-heading level="2">Section heading</ll-heading>',
    'll-text': '<ll-text>Body copy with the brand prose rhythm.</ll-text>',
    'll-divider': '<ll-divider></ll-divider>',
    'll-skip-link': '<ll-skip-link href="#main">Skip to content</ll-skip-link>',
  };
  if (custom[c.tag]) return custom[c.tag];
  if (c.category === 'Forms') return `<${c.tag} label="Label"></${c.tag}>`;
  return `<${c.tag}>Content</${c.tag}>`;
}

function pageFor(c) {
  const meta = META[c.tag] ?? {};
  const guidance = CATEGORY_GUIDANCE[c.category] ?? CATEGORY_GUIDANCE.Layout;
  const example = meta.example ?? genericExample(c);
  const props = meta.props ?? [['class / id / style', 'string', 'Global HTML attributes work on every component']];
  const events = meta.events ?? [['none', 'No custom events. Native click/input events bubble as usual.']];
  const slots = meta.slots ?? ['(default) Content'];
  const a11y = meta.a11y ?? guidance.a11y;
  const when = meta.when ?? guidance.when;
  const whenNot = meta.whenNot ?? guidance.whenNot;
  const rows = (list) => list.map((r) => `<tr>${r.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(c.name)} (${esc(c.tag)}) | web-design-system | Logismiko Labs</title>
  <meta name="description" content="${esc(c.description)} Live demo, API, and accessibility notes for ${esc(c.tag)} from the Logismiko Labs web-design-system." />
  <link rel="canonical" href="https://logismikolabs.github.io/web-design-system/components/${esc(c.tag)}.html" />
  <link rel="icon" type="image/svg+xml" href="../favicon.svg" />
  <link rel="stylesheet" href="../styles.css" />
  <link rel="stylesheet" href="../assets/components/tokens.css" />
  <script type="module" src="../assets/components/index.js"></script>
</head>
<body>
  <header class="site-header">
    <div class="container nav-row">
      <a class="brand" href="../">
        <img src="../favicon.svg" alt="" width="26" height="26" />
        <span>web-design-system</span>
        <span class="brand-pill">v0.2.0</span>
      </a>
      <nav class="nav-links">
        <a href="../#features">Features</a>
        <a href="../#showcase">Showcase</a>
        <a href="../#catalogue">Catalogue</a>
        <a href="https://github.com/logismikolabs/web-design-system">GitHub</a>
      </nav>
    </div>
  </header>
  <main id="main">
    <section class="section" style="padding-top:40px">
      <div class="container">
        <p><a href="../#catalogue">← All components</a></p>
        <h1 style="font-size:2rem;letter-spacing:-.02em;margin:8px 0">${esc(c.name)} <code style="font-size:1.1rem">${esc(c.tag)}</code></h1>
        <p class="lead">${esc(c.description)}</p>
        <h2>Demo</h2>
        <div class="code-card" style="margin-bottom:18px">
          <div class="code-head"><span>Live example</span><span>${esc(c.category)}</span></div>
          <div style="background:#fff;padding:22px">${example}</div>
        </div>
        <pre><code>${esc(example)}</code></pre>
        <h2>Installation</h2>
        <p>Import the package once (every component registers), or import a family module from <code>dist/components/</code> in a bundler. Link <code>tokens.css</code> for brand tokens; components carry fallbacks without it.</p>
        <pre><code>import 'web-design-system';</code></pre>
        <h2>API</h2>
        <h3>Attributes</h3>
        <div class="table-wrap"><table><thead><tr><th>Attribute</th><th>Values</th><th>Description</th></tr></thead><tbody>${rows(props)}</tbody></table></div>
        <h3>Events</h3>
        <div class="table-wrap"><table><thead><tr><th>Event</th><th>Detail</th></tr></thead><tbody>${rows(events)}</tbody></table></div>
        <h3>Slots</h3>
        <ul>${slots.map((s) => `<li><code>${esc(s)}</code></li>`).join('')}</ul>
        <h2>Accessibility</h2>
        <p>${esc(a11y)}</p>
        <h2>Guidance</h2>
        <p><strong>When to use:</strong> ${esc(when)}</p>
        <p><strong>When not to use:</strong> ${esc(whenNot)}</p>
        <p><a href="https://github.com/logismikolabs/web-design-system/blob/main/src/catalogue.ts">Source in the catalogue</a> · <a href="../llms.txt">llms.txt</a></p>
      </div>
    </section>
  </main>
  <footer class="site-footer">
    <div class="container footer-row">
      <div><strong>web-design-system</strong> by <a href="https://logismikolabs.github.io/">Logismiko Labs</a> · MIT License</div>
      <div><a href="https://github.com/logismikolabs/web-design-system">GitHub</a> · <a href="mailto:logismikolabs@gmail.com">logismikolabs@gmail.com</a></div>
    </div>
  </footer>
</body>
</html>
`;
}

await mkdir(outDir, { recursive: true });
for (const c of COMPONENTS) {
  await writeFile(path.join(outDir, `${c.tag}.html`), pageFor(c));
}
console.log(`generated ${COMPONENTS.length} component pages in ${outDir}`);
