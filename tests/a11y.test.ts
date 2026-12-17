// Accessibility smoke test: axe-core over a representative showcase
// fragment. Shadow-DOM internals are covered by the role/aria
// assertions in components.test.ts; this catches document-level
// violations (landmarks, contrast-independent structural rules,
// labels, heading order) in composed usage.
import { describe, expect, it } from 'vitest';
import AxeCore from 'axe-core';
import '../src/index.js';

describe('accessibility', () => {
  it('showcase fragment has no critical or serious axe violations', async () => {
    const host = document.createElement('main');
    host.innerHTML = `
      <h1>Showcase</h1>
      <ll-button variant="primary">Save changes</ll-button>
      <ll-input label="Email" type="email" required placeholder="you@example.com"></ll-input>
      <ll-checkbox checked>Gate on size growth</ll-checkbox>
      <ll-badge tone="teal">Stable</ll-badge>
      <ll-card><span slot="header">Release v0.1.0</span><p>All gates green.</p></ll-card>
      <ll-alert variant="success">All checks passed.</ll-alert>`;
    document.body.appendChild(host);
    const results = await AxeCore.run(host, {
      resultTypes: ['violations'],
      rules: { 'color-contrast': { enabled: false } }, // jsdom has no layout for contrast
    });
    const blocking = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    expect(blocking.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    host.remove();
  });

  it('interactive components expose roles and labels', () => {
    const cases: [string, Record<string, string>, string][] = [
      ['ll-tabs', {}, '[role="tablist"]'],
      ['ll-dialog', { label: 'Confirm' }, 'dialog'],
      ['ll-slider', { label: 'Budget', value: '10' }, 'input'],
      ['ll-menu', {}, '[role="menu"]'],
      ['ll-radio-group', { label: 'Plan' }, '[role="radiogroup"]'],
      ['ll-tree', {}, '[role="tree"]'],
      ['ll-toast', { variant: 'danger' }, '[role="alert"]'],
      ['ll-toast', { variant: 'success' }, '[role="status"]'],
    ];
    for (const [tag, attrs, selector] of cases) {
      const el = document.createElement(tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      if (tag === 'll-tabs') {
        el.innerHTML = '<ll-tab slot="tab" selected>One</ll-tab><ll-tab-panel slot="panel" selected>Panel</ll-tab-panel>';
      }
      document.body.appendChild(el);
      if (tag === 'll-radio-group') {
        expect(el.getAttribute('role'), tag).toBe('radiogroup');
      } else {
        expect(el.shadowRoot!.querySelector(selector), tag).not.toBeNull();
      }
      el.remove();
    }
  });
});
