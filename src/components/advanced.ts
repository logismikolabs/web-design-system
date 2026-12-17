import { BaseElement, COLOR, FONT, attachInternals, defineElement, escapeHtml, setFormValue } from '../internal/base.js';
import { iconSvg } from '../internal/icons.js';

function isoDate(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}
function parseISO(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}
function monthLabel(d: Date): string {
  return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

// ---------------------------------------------------------------- Calendar
class Calendar extends BaseElement {
  static formAssociated = true;
  #internals: ElementInternals | null;
  #cursor: Date;
  #selected: string | null = null;
  constructor() {
    super();
    this.#internals = attachInternals(this);
    this.#cursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  }
  connectedCallback(): void {
    this.#selected = this.getAttribute('value');
    const base = parseISO(this.#selected ?? '') ?? new Date();
    this.#cursor = new Date(base.getFullYear(), base.getMonth(), 1);
    this.renderGrid();
  }
  protected renderGrid(): void {
    const y = this.#cursor.getFullYear();
    const mo = this.#cursor.getMonth();
    const first = new Date(y, mo, 1);
    const startDay = (first.getDay() + 6) % 7; // Monday start
    const daysInMonth = new Date(y, mo + 1, 0).getDate();
    const min = this.getAttribute('min') ?? '';
    const max = this.getAttribute('max') ?? '';
    const cells: string[] = [];
    for (let i = 0; i < startDay; i++) cells.push('<span class="day empty"></span>');
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(y, mo, day);
      const iso = isoDate(date);
      const disabled = (min && iso < min) || (max && iso > max);
      const isSelected = iso === this.#selected;
      const isToday = iso === isoDate(new Date());
      cells.push(`<button type="button" class="day${isSelected ? ' selected' : ''}${isToday ? ' today' : ''}" data-date="${iso}" ${disabled ? 'disabled' : ''} aria-label="${escapeHtml(date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }))}" ${isSelected ? 'aria-current="date"' : ''}>${day}</button>`);
    }
    this.render(`
      <div class="cal">
        <div class="head">
          <button type="button" class="navbtn" data-dir="-1" aria-label="Previous month">${iconSvg('chevron-left', 18)}</button>
          <span class="title" aria-live="polite">${escapeHtml(monthLabel(this.#cursor))}</span>
          <button type="button" class="navbtn" data-dir="1" aria-label="Next month">${iconSvg('chevron-right', 18)}</button>
        </div>
        <div class="week" aria-hidden="true">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => `<span>${d}</span>`).join('')}</div>
        <div class="days" role="group" aria-label="Calendar days">${cells.join('')}</div>
      </div>`, `
      :host{display:block;min-width:0;width:min(348px,100%);font-family:${FONT.sans}}
      .cal{width:100%;background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:14px;padding:14px;color:${COLOR.ink}}
      .head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
      .title{font-weight:700;font-size:var(--text-14,14px)}
      .navbtn{display:inline-flex;align-items:center;justify-content:center;width:var(--touch-target,44px);height:var(--touch-target,44px);border:none;border-radius:8px;background:none;color:${COLOR.slate};cursor:pointer}
      .navbtn:hover{background:${COLOR.mist};color:${COLOR.ink}}
      .navbtn:focus-visible,.day:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
      .week,.days{display:grid;grid-template-columns:repeat(7,1fr);gap:2px}
      .week span{text-align:center;font-size:var(--text-12,12px);font-weight:700;color:${COLOR.slate};padding:4px 0}
      .day{min-height:var(--touch-target,44px);border:none;background:none;border-radius:8px;font:inherit;font-size:var(--text-13,13px);color:${COLOR.ink};cursor:pointer;display:flex;align-items:center;justify-content:center}
      .day:hover:not([disabled]){background:${COLOR.mist}}
      .day[disabled]{opacity:.35;cursor:not-allowed}
      .day.today{box-shadow:inset 0 0 0 2px ${COLOR.tealBright}}
      .day.selected{background:${COLOR.tealDark};color:#fff;font-weight:700}
      .day.empty{pointer-events:none}
    `);
    this.shadow.querySelectorAll('.navbtn').forEach((b) => b.addEventListener('click', () => {
      const dir = Number((b as HTMLElement).dataset.dir ?? 0);
      this.#cursor = new Date(this.#cursor.getFullYear(), this.#cursor.getMonth() + dir, 1);
      this.renderGrid();
    }));
    this.shadow.querySelectorAll('.day[data-date]').forEach((b) => b.addEventListener('click', () => {
      this.select((b as HTMLElement).dataset.date ?? '');
    }));
    const days = this.shadow.querySelector('.days');
    days?.addEventListener('keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(ke.key)) return;
      const delta = ke.key === 'ArrowLeft' ? -1 : ke.key === 'ArrowRight' ? 1 : ke.key === 'ArrowUp' ? -7 : 7;
      const current = parseISO((e.target as HTMLElement).dataset.date ?? '') ?? this.#cursor;
      const next = new Date(current.getFullYear(), current.getMonth(), current.getDate() + delta);
      if (next.getMonth() !== this.#cursor.getMonth()) {
        this.#cursor = new Date(next.getFullYear(), next.getMonth(), 1);
        this.renderGrid();
      }
      const btn = this.shadow.querySelector<HTMLButtonElement>(`.day[data-date="${isoDate(next)}"]:not([disabled])`);
      btn?.focus();
      ke.preventDefault();
    });
  }
  select(iso: string): void {
    this.#selected = iso;
    this.setAttribute('value', iso);
    setFormValue(this.#internals, iso || null);
    this.dispatchEvent(new CustomEvent('ll-change', { bubbles: true, composed: true, detail: { value: iso } }));
    this.renderGrid();
  }
  get value(): string | null { return this.#selected; }
}

// ---------------------------------------------------------------- Date picker
class DatePicker extends BaseElement {
  static formAssociated = true;
  #internals: ElementInternals | null;
  constructor() {
    super();
    this.#internals = attachInternals(this);
  }
  connectedCallback(): void {
    const labelText = this.getAttribute('label') ?? 'Date';
    const initial = this.getAttribute('value') ?? '';
    const display = initial ? parseISO(initial)?.toLocaleDateString() ?? initial : '';
    this.render(`
      <span class="field">
        <span class="label-text" id="lbl">${escapeHtml(labelText)}</span>
        <span class="wrap">
          <button type="button" class="trigger" aria-haspopup="dialog" aria-expanded="false" aria-labelledby="lbl">
            <span class="icon">${iconSvg('calendar', 17)}</span>
            <span class="val">${escapeHtml(display || (this.getAttribute('placeholder') ?? 'Pick a date'))}</span>
          </button>
          <span class="panel" hidden><ll-calendar value="${escapeHtml(initial)}"></ll-calendar></span>
        </span>
      </span>`, `
      :host{display:inline-block;font-family:${FONT.sans};color:${COLOR.ink}}
      .field{display:grid;gap:6px}
      .label-text{font-weight:600;font-size:var(--text-14,14px)}
      .wrap{position:relative;display:inline-block}
      .trigger{display:inline-flex;align-items:center;gap:10px;min-height:var(--touch-target,44px);padding:10px 14px;border:1px solid ${COLOR.line};border-radius:10px;background:${COLOR.surface};color:${COLOR.ink};font:inherit;line-height:1.2;cursor:pointer;min-width:200px}
      .trigger:hover{background:${COLOR.mist}}
      .trigger:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
      .val{color:inherit}
      .panel{position:absolute;top:calc(100% + 6px);left:0;z-index:var(--z-overlay,200)}
    `);
    const trigger = this.query<HTMLButtonElement>('.trigger');
    const panel = this.query('.panel') as HTMLElement | null;
    const calendar = this.shadow.querySelector('ll-calendar') as unknown as { select?: (v: string) => void } | null;
    let open = false;
    const setOpen = (v: boolean) => {
      open = v;
      panel?.toggleAttribute('hidden', !v);
      trigger?.setAttribute('aria-expanded', String(v));
    };
    trigger?.addEventListener('click', (e) => { e.stopPropagation(); setOpen(!open); });
    this.listenDocument('click', () => setOpen(false));
    this.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Escape') setOpen(false); });
    this.shadow.querySelector('ll-calendar')?.addEventListener('ll-change', (e) => {
      const value = (e as CustomEvent).detail?.value as string;
      this.setAttribute('value', value);
      setFormValue(this.#internals, value || null);
      const valEl = this.query('.val');
      if (valEl) valEl.textContent = parseISO(value)?.toLocaleDateString() ?? value;
      setOpen(false);
      this.dispatchEvent(new CustomEvent('ll-change', { bubbles: true, composed: true, detail: { value } }));
    });
    void calendar;
  }
}

// ---------------------------------------------------------------- Alert dialog
class AlertDialog extends BaseElement {
  connectedCallback(): void {
    const label = this.getAttribute('label') ?? 'Confirm';
    this.render(`
      <dialog role="alertdialog" aria-label="${escapeHtml(label)}">
        <div class="head"><span class="title" id="ad-title"><slot name="title"></slot></span></div>
        <div class="body"><slot></slot></div>
        <div class="foot"><slot name="footer"></slot></div>
      </dialog>`, `
      :host{display:inline-block}
      dialog{border:none;border-radius:16px;padding:0;width:min(480px,calc(100vw - 40px));box-shadow:var(--shadow-hero,0 24px 60px rgb(0 0 0 / .45));font-family:${FONT.sans};color:${COLOR.ink}}
      dialog::backdrop{background:rgba(11,18,32,.55)}
      .head{padding:18px 22px 0;font-weight:700;font-size:var(--text-17,17px)}
      .body{padding:10px 22px 4px;color:${COLOR.slate};line-height:1.6}
      .foot{display:flex;gap:10px;justify-content:flex-end;padding:16px 22px 20px;flex-wrap:wrap}
      .foot:empty{display:none}
    `);
    const dialog = this.query('dialog') as HTMLDialogElement | null;
    const titleSlot = this.query<HTMLSlotElement>('slot[name="title"]');
    const syncName = (): void => {
      const hasTitle = (titleSlot?.assignedNodes({ flatten: true }) ?? []).some((n) => n.textContent?.trim());
      if (hasTitle) {
        dialog?.setAttribute('aria-labelledby', 'ad-title');
        dialog?.removeAttribute('aria-label');
      } else {
        dialog?.removeAttribute('aria-labelledby');
        dialog?.setAttribute('aria-label', label);
      }
    };
    titleSlot?.addEventListener('slotchange', syncName);
    syncName();
    dialog?.addEventListener('cancel', (e) => { if (!this.hasAttribute('dismissible')) e.preventDefault(); });
    dialog?.addEventListener('click', (e) => { if (e.target === dialog && this.hasAttribute('dismissible')) this.close(); });
  }
  show(): void {
    const dialog = this.query('dialog') as HTMLDialogElement | null;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') { if (!dialog.open) dialog.showModal(); }
    else dialog.setAttribute('open', '');
  }
  close(): void {
    const dialog = this.query('dialog') as HTMLDialogElement | null;
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else {
      dialog.removeAttribute('open');
      this.dispatchEvent(new CustomEvent('ll-close', { bubbles: true, composed: true }));
    }
  }
}

// ---------------------------------------------------------------- Collapsible
class Collapsible extends BaseElement {
  connectedCallback(): void {
    const open = this.hasAttribute('open');
    this.render(`
      <div>
        <button type="button" class="trigger" aria-expanded="${open}"><slot name="trigger">Toggle</slot><span class="chev">${iconSvg('chevron-down', 16)}</span></button>
        <div class="content" ${open ? '' : 'hidden'}><slot></slot></div>
      </div>`, `
      :host{display:block;font-family:${FONT.sans}}
      .trigger{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:var(--touch-target,44px);padding:10px 4px;background:none;border:none;font:inherit;font-weight:700;line-height:1.2;color:${COLOR.ink};cursor:pointer;text-align:left}
      .trigger:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px;border-radius:8px}
      .chev{display:inline-flex;transition:transform .2s ease;color:${COLOR.slate}}
      .trigger[aria-expanded="true"] .chev{transform:rotate(180deg)}
      .content{padding:4px 4px 10px;color:${COLOR.slate};line-height:1.6}
    `);
    this.query('.trigger')?.addEventListener('click', () => this.toggle());
  }
  toggle(): void {
    const next = !this.hasAttribute('open');
    this.toggleAttribute('open', next);
    this.query('.trigger')?.setAttribute('aria-expanded', String(next));
    this.query('.content')?.toggleAttribute('hidden', !next);
    this.dispatchEvent(new CustomEvent('ll-toggle', { bubbles: true, composed: true, detail: { open: next } }));
  }
}

// ---------------------------------------------------------------- Toggle group
class ToggleGroup extends BaseElement {
  connectedCallback(): void {
    this.render('<div class="group" role="group" aria-label="' + escapeHtml(this.getAttribute('label') ?? '') + '"><slot></slot></div>', `
      :host{display:inline-block}
      .group{display:inline-flex;gap:2px;background:${COLOR.mist};border:1px solid ${COLOR.line};border-radius:999px;padding:3px;font-family:${FONT.sans}}
    `);
    const multiple = this.hasAttribute('multiple');
    this.addEventListener('ll-toggle', (e) => {
      const source = (e as CustomEvent).detail?.source as HTMLElement | undefined;
      const pressed = (e as CustomEvent).detail?.pressed as boolean;
      if (!multiple && pressed) {
        for (const el of this.querySelectorAll('ll-toggle-button')) {
          if (el !== source) {
            el.removeAttribute('pressed');
            el.shadowRoot?.querySelector('button')?.setAttribute('aria-pressed', 'false');
          }
        }
      }
      const values = [...this.querySelectorAll('ll-toggle-button')]
        .filter((el) => el.hasAttribute('pressed'))
        .map((el) => el.getAttribute('value') ?? el.textContent?.trim() ?? '');
      this.dispatchEvent(new CustomEvent('ll-change', { bubbles: true, composed: true, detail: { values } }));
    });
  }
}

// ---------------------------------------------------------------- Separator
class Separator extends BaseElement {
  connectedCallback(): void {
    const vertical = this.getAttribute('orientation') === 'vertical';
    const decorative = this.hasAttribute('decorative');
    this.render(`
      <span class="sep sep--${vertical ? 'v' : 'h'}" role="${decorative ? 'none' : 'separator'}" aria-orientation="${vertical ? 'vertical' : 'horizontal'}">
        <span class="label"><slot></slot></span>
      </span>`, `
      :host{display:${vertical ? 'inline-block' : 'flex'};align-self:${vertical ? 'stretch' : 'auto'}}
      .sep{display:flex;align-items:center;gap:12px;color:${COLOR.slateLight};font-family:${FONT.sans};font-size:var(--text-12,12px);font-weight:600}
      .sep::before,.sep::after{content:"";background:${COLOR.line}}
      .sep--h::before,.sep--h::after{flex:1;height:1px}
      .sep--v{flex-direction:column;height:100%;min-height:24px}
      .sep--v::before,.sep--v::after{width:1px;flex:1}
      .label:empty{display:none}
      .label:empty + * { display:none; }
    `);
  }
}

// ---------------------------------------------------------------- Scroll area
class ScrollArea extends BaseElement {
  connectedCallback(): void {
    this.render('<div class="area"><slot></slot></div>', `
      :host{display:block}
      .area{overflow:auto;max-height:var(--scroll-max-height,320px);scrollbar-width:thin;scrollbar-color:${COLOR.slateLight} transparent;padding-right:4px}
      .area::-webkit-scrollbar{width:8px;height:8px}
      .area::-webkit-scrollbar-thumb{background:${COLOR.slateLight};border-radius:999px}
      .area::-webkit-scrollbar-track{background:transparent}
    `);
  }
}

// ---------------------------------------------------------------- Resizable
class Resizable extends BaseElement {
  connectedCallback(): void {
    const initial = Number.parseInt(this.getAttribute('position') ?? '50', 10) || 50;
    this.render(`
      <div class="wrap">
        <div class="first"><slot name="first"></slot></div>
        <button type="button" class="handle" aria-label="Resize panels" aria-valuemin="10" aria-valuemax="90" aria-valuenow="${initial}" aria-orientation="vertical"><span class="grip" aria-hidden="true"></span></button>
        <div class="second"><slot name="second"></slot></div>
      </div>`, `
      :host{display:block}
      .wrap{display:flex;min-height:120px}
      .first{width:${initial}%;min-width:10%;overflow:hidden}
      .second{flex:1;min-width:10%;overflow:hidden}
      .handle{position:relative;flex-shrink:0;width:14px;margin:0 -7px;z-index:2;background:transparent;border:none;cursor:ew-resize;padding:0}
      .grip{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:4px;height:56px;border-radius:999px;background:${COLOR.slateLight}}
      .handle:hover .grip,.handle:focus-visible .grip{background:${COLOR.tealDark}}
      .handle:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:-2px}
    `);
    const handle = this.query<HTMLButtonElement>('.handle');
    const wrap = this.query('.wrap') as HTMLElement | null;
    const first = this.query<HTMLElement>('.first');
    let dragging = false;
    const move = (clientX: number) => {
      if (!wrap || !first || !handle) return;
      const rect = wrap.getBoundingClientRect();
      const pct = Math.round(((clientX - rect.left) / rect.width) * 1000) / 10;
      const clamped = Math.max(10, Math.min(90, pct));
      first.style.width = `${clamped}%`;
      handle.setAttribute('aria-valuenow', String(Math.round(clamped)));
    };
    handle?.addEventListener('pointerdown', (e) => { dragging = true; (e as PointerEvent).preventDefault(); });
    const onMove = (e: PointerEvent) => { if (dragging) move(e.clientX); };
    const onUp = () => { dragging = false; };
    this.listenDocument('pointermove', onMove as EventListener);
    this.listenDocument('pointerup', onUp);
    handle?.addEventListener('keydown', (e) => {
      const ke = e as KeyboardEvent;
      const current = Number.parseInt(handle.getAttribute('aria-valuenow') ?? '50', 10);
      if (ke.key === 'ArrowLeft') move(wrap!.getBoundingClientRect().left + ((current - 2) / 100) * wrap!.clientWidth);
      if (ke.key === 'ArrowRight') move(wrap!.getBoundingClientRect().left + ((current + 2) / 100) * wrap!.clientWidth);
    });
  }
}

// ---------------------------------------------------------------- Data table
interface DataTableColumn { key: string; label: string; sortable?: boolean }
class DataTable extends BaseElement {
  #columns: DataTableColumn[] = [];
  #rows: Record<string, unknown>[] = [];
  #sortKey: string | null = null;
  #sortDir: 1 | -1 = 1;
  #filter = '';
  #page = 1;
  connectedCallback(): void {
    try { this.#columns = JSON.parse(this.getAttribute('columns') ?? '[]') as DataTableColumn[]; } catch { this.#columns = []; }
    try { this.#rows = JSON.parse(this.getAttribute('rows') ?? '[]') as Record<string, unknown>[]; } catch { this.#rows = []; }
    this.renderGrid();
  }
  protected pageSize(): number { return Math.max(1, Number.parseInt(this.getAttribute('page-size') ?? '10', 10) || 10); }
  protected filteredRows(): Record<string, unknown>[] {
    let rows = this.#rows;
    if (this.#filter) {
      const q = this.#filter.toLowerCase();
      rows = rows.filter((r) => Object.values(r).some((v) => String(v).toLowerCase().includes(q)));
    }
    if (this.#sortKey) {
      const key = this.#sortKey;
      const dir = this.#sortDir;
      rows = [...rows].sort((a, b) => {
        const av = a[key]; const bv = b[key];
        const cmp = typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av ?? '').localeCompare(String(bv ?? ''));
        return cmp * dir;
      });
    }
    return rows;
  }
  protected renderGrid(): void {
    const showFilter = this.hasAttribute('filter');
    const all = this.filteredRows();
    const pages = Math.max(1, Math.ceil(all.length / this.pageSize()));
    if (this.#page > pages) this.#page = pages;
    const start = (this.#page - 1) * this.pageSize();
    const pageRows = all.slice(start, start + this.pageSize());
    this.render(`
      <div class="dt">
        ${showFilter ? `<div class="toolbar"><input type="search" class="filter" placeholder="${escapeHtml(this.getAttribute('filter-placeholder') ?? 'Filter rows…')}" value="${escapeHtml(this.#filter)}" aria-label="Filter rows"></div>` : ''}
        <div class="wrap"><table>
          ${this.getAttribute('caption') ? `<caption>${escapeHtml(this.getAttribute('caption') ?? '')}</caption>` : ''}
          <thead><tr>${this.#columns.map((c) => `<th scope="col" ${c.sortable ? `aria-sort="${this.#sortKey === c.key ? (this.#sortDir === 1 ? 'ascending' : 'descending') : 'none'}"` : ''}>${c.sortable ? `<button type="button" class="sort" data-key="${escapeHtml(c.key)}">${escapeHtml(c.label)}<span class="arrow${this.#sortKey === c.key ? '' : ' idle'}" aria-hidden="true">${this.#sortKey === c.key ? (this.#sortDir === 1 ? '↑' : '↓') : '↕'}</span></button>` : escapeHtml(c.label)}</th>`).join('')}</tr></thead>
          <tbody>${pageRows.map((r) => `<tr>${this.#columns.map((c) => `<td>${escapeHtml(String(r[c.key] ?? ''))}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${Math.max(1, this.#columns.length)}" class="empty">No rows match.</td></tr>`}</tbody>
        </table></div>
        <div class="pager">
          <span class="info" aria-live="polite">${all.length} row${all.length === 1 ? '' : 's'} · page ${this.#page} of ${pages}</span>
          <span class="btns">
            <button type="button" class="pg" data-act="prev" ${this.#page <= 1 ? 'disabled' : ''} aria-label="Previous page">${iconSvg('chevron-left', 16)}</button>
            <button type="button" class="pg" data-act="next" ${this.#page >= pages ? 'disabled' : ''} aria-label="Next page">${iconSvg('chevron-right', 16)}</button>
          </span>
        </div>
      </div>`, `
      :host{display:block;font-family:${FONT.sans};color:${COLOR.ink}}
      .toolbar{margin-bottom:10px}
      .filter{width:min(320px,100%);min-height:var(--touch-target,44px);padding:9px 12px;border:1px solid ${COLOR.line};border-radius:10px;font:inherit;line-height:1.2;background:${COLOR.surface};color:${COLOR.ink}}
      .filter:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
      .wrap{overflow-x:auto;border:1px solid ${COLOR.line};border-radius:12px;background:${COLOR.surface}}
      table{width:100%;border-collapse:collapse;font-size:var(--text-14,14px)}
      th,td{text-align:left;padding:12px 16px;border-bottom:1px solid ${COLOR.line};white-space:nowrap}
      caption{caption-side:top;text-align:left;padding:12px 16px 0;color:${COLOR.slate};font-size:var(--text-13,13px);font-weight:600}
      th{background:${COLOR.mist};font-size:var(--text-12,12px);text-transform:uppercase;letter-spacing:.04em;color:${COLOR.slate}}
      tbody tr:hover td{background:${COLOR.mist}}
      tr:last-child td{border-bottom:none}
      .sort{display:inline-flex;align-items:center;gap:6px;min-height:var(--touch-target,44px);background:none;border:none;font:inherit;line-height:1.2;font-weight:700;color:inherit;cursor:pointer;padding:6px 8px;border-radius:6px;text-transform:inherit;letter-spacing:inherit}
      .sort:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
      .arrow{color:${COLOR.tealDark};font-weight:700}
      .arrow.idle{opacity:.4}
      .empty{text-align:center;color:${COLOR.slate};padding:28px 16px}
      .pager{display:flex;align-items:center;justify-content:space-between;margin-top:10px}
      .info{color:${COLOR.slate};font-size:var(--text-13,13px)}
      .btns{display:inline-flex;gap:6px}
      .pg{min-width:var(--touch-target,44px);min-height:var(--touch-target,44px);border-radius:10px;border:1px solid ${COLOR.line};background:${COLOR.surface};color:${COLOR.ink};display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
      .pg:hover:not([disabled]){background:${COLOR.mist}}
      .pg[disabled]{opacity:.35;background:${COLOR.mist};cursor:not-allowed}
      .pg:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
    `);
    this.shadow.querySelectorAll('.sort').forEach((b) => b.addEventListener('click', () => {
      const key = (b as HTMLElement).dataset.key ?? '';
      if (this.#sortKey === key) this.#sortDir = this.#sortDir === 1 ? -1 : 1;
      else { this.#sortKey = key; this.#sortDir = 1; }
      this.renderGrid();
    }));
    this.shadow.querySelectorAll('.pg').forEach((b) => b.addEventListener('click', () => {
      const act = (b as HTMLElement).dataset.act;
      this.#page = Math.max(1, Math.min(pages, this.#page + (act === 'next' ? 1 : -1)));
      this.renderGrid();
    }));
    const filterInput = this.shadow.querySelector<HTMLInputElement>('.filter');
    filterInput?.addEventListener('input', () => {
      const caret = filterInput.selectionStart ?? filterInput.value.length;
      this.#filter = filterInput.value;
      this.#page = 1;
      this.renderGrid();
      const next = this.shadow.querySelector<HTMLInputElement>('.filter');
      next?.focus();
      next?.setSelectionRange(caret, caret);
    });
  }
}

// ---------------------------------------------------------------- Input OTP
class InputOtp extends BaseElement {
  static formAssociated = true;
  #internals: ElementInternals | null;
  constructor() {
    super();
    this.#internals = attachInternals(this);
  }
  connectedCallback(): void {
    const length = Math.max(1, Number.parseInt(this.getAttribute('length') ?? '6', 10) || 6);
    const boxes = Array.from({ length }, (_, i) => `<input class="box" inputmode="numeric" autocomplete="${i === 0 ? 'one-time-code' : 'off'}" aria-label="Digit ${i + 1} of ${length}" maxlength="1">`).join('');
    this.render(`<div class="otp" role="group" aria-label="${escapeHtml(this.getAttribute('label') ?? 'One-time code')}">${boxes}</div>`, `
      :host{display:inline-block}
      .otp{display:inline-flex;gap:8px}
      .box{width:var(--touch-target,44px);height:var(--touch-target,44px);text-align:center;font-size:1.15rem;font-weight:700;border:1px solid ${COLOR.line};border-radius:10px;background:${COLOR.surface};color:${COLOR.ink};font-family:${FONT.sans}}
      .box:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px;border-color:${COLOR.tealDark}}
      @media (max-width:480px){ .box{width:40px;height:40px} }
    `);
    const inputs = [...this.shadow.querySelectorAll<HTMLInputElement>('.box')];
    const emit = () => {
      const value = inputs.map((i) => i.value).join('');
      const complete = value.length === length && inputs.every((i) => i.value !== '');
      setFormValue(this.#internals, complete ? value : null);
      this.dispatchEvent(new CustomEvent(complete ? 'll-complete' : 'll-change', { bubbles: true, composed: true, detail: { value } }));
      this.setAttribute('value', value);
    };
    inputs.forEach((input, idx) => {
      input.addEventListener('input', () => {
        input.value = input.value.replace(/\D/g, '').slice(-1);
        if (input.value && idx < inputs.length - 1) inputs[idx + 1].focus();
        emit();
      });
      input.addEventListener('keydown', (e) => {
        const ke = e as KeyboardEvent;
        if (ke.key === 'Backspace' && !input.value && idx > 0) inputs[idx - 1].focus();
        if (ke.key === 'ArrowLeft' && idx > 0) inputs[idx - 1].focus();
        if (ke.key === 'ArrowRight' && idx < inputs.length - 1) inputs[idx + 1].focus();
      });
      input.addEventListener('paste', (e) => {
        const text = ((e as ClipboardEvent).clipboardData?.getData('text') ?? '').replace(/\D/g, '');
        if (!text) return;
        e.preventDefault();
        inputs.forEach((box, i) => { box.value = text[i] ?? ''; });
        const next = inputs[Math.min(length - 1, text.length)];
        next?.focus();
        emit();
      });
    });
    const initial = this.getAttribute('value') ?? '';
    if (initial) initial.split('').slice(0, length).forEach((ch, i) => { inputs[i].value = ch; });
  }
}

// ---------------------------------------------------------------- Input group
class InputGroup extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="group">
        <span class="addon start"><slot name="start"></slot></span>
        <span class="control"><slot></slot></span>
        <span class="addon end"><slot name="end"></slot></span>
      </div>`, `
      :host{display:block}
      .group{display:flex;align-items:stretch;border:1px solid ${COLOR.line};border-radius:10px;background:${COLOR.surface};overflow:hidden;font-family:${FONT.sans}}
      .group:focus-within{outline:2px solid ${COLOR.tealDark};outline-offset:1px;border-color:${COLOR.tealDark}}
      .addon{display:inline-flex;align-items:center;gap:6px;padding:0 12px;background:${COLOR.mist};color:${COLOR.slate};font-size:var(--text-14,14px);font-weight:600;flex-shrink:0}
      .addon:empty{display:none}
      .control{flex:1;min-width:0;display:flex}
      .control ::slotted(*) { flex:1; }
      .group ::slotted([slot="start"]) { border-right: 1px solid ${COLOR.line}; }
    `);
  }
}

// ---------------------------------------------------------------- Item / Label / Attachment / Bubble / Marker / Direction / Message
class Item extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <div class="item">
        <span class="media"><slot name="media"></slot></span>
        <span class="body"><span class="title"><slot name="title"></slot></span><span class="desc"><slot></slot></span></span>
        <span class="actions"><slot name="actions"></slot></span>
      </div>`, `
      :host{display:block}
      .item{display:flex;align-items:center;gap:14px;padding:14px 16px;border:1px solid ${COLOR.line};border-radius:14px;background:${COLOR.surface};font-family:${FONT.sans}}
      .media{display:inline-flex;flex-shrink:0;color:${COLOR.tealDark}}
      .media:empty{display:none}
      ::slotted(img){width:44px;height:44px;object-fit:cover;border-radius:10px}
      .body{flex:1;min-width:0;display:grid;gap:2px}
      .title{font-weight:700}
      .title:empty{display:none}
      .desc{color:${COLOR.slate};font-size:var(--text-14,14px);line-height:1.5}
      .desc:empty{display:none}
      .actions{display:inline-flex;gap:8px;flex-shrink:0}
      .actions:empty{display:none}
    `);
  }
}

class Label extends BaseElement {
  connectedCallback(): void {
    const forAttr = this.getAttribute('for') ?? '';
    this.render(`<label ${forAttr ? `for="${escapeHtml(forAttr)}"` : ''}><slot></slot></label>`, `
      :host{display:inline-block}
      label{font-family:${FONT.sans};font-weight:600;font-size:var(--text-14,14px);color:${COLOR.ink};cursor:pointer}
    `);
  }
}

class Attachment extends BaseElement {
  connectedCallback(): void {
    const name = this.getAttribute('name') ?? 'file';
    const size = this.getAttribute('size') ?? '';
    const ext = name.split('.').pop()?.toLowerCase() ?? '';
    const icon = ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(ext) ? 'image'
      : ['pdf', 'doc', 'docx', 'txt', 'md'].includes(ext) ? 'file'
      : ['zip', 'tar', 'gz'].includes(ext) ? 'box' : 'paperclip';
    this.render(`
      <span class="att">
        <span class="icon">${iconSvg(icon === 'paperclip' ? 'file' : icon, 20)}</span>
        <span class="meta"><span class="name">${escapeHtml(name)}</span>${size ? `<span class="size">${escapeHtml(size)}</span>` : ''}</span>
        ${this.hasAttribute('removable') ? `<button type="button" class="remove" aria-label="Remove attachment">${iconSvg('x', 14)}</button>` : ''}
      </span>`, `
      :host{display:inline-flex}
      .att{display:inline-flex;align-items:center;gap:10px;border:1px solid ${COLOR.line};border-radius:12px;padding:10px 14px;background:${COLOR.surface};font-family:${FONT.sans}}
      .icon{display:inline-flex;width:36px;height:36px;align-items:center;justify-content:center;border-radius:9px;background:var(--color-pill-teal-bg,#ccfbf1);color:${COLOR.tealDark};flex-shrink:0}
      .meta{display:grid}
      .name{font-weight:700;font-size:var(--text-14,14px)}
      .size{color:${COLOR.slateLight};font-size:var(--text-12,12px)}
      .remove{display:inline-flex;border:none;background:none;color:${COLOR.slate};cursor:pointer;padding:6px;border-radius:50%}
      .remove:hover{color:${COLOR.danger};background:${COLOR.mist}}
      .remove:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
    `);
    this.query('.remove')?.addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('ll-remove', { bubbles: true, composed: true, detail: { name } }));
      this.remove();
    });
  }
}

class Bubble extends BaseElement {
  connectedCallback(): void {
    const sender = this.getAttribute('sender') ?? 'them';
    this.render(`<div class="bubble bubble--${escapeHtml(sender)}"><slot></slot></div>`, `
      :host{display:block}
      .bubble{max-width:75%;width:fit-content;padding:10px 16px;border-radius:18px;font-family:${FONT.sans};line-height:1.5;font-size:var(--text-14,14px)}
      .bubble--them{background:${COLOR.mist};color:${COLOR.ink};border-bottom-left-radius:4px}
      .bubble--me{background:${COLOR.tealDark};color:#fff;border-bottom-right-radius:4px;margin-left:auto}
      :host([sender="me"]) { text-align: right; }
    `);
  }
}

class Marker extends BaseElement {
  connectedCallback(): void {
    const label = this.getAttribute('label') ?? '';
    this.render(`<span class="marker"><span class="line"></span><span class="text"><slot>${escapeHtml(label)}</slot></span><span class="line"></span></span>`, `
      :host{display:flex}
      .marker{display:flex;align-items:center;gap:12px;width:100%;font-family:${FONT.sans};font-size:var(--text-11,11px);font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${COLOR.slateLight}}
      .line{flex:1;height:1px;background:${COLOR.line}}
    `);
  }
}

class Direction extends BaseElement {
  connectedCallback(): void {
    const dir = this.getAttribute('dir') ?? 'ltr';
    this.render(`<div dir="${escapeHtml(dir)}"><slot></slot></div>`, `:host{display:block}`);
  }
}

class Message extends BaseElement {
  connectedCallback(): void {
    const sender = this.getAttribute('sender') ?? 'them';
    this.render(`
      <div class="msg msg--${escapeHtml(sender)}">
        <span class="avatar"><slot name="avatar"></slot></span>
        <span class="col">
          <span class="meta"><slot name="author"></slot><slot name="time"></slot></span>
          <span class="bubble"><slot></slot></span>
        </span>
      </div>`, `
      :host{display:block}
      .msg{display:flex;gap:10px;align-items:flex-end;font-family:${FONT.sans}}
      .msg--me{flex-direction:row-reverse}
      .avatar{display:inline-flex;flex-shrink:0}
      .avatar:empty{display:none}
      .col{display:grid;gap:4px;max-width:75%}
      .msg--me .col{justify-items:end}
      .meta{display:flex;gap:8px;align-items:baseline;font-size:var(--text-12,12px);color:${COLOR.slateLight};font-weight:600}
      .meta:empty{display:none}
      .bubble{background:${COLOR.mist};color:${COLOR.ink};padding:10px 16px;border-radius:18px;line-height:1.55;font-size:var(--text-14,14px)}
      .msg--me .bubble{background:${COLOR.tealDark};color:#fff}
    `);
  }
}

class MessageScroller extends BaseElement {
  #observer: MutationObserver | undefined;
  connectedCallback(): void {
    this.render('<div class="scroller"><slot></slot></div>', `
      :host{display:block}
      .scroller{overflow-y:auto;max-height:var(--scroll-max-height,420px);display:flex;flex-direction:column;gap:14px;padding:4px;scroll-behavior:smooth}
      ::slotted(*) { flex-shrink: 0; }
    `);
    const scroller = this.query('.scroller');
    const scrollBottom = () => { if (scroller) scroller.scrollTop = scroller.scrollHeight; };
    scrollBottom();
    this.#observer = new MutationObserver(() => {
      if (this.hasAttribute('autoscroll')) scrollBottom();
    });
    if (scroller) this.#observer.observe(scroller, { childList: true, subtree: true });
  }
  disconnectedCallback(): void { this.#observer?.disconnect(); }
  scrollToBottom(): void {
    const scroller = this.query('.scroller');
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  }
}

class Questionnaire extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <form class="q">
        <div class="progress" aria-hidden="true"><span class="fill"></span></div>
        <div class="steps"><slot></slot></div>
        <div class="nav">
          <button type="button" class="back">Back</button>
          <button type="submit" class="next">Next</button>
        </div>
      </form>`, `
      :host{display:block;font-family:${FONT.sans}}
      .q{display:grid;gap:18px}
      .progress{height:8px;border-radius:999px;background:${COLOR.line};overflow:hidden}
      .fill{height:100%;background:${COLOR.teal};border-radius:999px;transition:width .25s ease}
      .nav{display:flex;justify-content:space-between;gap:12px}
      .back,.next{min-height:var(--touch-target,44px);padding:10px 20px;border-radius:999px;font:inherit;font-weight:700;cursor:pointer}
      .back{background:${COLOR.surface};color:${COLOR.ink};border:1px solid ${COLOR.line}}
      .next{background:${COLOR.tealBright};color:${COLOR.deep};border:1px solid ${COLOR.tealBright}}
      .back:focus-visible,.next:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
      .back[hidden]{visibility:hidden}
      ::slotted([data-step]){display:none}
      ::slotted([data-step].active){display:block}
    `);
    const panels = [...this.querySelectorAll('[data-step]')] as HTMLElement[];
    let index = 0;
    const fill = this.query('.fill') as HTMLElement | null;
    const back = this.query<HTMLButtonElement>('.back');
    const next = this.query<HTMLButtonElement>('.next');
    const apply = () => {
      panels.forEach((p, i) => p.classList.toggle('active', i === index));
      if (fill) fill.style.width = `${panels.length ? ((index + 1) / panels.length) * 100 : 0}%`;
      if (back) back.hidden = index === 0;
      if (next) next.textContent = index === panels.length - 1 ? (this.getAttribute('submit-label') ?? 'Submit') : 'Next';
      this.setAttribute('step', String(index + 1));
      this.setAttribute('steps', String(panels.length));
    };
    back?.addEventListener('click', () => { index = Math.max(0, index - 1); apply(); });
    this.query('form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (index < panels.length - 1) {
        const invalid = [...panels[index].querySelectorAll<HTMLElement>('*')].find((el) => {
          const control = el as unknown as { checkValidity?: () => boolean };
          return typeof control.checkValidity === 'function' && !control.checkValidity();
        });
        if (invalid) return;
        index += 1;
        apply();
      } else {
        this.dispatchEvent(new CustomEvent('ll-complete', { bubbles: true, composed: true, detail: { step: index + 1, steps: panels.length } }));
      }
    });
    apply();
  }
}

// ---------------------------------------------------------------- App sidebar
class AppSidebar extends BaseElement {
  connectedCallback(): void {
    const collapsed = this.hasAttribute('collapsed');
    this.render(`
      <aside class="sb${collapsed ? ' collapsed' : ''}" aria-label="${escapeHtml(this.getAttribute('label') ?? 'Application sidebar')}">
        <div class="head"><slot name="header"></slot></div>
        <nav class="body"><slot></slot></nav>
        <div class="foot"><slot name="footer"></slot></div>
      </aside>`, `
      :host{display:block;width:var(--sidebar-width,280px);flex-shrink:0}
      .sb{display:flex;flex-direction:column;gap:6px;height:100%;background:${COLOR.deep};color:${COLOR.slatePale};padding:16px 12px;font-family:${FONT.sans};border-right:1px solid ${COLOR.borderDark}}
      .head{padding:2px 8px 12px}
      .head:empty{display:none}
      .body{display:grid;gap:2px;flex:1;align-content:start}
      .foot{padding-top:12px;border-top:1px solid ${COLOR.borderDark}}
      .foot:empty{display:none}
      ::slotted(a){display:flex;align-items:center;gap:10px;min-height:var(--touch-target,44px);padding:8px 10px;border-radius:8px;color:${COLOR.slatePale};text-decoration:none;font-weight:600;font-size:var(--text-14,14px);white-space:nowrap;overflow:hidden}
      ::slotted(a:hover){background:${COLOR.surfaceDark};color:#fff}
      ::slotted(a[aria-current="page"]){background:${COLOR.tealDark};color:#fff}
      ::slotted(a:focus-visible){outline:2px solid ${COLOR.tealBright};outline-offset:-2px}
      .sb.collapsed{width:76px}
      .sb.collapsed ::slotted(a){justify-content:center;padding-inline:0}
      @media (max-width: 760px){
        :host{display:none}
        :host([open]){display:block;position:fixed;inset:0 auto 0 0;z-index:var(--z-overlay,200);width:min(300px,85vw)}
      }
    `);
  }
  toggle(): void {
    const next = !this.hasAttribute('collapsed');
    this.toggleAttribute('collapsed', next);
    this.query('.sb')?.classList.toggle('collapsed', next);
  }
}

// ---------------------------------------------------------------- Navigation menu
class NavigationMenu extends BaseElement {
  connectedCallback(): void {
    this.render('<nav class="nm" aria-label="' + escapeHtml(this.getAttribute('label') ?? 'Primary') + '"><slot></slot></nav>', `
      :host{display:inline-block;font-family:${FONT.sans}}
      .nm{display:flex;gap:4px;align-items:stretch}
    `);
  }
}

class NavMenuItem extends BaseElement {
  connectedCallback(): void {
    const label = this.getAttribute('label') ?? '';
    const href = this.getAttribute('href') ?? '#';
    this.render(`
      <span class="wrap">
        <a class="trigger" href="${escapeHtml(href)}" aria-haspopup="true" aria-expanded="false"><slot name="trigger">${escapeHtml(label)}</slot><span class="chev">${iconSvg('chevron-down', 14)}</span></a>
        <span class="panel"><slot></slot></span>
      </span>`, `
      :host{display:inline-block;position:relative}
      .wrap{position:relative;display:inline-block}
      .trigger{display:inline-flex;align-items:center;gap:6px;min-height:var(--touch-target,44px);padding:8px 14px;border-radius:10px;color:${COLOR.ink};font-weight:600;font-size:var(--text-14,14px);text-decoration:none}
      .trigger:hover{background:${COLOR.mist}}
      .trigger:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:1px}
      .chev{display:inline-flex;transition:transform .15s ease;color:${COLOR.slate}}
      .panel{display:none;position:absolute;top:calc(100% + 6px);left:0;z-index:var(--z-overlay,200);min-width:260px;background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:14px;box-shadow:var(--shadow-card,0 10px 30px rgb(15 23 42 / .08));padding:10px}
      .wrap:hover .panel,.wrap:focus-within .panel,.panel:hover{display:block}
      .wrap:hover .chev,.wrap:focus-within .chev{transform:rotate(180deg)}
    `);
    const trigger = this.query<HTMLAnchorElement>('.trigger');
    trigger?.addEventListener('click', (e) => {
      const panel = this.query('.panel');
      if (panel && window.matchMedia('(hover: none)').matches) {
        e.preventDefault();
        const isOpen = panel instanceof HTMLElement && getComputedStyle(panel).display !== 'none';
        panel.toggleAttribute('hidden', isOpen);
        trigger.setAttribute('aria-expanded', String(!isOpen));
      }
    });
  }
}

// ---------------------------------------------------------------- Menubar
class Menubar extends BaseElement {
  connectedCallback(): void {
    this.render('<div class="bar" role="menubar"><slot></slot></div>', `
      :host{display:inline-block}
      .bar{display:inline-flex;gap:2px;background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:12px;padding:4px;font-family:${FONT.sans}}
    `);
    let openMenu: Element | null = null;
    const closeAll = () => {
      for (const m of this.querySelectorAll('ll-menu')) {
        (m as unknown as { close?: () => void }).close?.();
      }
      openMenu = null;
    };
    this.addEventListener('ll-menu-open', (e) => {
      const source = (e as CustomEvent).detail?.source as Element | undefined;
      if (openMenu && openMenu !== source) closeAll();
      openMenu = source ?? null;
    });
    this.addEventListener('focusin', () => { /* menus manage themselves */ });
  }
}

// ---------------------------------------------------------------- Context menu
class ContextMenu extends BaseElement {
  connectedCallback(): void {
    this.render(`
      <span class="target" tabindex="0"><slot name="trigger"></slot></span>
      <span class="panel" role="menu" hidden><slot></slot></span>`, `
      :host{display:inline-block;position:relative}
      .target{display:inline-flex;border-radius:10px}
      .target:focus-visible{outline:2px solid ${COLOR.tealDark};outline-offset:2px}
      .panel{position:absolute;top:calc(100% + 6px);left:0;z-index:var(--z-overlay,200);display:block;min-width:220px;background:${COLOR.surface};border:1px solid ${COLOR.line};border-radius:12px;box-shadow:var(--shadow-card,0 10px 30px rgb(15 23 42 / .08));padding:6px;font-family:${FONT.sans}}
      .panel[hidden]{display:none}
    `);
    const target = this.query('.target');
    const panel = this.query('.panel');
    const openAt = (x?: number, y?: number) => {
      panel?.removeAttribute('hidden');
      if (x !== undefined && y !== undefined && panel instanceof HTMLElement) {
        const hostRect = this.getBoundingClientRect();
        panel.style.left = `${x - hostRect.left}px`;
        panel.style.top = `${y - hostRect.top}px`;
      }
    };
    const close = () => panel?.setAttribute('hidden', '');
    target?.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      openAt((e as MouseEvent).clientX, (e as MouseEvent).clientY);
    });
    target?.addEventListener('keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === 'ContextMenu' || (ke.shiftKey && ke.key === 'F10')) {
        const r = target.getBoundingClientRect();
        openAt(r.left + 8, r.bottom);
        ke.preventDefault();
      }
    });
    this.listenDocument('click', close as EventListener);
    this.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Escape') close(); });
    panel?.addEventListener('click', () => close());
  }
}

// ---------------------------------------------------------------- Chart
class Chart extends BaseElement {
  connectedCallback(): void {
    const type = this.getAttribute('type') ?? 'bar';
    let data: { label: string; value: number }[] = [];
    try {
      const raw = JSON.parse(this.getAttribute('data') ?? '[]') as unknown;
      if (Array.isArray(raw)) {
        data = raw.map((entry) => {
          const record = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
          const numeric = Number(record.value ?? 0);
          return {
            label: String(record.label ?? ''),
            value: Number.isFinite(numeric) ? numeric : 0,
          };
        });
      }
    } catch {
      data = [];
    }
    const W = 640; const H = 260; const PAD = 36;
    const max = Math.max(1, ...data.map((d) => d.value));
    const niceMax = Math.max(4, Math.ceil(max / 4) * 4);
    const x = (i: number) => PAD + (i * (W - PAD * 2)) / Math.max(1, data.length);
    const y = (v: number) => H - PAD - (v / niceMax) * (H - PAD * 2);
    const sy = (i: number) => `${x(i) + (W - PAD * 2) / Math.max(1, data.length) / 2},${y(data[i].value)}`;
    let marks = '';
    if (type === 'line' || type === 'area') {
      const points = data.map((_, i) => sy(i)).join(' ');
      const circles = data.map((d, i) => {
        const cx = x(i) + (W - PAD * 2) / Math.max(1, data.length) / 2;
        return '<circle cx="' + cx + '" cy="' + y(d.value) + '" r="4" fill="' + COLOR.surface + '" stroke="' + COLOR.teal + '" stroke-width="2"><title>' + escapeHtml(d.label) + ': ' + d.value + '</title></circle><text x="' + cx + '" y="' + (y(d.value) - 10) + '" text-anchor="middle" font-size="15" font-weight="700" fill="' + COLOR.ink + '">' + d.value + '</text>';
      }).join('');
      const lastCx = x(data.length - 1) + (W - PAD * 2) / Math.max(1, data.length) / 2;
      const areaPoly = type === 'area'
        ? '<polygon points="' + PAD + ',' + (H - PAD) + ' ' + points + ' ' + lastCx + ',' + (H - PAD) + '" fill="' + COLOR.tealBright + '" opacity="0.25"></polygon>'
        : '';
      marks = areaPoly
        + '<polyline points="' + points + '" fill="none" stroke="' + COLOR.teal + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"></polyline>'
        + circles;
    } else {
      const bw = Math.min(56, ((W - PAD * 2) / Math.max(1, data.length)) * 0.6);
      marks = data.map((d, i) => {
        const cx = x(i) + (W - PAD * 2) / Math.max(1, data.length) / 2;
        return `<rect x="${cx - bw / 2}" y="${y(d.value)}" width="${bw}" height="${H - PAD - y(d.value)}" rx="6" fill="${COLOR.teal}"><title>${escapeHtml(d.label)}: ${d.value}</title></rect><text x="${cx}" y="${y(d.value) - 8}" text-anchor="middle" font-size="15" font-weight="700" fill="${COLOR.ink}">${d.value}</text>`;
      }).join('');
    }
    const labels = data.map((d, i) => `<text x="${x(i) + (W - PAD * 2) / Math.max(1, data.length) / 2}" y="${H - 12}" text-anchor="middle" font-size="15" fill="${COLOR.slate}">${escapeHtml(d.label)}</text>`).join('');
    const grid = [0.25, 0.5, 0.75, 1].map((f) => `<line x1="${PAD}" x2="${W - PAD}" y1="${H - PAD - f * (H - PAD * 2)}" y2="${H - PAD - f * (H - PAD * 2)}" stroke="${COLOR.line}" stroke-width="1"></line><text x="${PAD - 6}" y="${H - PAD - f * (H - PAD * 2) + 4}" text-anchor="end" font-size="14" fill="${COLOR.slate}">${Math.round(niceMax * f)}</text>`).join('') + `<text x="${PAD - 6}" y="${H - PAD + 4}" text-anchor="end" font-size="14" fill="${COLOR.slate}">0</text>`;
    const legend = data.length
      ? `<div class="legend" aria-hidden="true">${data.map((d) => `<span>${escapeHtml(d.label)} <b>${d.value}</b></span>`).join('')}</div>`
      : '';
    this.render(`
      <figure>
        <div class="plot" tabindex="0" role="group" aria-label="${escapeHtml(this.getAttribute('label') ?? 'Chart')} plot, scrollable on narrow screens">
          <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(this.getAttribute('label') ?? 'Chart')}" style="width:100%;height:auto;display:block">
            ${grid}${marks}${labels}
          </svg>
        </div>
        ${legend}
        <figcaption><slot name="caption"></slot></figcaption>
      </figure>`, `
      :host{display:block;font-family:${FONT.sans}}
      figure{margin:0}
      .plot{overflow-x:auto}
      .plot svg{min-width:480px}
      .legend{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 18px;margin-top:12px;font-size:var(--text-13,13px);color:${COLOR.slate}}
      .legend b{color:${COLOR.ink}}
      figcaption{margin-top:8px;color:${COLOR.slate};font-size:var(--text-13,13px);text-align:center}
      figcaption:empty{display:none}
    `);
  }
}

export function registerAdvanced(): void {
  defineElement('ll-calendar', Calendar);
  defineElement('ll-date-picker', DatePicker);
  defineElement('ll-data-table', DataTable);
  defineElement('ll-alert-dialog', AlertDialog);
  defineElement('ll-collapsible', Collapsible);
  defineElement('ll-toggle-group', ToggleGroup);
  defineElement('ll-separator', Separator);
  defineElement('ll-scroll-area', ScrollArea);
  defineElement('ll-resizable', Resizable);
  defineElement('ll-input-otp', InputOtp);
  defineElement('ll-input-group', InputGroup);
  defineElement('ll-item', Item);
  defineElement('ll-label', Label);
  defineElement('ll-attachment', Attachment);
  defineElement('ll-bubble', Bubble);
  defineElement('ll-marker', Marker);
  defineElement('ll-direction', Direction);
  defineElement('ll-message', Message);
  defineElement('ll-message-scroller', MessageScroller);
  defineElement('ll-questionnaire', Questionnaire);
  defineElement('ll-app-sidebar', AppSidebar);
  defineElement('ll-navigation-menu', NavigationMenu);
  defineElement('ll-nav-menu-item', NavMenuItem);
  defineElement('ll-menubar', Menubar);
  defineElement('ll-context-menu', ContextMenu);
  defineElement('ll-chart', Chart);
}
