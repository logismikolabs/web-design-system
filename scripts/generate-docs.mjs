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
    example: '<ll-data-table filter page-size="5"\n  columns=\'[{"key":"name","label":"Name","sortable":true},{"key":"status","label":"Status"}]\'\n  rows=\'[{"name":"deps","status":"passed"},{"name":"size","status":"passed"},{"name":"secrets","status":"passed"},{"name":"build","status":"warned"}]\'></ll-data-table>',
    a11y: 'Sort buttons expose aria-sort on headers; filter and pager are labeled; row count is announced politely.',
  },
  'll-dialog': {
    props: [['label', 'string', 'Accessible name for the dialog']],
    events: [['ll-close', 'Emitted when the dialog closes']],
    slots: ['title', '(default) Body content', 'footer'],
    example: '<ll-button onclick="this.nextElementSibling.show()">Open dialog</ll-button>\n<ll-dialog label="Confirm">\n  <span slot="title">Ship it?</span>\n  <p>Checks are green and the size report is attached.</p>\n  <ll-button slot="footer" variant="primary">Ship</ll-button>\n</ll-dialog>',
    a11y: 'Native dialog element: modal backdrop, Escape closes by default, focus is trapped by the platform showModal path.',
  },
  'll-tabs': {
    props: [],
    events: [],
    slots: ['tab (ll-tab children)', 'panel (ll-tab-panel children in the same order)'],
    example: '<ll-tabs>\n  <ll-tab slot="tab" selected>Overview</ll-tab>\n  <ll-tab slot="tab">Budgets</ll-tab>\n  <ll-tab slot="tab">Report</ll-tab>\n  <ll-tab-panel slot="panel" selected>One scan covers config, dependencies, assets, size, secrets, and permissions.</ll-tab-panel>\n  <ll-tab-panel slot="panel">Simple under 15 MB, medium under 25 MB store delivery size.</ll-tab-panel>\n  <ll-tab-panel slot="panel">JSON, Markdown, and HTML reports land as CI artifacts.</ll-tab-panel>\n</ll-tabs>',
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
    example: '<ll-input-otp length="4" label="Verification code" value="4821"></ll-input-otp>',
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
    example: '<ll-toast-region><ll-toast variant="success" duration="0">Release gates passed.</ll-toast></ll-toast-region>',
    a11y: 'Toasts expose status or alert roles by variant and a labeled dismiss button; the region stacks them without trapping focus.',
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
    'll-skip-link': '<p>Press <ll-kbd>Tab</ll-kbd> to reveal the skip link:</p><ll-skip-link href="#main">Skip to content</ll-skip-link>',
    'll-icon-button': '<ll-icon-button icon="check" label="Confirm"></ll-icon-button>',
    'll-button-group': '<ll-button-group><ll-button variant="secondary">Day</ll-button><ll-button variant="primary">Week</ll-button></ll-button-group>',
    'll-link-button': '<ll-link-button href="#catalogue">Browse the catalogue</ll-link-button>',
    'll-toggle-button': '<ll-toggle-button value="grid" pressed>Grid view</ll-toggle-button>',
    'll-copy-button': '<ll-copy-button text="npm install web-design-system"></ll-copy-button>',
    'll-close-button': '<ll-close-button label="Close"></ll-close-button>',
    'll-fab': '<p>Fixed to the bottom-right of the viewport:</p><ll-fab icon="plus" label="Create action">Create</ll-fab>',
    'll-split-button': '<ll-split-button label="Publish">Publish</ll-split-button>',
    'll-download-button': '<ll-download-button href="../llms.txt" download="llms.txt">llms.txt</ll-download-button>',
    'll-print-button': '<ll-print-button></ll-print-button>',
    'll-back-to-top': '<p>The button appears after scrolling 600px. Force it visible with the always attribute:</p><ll-back-to-top always></ll-back-to-top>',
    'll-cluster': '<ll-cluster><ll-chip>Playwright</ll-chip><ll-chip>Node</ll-chip><ll-chip>SQLite</ll-chip></ll-cluster>',
    'll-grid': '<ll-grid min="180px"><ll-card><p>One</p></ll-card><ll-card><p>Two</p></ll-card><ll-card><p>Three</p></ll-card></ll-grid>',
    'll-sidebar': '<ll-sidebar><nav slot="side"><a href="#" style="display:block;padding:6px 0">Overview</a><a href="#" style="display:block;padding:6px 0">Releases</a></nav><main><p>Main column content.</p></main></ll-sidebar>',
    'll-cover': '<ll-cover><h2>Centered cover block</h2></ll-cover>',
    'll-center': '<ll-center><p>Centered on both axes.</p></ll-center>',
    'll-frame': '<div style="max-width:360px"><ll-frame ratio="16/9"><ll-image src="../favicon.svg" alt="Logismiko Labs mark"></ll-image></ll-frame></div>',
    'll-spacer': '<p>Above</p><ll-spacer size="2rem"></ll-spacer><p>Below</p>',
    'll-section': '<ll-section shade="muted"><ll-heading level="3">Section</ll-heading><ll-text>Section body copy.</ll-text></ll-section>',
    'll-columns': '<ll-columns cols="2"><p>Left column.</p><p>Right column.</p></ll-columns>',
    'll-masonry': '<ll-masonry><ll-card><p>One</p></ll-card><ll-card><p>Two</p></ll-card></ll-masonry>',
    'll-reel': '<ll-reel><ll-card><p>Card one</p></ll-card><ll-card><p>Card two</p></ll-card></ll-reel>',
    'll-display': '<ll-display>Design systems, measured.</ll-display>',
    'll-lead': '<ll-lead>One import registers every element.</ll-lead>',
    'll-eyebrow': '<ll-eyebrow>Logismiko Labs</ll-eyebrow>',
    'll-caption': '<ll-caption>Figure 1: the capture pipeline.</ll-caption>',
    'll-code': '<ll-code>npm install web-design-system</ll-code>',
    'll-kbd': '<p>Press <ll-kbd>Ctrl</ll-kbd> + <ll-kbd>K</ll-kbd> to search.</p>',
    'll-mark': '<p>This sentence has <ll-mark>highlighted</ll-mark> text.</p>',
    'll-blockquote': '<ll-blockquote><p>Measured tools for shipping software.</p><cite slot="cite">Logismiko Labs</cite></ll-blockquote>',
    'll-form': '<ll-form><ll-input label="Name" required></ll-input><ll-button variant="primary" type="submit">Save</ll-button></ll-form>',
    'll-form-field': '<ll-form-field><span slot="label">Email</span><ll-input type="email" placeholder="you@example.com"></ll-input></ll-form-field>',
    'll-form-row': '<ll-form-row><ll-input label="First name"></ll-input><ll-input label="Last name"></ll-input></ll-form-row>',
    'll-textarea': '<ll-textarea label="Notes" rows="3" placeholder="What changed?"></ll-textarea>',
    'll-native-select': '<ll-native-select label="Tier"><ll-option value="simple">Simple</ll-option><ll-option value="medium" selected>Medium</ll-option></ll-native-select>',
    'll-option': '<ll-select label="Tier"><ll-option value="simple">Simple</ll-option><ll-option value="medium" selected>Medium</ll-option></ll-select>',
    'll-combobox': '<ll-combobox label="Framework" placeholder="Search"><ll-option value="react">React</ll-option><ll-option value="vue">Vue</ll-option></ll-combobox>',
    'll-checkbox': '<ll-checkbox checked>Gate on size growth</ll-checkbox>',
    'll-radio': '<ll-radio-group label="Tier"><ll-radio value="simple" checked>Simple</ll-radio><ll-radio value="pro">Pro</ll-radio></ll-radio-group>',
    'll-radio-group': '<ll-radio-group label="Tier"><ll-radio value="simple" checked>Simple</ll-radio><ll-radio value="pro">Pro</ll-radio></ll-radio-group>',
    'll-switch': '<ll-switch checked>Visual regression gate</ll-switch>',
    'll-slider': '<ll-slider label="Bundle budget (MB)" value="12" min="1" max="50"></ll-slider>',
    'll-rating': '<ll-rating label="Release confidence" value="4"></ll-rating>',
    'll-search-input': '<ll-search-input label="Search components" placeholder="calendar"></ll-search-input>',
    'll-file-upload': '<ll-file-upload label="Baseline screenshots"></ll-file-upload>',
    'll-date-input': '<ll-date-input label="Release date" value="2026-12-15"></ll-date-input>',
    'll-time-input': '<ll-time-input label="Deploy window" value="09:30"></ll-time-input>',
    'll-datetime-input': '<ll-datetime-input label="Go-live" value="2026-12-16T09:30"></ll-datetime-input>',
    'll-color-input': '<ll-color-input label="Accent" value="#0d9488"></ll-color-input>',
    'll-password-input': '<ll-password-input label="Password" required></ll-password-input>',
    'll-number-input': '<ll-number-input label="Seats" value="12" min="1"></ll-number-input>',
    'll-email-input': '<ll-email-input label="Email" placeholder="you@example.com"></ll-email-input>',
    'll-url-input': '<ll-url-input label="Docs URL" placeholder="https://example.com/docs"></ll-url-input>',
    'll-tel-input': '<ll-tel-input label="Phone" placeholder="+91 00000 00000"></ll-tel-input>',
    'll-callout': '<ll-callout variant="info">Budgets are declared up front and gated in CI.</ll-callout>',
    'll-toast': '<ll-toast variant="success" duration="0">Release gates passed.</ll-toast>',
    'll-progress-ring': '<ll-progress-ring value="72" max="100" label="Upload"></ll-progress-ring>',
    'll-chip': '<ll-chip>TypeScript</ll-chip>',
    'll-tag': '<ll-tag>stable</ll-tag>',
    'll-inline-message': '<ll-inline-message variant="success">Saved.</ll-inline-message>',
    'll-empty-state': '<ll-empty-state><span slot="title">No baselines yet</span><p>Capture a baseline to start visual regression.</p></ll-empty-state>',
    'll-loading-overlay': '<div style="border:1px solid #e2e8f0;border-radius:12px"><ll-loading-overlay active><p style="padding:18px">Content behind the overlay.</p></ll-loading-overlay></div>',
    'll-nav': '<ll-nav label="Primary"><a href="#" aria-current="page">Overview</a><a href="#">Budgets</a><a href="#">Results</a></ll-nav>',
    'll-breadcrumb': '<ll-breadcrumb><ll-breadcrumb-item href="#">Docs</ll-breadcrumb-item><ll-breadcrumb-item href="#" aria-current="page">Components</ll-breadcrumb-item></ll-breadcrumb>',
    'll-breadcrumb-item': '<ll-breadcrumb><ll-breadcrumb-item href="#">Docs</ll-breadcrumb-item><ll-breadcrumb-item href="#" aria-current="page">Components</ll-breadcrumb-item></ll-breadcrumb>',
    'll-pagination': '<ll-pagination total="12" page="2"></ll-pagination>',
    'll-tab': '<ll-tabs><ll-tab slot="tab" selected>Overview</ll-tab><ll-tab slot="tab">Budgets</ll-tab><ll-tab-panel slot="panel" selected>Scan summary.</ll-tab-panel><ll-tab-panel slot="panel">Size budgets.</ll-tab-panel></ll-tabs>',
    'll-tab-panel': '<ll-tabs><ll-tab slot="tab" selected>Overview</ll-tab><ll-tab slot="tab">Budgets</ll-tab><ll-tab-panel slot="panel" selected>Scan summary.</ll-tab-panel><ll-tab-panel slot="panel">Size budgets.</ll-tab-panel></ll-tabs>',
    'll-accordion': '<ll-accordion><ll-accordion-item><span slot="title">Delivery budgets</span><p>AAB and IPA tiers by app size.</p></ll-accordion-item><ll-accordion-item><span slot="title">Store policy</span><p>Play and App Store gates.</p></ll-accordion-item></ll-accordion>',
    'll-accordion-item': '<ll-accordion><ll-accordion-item><span slot="title">Delivery budgets</span><p>AAB and IPA tiers by app size.</p></ll-accordion-item></ll-accordion>',
    'll-menu': '<ll-menu label="Capture actions"><ll-menu-item>Capture</ll-menu-item><ll-menu-item>Compare</ll-menu-item><ll-menu-item>Report</ll-menu-item></ll-menu>',
    'll-menu-item': '<ll-menu label="Capture actions"><ll-menu-item>Capture</ll-menu-item><ll-menu-item>Compare</ll-menu-item></ll-menu>',
    'll-menu-label': '<ll-menu label="Capture actions"><ll-menu-label>Capture</ll-menu-label><ll-menu-item>Desktop</ll-menu-item><ll-menu-item>Mobile</ll-menu-item></ll-menu>',
    'll-dropdown': '<ll-dropdown label="Actions"><ll-menu-item>Capture</ll-menu-item><ll-menu-item>Compare</ll-menu-item></ll-dropdown>',
    'll-steps': '<ll-steps><ll-step state="complete">Capture</ll-step><ll-step state="current">Compare</ll-step><ll-step>Report</ll-step></ll-steps>',
    'll-step': '<ll-steps><ll-step state="complete">Capture</ll-step><ll-step state="current">Compare</ll-step><ll-step>Report</ll-step></ll-steps>',
    'll-table': '<ll-table caption="Release checks"><table><thead><tr><th>Check</th><th>Status</th></tr></thead><tbody><tr><td>Size budget</td><td>passed</td></tr><tr><td>Secrets scan</td><td>passed</td></tr></tbody></table></ll-table>',
    'll-list': '<ll-list><ll-list-item>Discovery: 26 pages</ll-list-item><ll-list-item>Capture: 7.69 s</ll-list-item></ll-list>',
    'll-list-item': '<ll-list><ll-list-item>Discovery: 26 pages</ll-list-item><ll-list-item>Capture: 7.69 s</ll-list-item></ll-list>',
    'll-avatar-group': '<ll-avatar-group><ll-avatar name="Ada Lovelace"></ll-avatar><ll-avatar name="Alan Turing"></ll-avatar></ll-avatar-group>',
    'll-stat': '<ll-stat><span slot="label">Pages captured</span><span slot="value">26</span>one run</ll-stat>',
    'll-key-value': '<ll-key-value><dt>Engine</dt><dd>Playwright</dd><dt>Runtime</dt><dd>Node 22</dd></ll-key-value>',
    'll-description-list': '<ll-description-list><dt>Runtime</dt><dd>Node 22</dd><dt>License</dt><dd>MIT</dd></ll-description-list>',
    'll-code-block': '<ll-code-block language="bash">npm install web-design-system</ll-code-block>',
    'll-image': '<div style="max-width:320px"><ll-image src="../favicon.svg" alt="Logismiko Labs mark" ratio="4/3"></ll-image></div>',
    'll-figure': '<div style="max-width:320px"><ll-figure><ll-image src="../favicon.svg" alt="Logismiko Labs mark"></ll-image><span slot="caption">The Logismiko Labs mark.</span></ll-figure></div>',
    'll-timeline': '<ll-timeline><ll-timeline-item time="09:30">Discovery finished</ll-timeline-item><ll-timeline-item time="09:41">Capture finished</ll-timeline-item></ll-timeline>',
    'll-timeline-item': '<ll-timeline><ll-timeline-item time="09:30">Discovery finished</ll-timeline-item><ll-timeline-item time="09:41">Capture finished</ll-timeline-item></ll-timeline>',
    'll-tree': '<ll-tree><ll-tree-item><span slot="label">src</span><ll-tree-item><span slot="label">index.ts</span></ll-tree-item></ll-tree-item></ll-tree>',
    'll-tree-item': '<ll-tree><ll-tree-item><span slot="label">src</span><ll-tree-item><span slot="label">index.ts</span></ll-tree-item></ll-tree-item></ll-tree>',
    'll-carousel': '<ll-carousel><ll-carousel-item><div style="padding:28px 60px;background:#f0fdfa"><h3>First slide</h3><p>Discovery found 26 pages.</p></div></ll-carousel-item><ll-carousel-item><div style="padding:28px 60px;background:#f8fafc"><h3>Second slide</h3><p>Capture finished in 7.69 seconds.</p></div></ll-carousel-item></ll-carousel>',
    'll-carousel-item': '<ll-carousel><ll-carousel-item><div style="padding:28px 60px;background:#f0fdfa"><h3>First slide</h3><p>Discovery found 26 pages.</p></div></ll-carousel-item><ll-carousel-item><div style="padding:28px 60px;background:#f8fafc"><h3>Second slide</h3><p>Capture finished in 7.69 seconds.</p></div></ll-carousel-item></ll-carousel>',
    'll-chart-bar': '<ll-chart-bar label="Weekly releases" data="[3,7,5,9]" labels="Mon,Tue,Wed,Thu"></ll-chart-bar>',
    'll-drawer': '<ll-button onclick="this.nextElementSibling.open()">Open drawer</ll-button><ll-drawer label="Filters"><span slot="title">Filters</span><p>Filter controls go here.</p></ll-drawer>',
    'll-popover': '<ll-popover><span slot="trigger">Details</span><span>Popover body text.</span></ll-popover>',
    'll-tooltip': '<ll-tooltip><span>Hover me</span><span slot="content">Saved to the baseline branch.</span></ll-tooltip>',
    'll-hover-card': '<ll-hover-card><span slot="trigger">screencap</span><span>Playwright capture CLI by Logismiko Labs.</span></ll-hover-card>',
    'll-command-menu': '<ll-button onclick="this.nextElementSibling.open()">Open command menu</ll-button><ll-command-menu label="Command menu" placeholder="Search components"><ll-menu-item>Calendar</ll-menu-item><ll-menu-item>Data Table</ll-menu-item></ll-command-menu>',
    'll-image-comparer': '<div style="max-width:420px"><ll-image-comparer label="Before and after"><img slot="before" src="../favicon.svg" alt="Before"><img slot="after" src="../favicon.svg" alt="After"></ll-image-comparer></div>',
    'll-split-panel': '<ll-split-panel position="40"><div slot="first">Left pane</div><div slot="second">Right pane</div></ll-split-panel>',
    'll-gallery': '<div style="max-width:360px"><ll-gallery><img slot="main" src="../favicon.svg" alt="Logismiko Labs mark"><img src="../favicon.svg" alt="Mark one"><img src="../favicon.svg" alt="Mark two"></ll-gallery></div>',
    'll-lightbox': '<ll-lightbox><img src="../favicon.svg" alt="Logismiko Labs mark"><img slot="full" src="../favicon.svg" alt="Logismiko Labs mark, enlarged"></ll-lightbox>',
    'll-video-embed': '<ll-video-embed src="https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ" title="Release walkthrough"></ll-video-embed>',
    'll-audio-player': '<ll-audio-player title="Release notes audio"></ll-audio-player>',
    'll-aspect-ratio': '<ll-aspect-ratio ratio="16/9"><div style="background:#0b1220;color:#5eead4;display:grid;place-items:center;height:100%;border-radius:12px">16:9</div></ll-aspect-ratio>',
    'll-media-object': '<ll-media-object><ll-avatar slot="media" name="Ada Lovelace"></ll-avatar><p>Comment body with a media object rhythm.</p></ll-media-object>',
    'll-header': '<ll-header><span slot="brand">Logismiko Labs</span><nav><a href="#">Projects</a> <a href="#">Writing</a></nav></ll-header>',
    'll-footer': '<ll-footer><p>Measured tools for shipping software.</p><span slot="bottom">Copyright Logismiko Labs</span></ll-footer>',
    'll-hero': '<ll-hero><span slot="eyebrow">Open source</span><span slot="title">Screenshots at CI speed</span><p>Discovery, capture, and budgets in one CLI.</p><span slot="actions"><ll-button variant="primary">Get started</ll-button></span></ll-hero>',
    'll-feature': '<ll-feature><span slot="icon"><ll-icon name="check"></ll-icon></span><span slot="title">Budgets in CI</span><p>Fail the build when size grows.</p></ll-feature>',
    'll-feature-grid': '<ll-feature-grid><ll-feature><span slot="title">Fast</span><p>26 pages in 7.69 seconds.</p></ll-feature><ll-feature><span slot="title">Measured</span><p>Numbers on every claim.</p></ll-feature></ll-feature-grid>',
    'll-pricing-card': '<ll-pricing-card price="$2,400" period="/project"><span slot="name">Studio</span><p>Mobile and web builds with CI gates.</p><ll-button slot="footer" variant="primary">Start</ll-button></ll-pricing-card>',
    'll-testimonial': '<ll-testimonial stars="5"><blockquote>Release checks stopped being manual.</blockquote><span slot="author">Release engineering lead</span></ll-testimonial>',
    'll-cta-band': '<ll-cta-band><span slot="title">Ship with gates green</span><span slot="actions"><ll-button variant="primary">Start a project</ll-button></span></ll-cta-band>',
    'll-logo-cloud': '<ll-logo-cloud><span>Playwright</span><span>TypeScript</span><span>Node</span></ll-logo-cloud>',
    'll-team-card': '<ll-team-card><ll-avatar slot="photo" name="Ada Lovelace"></ll-avatar><span slot="name">Ada Lovelace</span><span slot="role">Engineer</span></ll-team-card>',
    'll-blog-card': '<ll-blog-card><span slot="title">26 pages in 7.69 seconds</span><p>Benchmark method and results.</p></ll-blog-card>',
    'll-product-card': '<div style="max-width:340px"><ll-product-card><span slot="image"><ll-image src="../favicon.svg" alt="Product"></ll-image></span><span slot="name">screencap</span><p>Playwright capture CLI.</p></ll-product-card></div>',
    'll-newsletter-form': '<ll-newsletter-form></ll-newsletter-form>',
    'll-contact-strip': '<ll-contact-strip email="logismikolabs@gmail.com" phone="+91 00000 00000" location="India"></ll-contact-strip>',
    'll-page-header': '<ll-page-header><span slot="breadcrumb">Docs</span><span slot="title">Components</span><p>Every element, live.</p></ll-page-header>',
    'll-spotlight-card': '<ll-spotlight-card><span slot="title">Release v0.1.0</span><p>Shadcn-level coverage and docs.</p></ll-spotlight-card>',
    'll-visually-hidden': '<p>Visible text <ll-visually-hidden>plus hidden text for screen readers</ll-visually-hidden></p>',
    'll-aria-live': '<p>Announces politely to screen readers:</p><ll-aria-live>Export finished.</ll-aria-live>',
    'll-format-bytes': '<ll-format-bytes value="1536"></ll-format-bytes>',
    'll-format-date': '<ll-format-date value="2026-12-16"></ll-format-date>',
    'll-format-number': '<ll-format-number value="1234.5" style="currency" currency="USD" locale="en-US"></ll-format-number>',
    'll-relative-time': '<ll-relative-time value="2026-12-15T09:00:00"></ll-relative-time>',
    'll-include': '<ll-include url="../robots.txt"></ll-include>',
    'll-theme-toggle': '<ll-theme-toggle></ll-theme-toggle>',
    'll-copy-text': '<ll-copy-text text="npm install web-design-system">Copy install command</ll-copy-text>',
    'll-current-year': '<p>Copyright <ll-current-year></ll-current-year> Logismiko Labs</p>',
    'll-external-link': '<ll-external-link href="https://github.com/logismikolabs/web-design-system">GitHub</ll-external-link>',
    'll-print-only': '<span>Screen text</span><ll-print-only><span>Print-only text</span></ll-print-only>',
    'll-alert-dialog': '<ll-button>Delete project</ll-button><ll-alert-dialog label="Delete project"><span slot="title">Delete this project?</span><p>Baselines and results will be removed.</p><span slot="footer"><ll-button variant="danger">Delete</ll-button></span></ll-alert-dialog>',
    'll-collapsible': '<ll-collapsible><span slot="trigger">How are budgets set?</span><p>Per app, from store delivery tiers.</p></ll-collapsible>',
    'll-separator': '<p>Above</p><ll-separator>or</ll-separator><p>Below</p>',
    'll-scroll-area': '<ll-scroll-area><p>One</p><p>Two</p><p>Three</p><p>Four</p><p>Five</p><p>Six</p><p>Seven</p><p>Eight</p></ll-scroll-area>',
    'll-resizable': '<ll-resizable><div slot="first" style="background:#f0fdfa;padding:16px;height:100%">Left pane</div><div slot="second" style="background:#f8fafc;padding:16px;height:100%">Right pane</div></ll-resizable>',
    'll-input-group': '<ll-input-group><span slot="start">https://</span><ll-input placeholder="example.com"></ll-input><span slot="end">.com</span></ll-input-group>',
    'll-item': '<ll-item><span slot="media"><ll-avatar name="Ada Lovelace"></ll-avatar></span><span slot="title">Ada Lovelace</span>Release engineering</ll-item>',
    'll-label': '<ll-label for="demo-name">Release name</ll-label> <input id="demo-name" placeholder="v0.3.0" style="border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;font:inherit">',
    'll-attachment': '<ll-attachment name="baseline.png" size="248 KB" removable></ll-attachment>',
    'll-bubble': '<ll-bubble sender="them">Capture finished in 7.69 seconds.</ll-bubble><ll-bubble sender="me">Ship it.</ll-bubble>',
    'll-marker': '<ll-marker label="Today"></ll-marker>',
    'll-direction': '<ll-direction dir="rtl"><p>Right-to-left subtree.</p></ll-direction>',
    'll-message': '<ll-message sender="them"><ll-avatar slot="avatar" name="Ada Lovelace"></ll-avatar><span slot="author">Ada</span><span slot="time">09:41</span>Capture finished.</ll-message>',
    'll-message-scroller': '<ll-message-scroller autoscroll><ll-message sender="them">Discovery finished.</ll-message><ll-message sender="me">Capture started.</ll-message></ll-message-scroller>',
    'll-questionnaire': '<ll-questionnaire submit-label="Finish"><section data-step><ll-input label="Project name" required></ll-input></section><section data-step><ll-input label="Email" type="email"></ll-input></section></ll-questionnaire>',
    'll-app-sidebar': '<div class="sb-demo"><ll-app-sidebar label="App"><span slot="header">Acme</span><a href="#" aria-current="page">Overview</a><a href="#">Releases</a><a href="#">Settings</a><span slot="footer">logismikolabs@gmail.com</span></ll-app-sidebar></div>',
    'll-navigation-menu': '<ll-navigation-menu label="Primary"><ll-nav-menu-item label="Products" href="/"><a href="#">screencap</a><a href="#">screencheck</a></ll-nav-menu-item></ll-navigation-menu>',
    'll-nav-menu-item': '<ll-navigation-menu label="Primary"><ll-nav-menu-item label="Products" href="/"><a href="#">screencap</a><a href="#">screencheck</a></ll-nav-menu-item></ll-navigation-menu>',
    'll-menubar': '<ll-menubar><ll-menu label="File"><ll-menu-item>New capture</ll-menu-item><ll-menu-item>Export</ll-menu-item></ll-menu></ll-menubar>',
    'll-context-menu': '<ll-context-menu><span slot="trigger" style="border:1px dashed #94a3b8;border-radius:10px;padding:10px 16px">Right-click me</span><ll-menu><ll-menu-item>Copy link</ll-menu-item></ll-menu></ll-context-menu>',
  };
  if (custom[c.tag]) return custom[c.tag];
  if (c.category === 'Forms') return `<${c.tag} label="Label"></${c.tag}>`;
  return `<${c.tag}>Content</${c.tag}>`;
}

