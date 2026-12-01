/**
 * Tiny, safe HTML templating.
 *
 *   html`<p>${user.name}</p>`
 *
 * Every interpolated value is HTML-escaped by default, so guest-typed text
 * (names, chat messages, reviews) can never inject markup or scripts (XSS).
 * Values that are already trusted HTML (other html`` results, icons) are wrapped
 * in `Raw` and inserted as-is. Arrays are joined, and null/false/undefined render
 * nothing, so conditionals read naturally:  ${isOpen && html`<b>Open</b>`}
 */

export class Raw {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}
export const raw = (s) => new Raw(String(s));

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);

function toHtml(v) {
  if (v == null || v === false || v === true) return '';
  if (Array.isArray(v)) return v.map(toHtml).join('');
  if (v instanceof Raw) return v.s;
  return esc(v);
}

export function html(strings, ...values) {
  let out = '';
  strings.forEach((str, i) => {
    out += str;
    if (i >= values.length) return;
    const v = values[i];
    // inside an attribute value (aria-pressed="${on}") a boolean must print as "true"/"false"
    out += typeof v === 'boolean' && /=["']$/.test(str) ? String(v) : toHtml(v);
  });
  return new Raw(out);
}

/** querySelector helpers */
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