const CATEGORY_ORDER = [];
for (const c of COMPONENTS) {
  if (!CATEGORY_ORDER.includes(c.category)) CATEGORY_ORDER.push(c.category);
}

function navHtmlFor(currentTag) {
  let html = '';
  for (const cat of CATEGORY_ORDER) {
    html += `<h2>${esc(cat)}</h2>`;
    for (const c of COMPONENTS) {
      if (c.category !== cat) continue;
      const active = c.tag === currentTag ? ' class="active" aria-current="page"' : '';
      html += `<a href="./${esc(c.tag)}.html"${active} title="${esc(c.name)} (${esc(c.tag)})"><span>${esc(c.name)}</span><span class="tag">${esc(c.tag)}</span></a>`;
    }
  }
  return html;
}
function pageFor(c, index) {
  const meta = META[c.tag] ?? {};
  const guidance = CATEGORY_GUIDANCE[c.category] ?? CATEGORY_GUIDANCE.Layout;
  const example = meta.example ?? genericExample(c);
  const props = meta.props?.length ? meta.props : [['class / id / style', 'string', 'Global HTML attributes work on every component']];
  const events = meta.events?.length ? meta.events : [['none', 'No custom events. Native click/input events bubble as usual.']];
  const slots = meta.slots?.length ? meta.slots : ['(default) Content'];
  const a11y = meta.a11y ?? guidance.a11y;
  const when = meta.when ?? guidance.when;
  const whenNot = meta.whenNot ?? guidance.whenNot;
  const rows = (list) => list.map((r) => `<tr>${r.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('');
  const nav = navHtmlFor(c.tag);
  const prev = COMPONENTS[index - 1];
  const next = COMPONENTS[index + 1];
  const pnLink = (item, label, cls) => (item
    ? `<a class="${cls}" href="./${esc(item.tag)}.html"><span class="pn-label">${label}</span><span class="pn-name">${esc(item.name)}</span><span class="pn-tag">${esc(item.tag)}</span></a>`
    : `<span class="spacer ${cls}"></span>`);
  return `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(c.name)} (${esc(c.tag)}) | web-design-system | Logismiko Labs</title>
  <meta name="description" content="${esc(c.description)} Live demo, API, and accessibility notes for ${esc(c.tag)} from the Logismiko Labs web-design-system." />
  <link rel="canonical" href="https://logismikolabs.github.io/web-design-system/components/${esc(c.tag)}.html" />
  <link rel="icon" type="image/svg+xml" href="../favicon.svg" />
  <link rel="stylesheet" href="../styles.css" />
  <link rel="stylesheet" href="../component.css" />
  <link rel="stylesheet" href="../assets/components/tokens.css" />
  <script type="module" src="../assets/components/index.js"></script>
</head>
<body>
  <header class="site-header">
    <div class="container nav-row">
      <a class="brand" href="../">
        <img src="../favicon.svg" alt="" width="26" height="26" />
        <span>web-design-system</span>
        <span class="brand-pill">v0.1.0</span>
      </a>
      <input type="checkbox" id="nav-toggle" class="nav-toggle" aria-label="Toggle navigation menu"><label for="nav-toggle" class="nav-toggle-btn">Menu</label>
      <nav class="nav-links" aria-label="Site">
        <a href="../#features">Features</a>
        <a href="../#showcase">Showcase</a>
        <a href="../#catalogue">Catalogue</a>
        <a href="../#usage">Usage</a>
        <a href="https://logismikolabs.github.io/">Logismiko Labs</a>
        <a href="https://github.com/logismikolabs/web-design-system">GitHub</a>
      </nav>
    </div>
  </header>
  <div class="docs-shell">
    <aside class="docs-side">
      <nav aria-label="Components">${nav}</nav>
    </aside>
    <main class="docs-main" id="main">
      <details class="docs-nav-det">
        <summary>Browse ${COMPONENTS.length} components</summary>
        <nav aria-label="Components">${nav}</nav>
      </details>
      <div class="docs-inner">
        <p class="crumbs"><a href="../#catalogue">Components</a><span aria-hidden="true">/</span><a href="../#catalogue">${esc(c.category)}</a><span aria-hidden="true">/</span><code>${esc(c.tag)}</code></p>
        <div class="doc-title"><h1>${esc(c.name)}</h1><span class="tag-pill">${esc(c.tag)}</span></div>
        <p class="doc-lead">${esc(c.description)}</p>

        <h2 class="doc-h">Example</h2>
        <div class="demo-box">
          <div class="demo-tabs" role="tablist" aria-label="Example view">
            <button type="button" class="demo-tab" role="tab" aria-selected="true" data-tab="preview">Preview</button>
            <button type="button" class="demo-tab" role="tab" aria-selected="false" data-tab="code">Code</button>
            <span class="spacer"></span>
            <span class="cat-label">${esc(c.category)}</span>
          </div>
          <div class="demo-stage" data-panel="preview">${example}</div>
          <div class="code-panel" data-panel="code" hidden>
            <div class="code-bar"><button type="button" class="copy-btn-doc" data-copy="code-example">Copy</button></div>
            <pre><code id="code-example">${esc(example)}</code></pre>
          </div>
        </div>

        <h2 class="doc-h">Installation</h2>
        <p>Import the package once (every component registers), or import a family module from <code>dist/components/</code> in a bundler. Link <code>tokens.css</code> for brand tokens; components carry fallbacks without it.</p>
        <div class="install-panel code-panel">
          <div class="code-bar"><button type="button" class="copy-btn-doc" data-copy="code-install">Copy</button></div>
          <pre><code id="code-install">import 'web-design-system';</code></pre>
        </div>

        <h2 class="doc-h">API</h2>
        <h3 class="doc-h3">Attributes</h3>
        <div class="table-wrap"><table class="api-table"><thead><tr><th>Attribute</th><th>Values</th><th>Description</th></tr></thead><tbody>${rows(props)}</tbody></table></div>
        <h3 class="doc-h3">Events</h3>
        <div class="table-wrap"><table class="api-table"><thead><tr><th>Event</th><th>Detail</th></tr></thead><tbody>${rows(events)}</tbody></table></div>
        <h3 class="doc-h3">Slots</h3>
        <ul class="slot-chips">${slots.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>

        <h2 class="doc-h">Accessibility</h2>
        <div class="callout"><h3>Accessibility</h3><p>${esc(a11y)}</p></div>

        <h2 class="doc-h">Guidance</h2>
        <div class="guide-grid">
          <div class="guide-card do"><h3>When to use</h3><p>${esc(when)}</p></div>
          <div class="guide-card dont"><h3>When not to use</h3><p>${esc(whenNot)}</p></div>
        </div>

        <p class="doc-links"><a href="https://github.com/logismikolabs/web-design-system/blob/main/src/catalogue.ts">Source in the catalogue</a> · <a href="../llms.txt">llms.txt</a></p>

        <nav class="prev-next" aria-label="More components">
          ${pnLink(prev, 'Previous', 'prev')}
          ${pnLink(next, 'Next', 'next')}
        </nav>
      </div>
    </main>
  </div>
  <footer class="site-footer">
    <div class="container footer-row">
      <div><strong>web-design-system</strong> by <a href="https://logismikolabs.github.io/">Logismiko Labs</a>, <span class="nowrap">MIT License</span></div>
      <div class="f-links"><a href="../llms.txt">llms.txt</a><a href="https://github.com/logismikolabs/web-design-system">GitHub</a><a href="https://github.com/logismikolabs/web-design-system/releases">Releases</a><a href="mailto:logismikolabs@gmail.com">logismikolabs@gmail.com</a></div>
    </div>
  </footer>
  <noscript><style>[data-panel="code"]{display:block !important}</style></noscript>
  <script>
    var side = document.querySelector('.docs-side');
    var activeLink = side ? side.querySelector('a.active') : null;
    if (side && activeLink) {
      var links = side.querySelectorAll('a');
      if (links.length > 1) {
        var sideTop = side.getBoundingClientRect().top;
        var activeTop = activeLink.getBoundingClientRect().top - sideTop + side.scrollTop;
        side.scrollTop = Math.max(0, activeTop - 120);
        var tops = [];
        for (var i = 0; i < links.length; i++) tops.push(links[i].getBoundingClientRect().top - sideTop);
        var above = null;
        for (var j = 0; j < tops.length; j++) { if (tops[j] <= 0) above = tops[j]; else break; }
        if (above !== null) side.scrollTop = Math.max(0, side.scrollTop + above);
      }
    }
    document.querySelectorAll('.demo-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var show = btn.getAttribute('data-tab');
        document.querySelectorAll('.demo-tab').forEach(function (b) {
          b.setAttribute('aria-selected', String(b === btn));
        });
        document.querySelectorAll('[data-panel]').forEach(function (panel) {
          panel.hidden = panel.getAttribute('data-panel') !== show;
        });
      });
    });
    var tabBtns = document.querySelectorAll('.demo-tab');
    document.querySelector('.demo-tabs')?.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var idx = Array.prototype.indexOf.call(tabBtns, document.activeElement);
      if (idx < 0) return;
      var next = tabBtns[(idx + (e.key === 'ArrowRight' ? 1 : tabBtns.length - 1)) % tabBtns.length];
      next.focus();
      next.click();
      e.preventDefault();
    });
    document.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var el = document.getElementById(btn.getAttribute('data-copy'));
        if (el && navigator.clipboard) navigator.clipboard.writeText(el.textContent);
        var old = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(function () { btn.textContent = old; }, 1400);
      });
    });
  </script>
</body>
</html>
`;
}
await mkdir(outDir, { recursive: true });
for (const [index, c] of COMPONENTS.entries()) {
  await writeFile(path.join(outDir, `${c.tag}.html`), pageFor(c, index));
}
console.log(`generated ${COMPONENTS.length} component pages in ${outDir}`);
