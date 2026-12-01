/** Toasts, dialogs, bottom sheets and downloads. Dialogs trap focus, close on Esc and restore focus. */
import { html, $ } from '../core/html.js';
import { icon } from './icons.js';
import { popIn, popOut } from './motion.js';

export function toast(message, kind = 'ok') {
  const box = $('#toasts');
  const t = document.createElement('div');
  t.className = `toast toast--${kind}`;
  t.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  t.innerHTML = String(html`${icon(kind === 'error' ? 'alert' : kind === 'info' ? 'info' : 'check')}<span>${message}</span>`);
  box.appendChild(t);
  popIn(t, { y: 10, scale: 1 });
  setTimeout(() => popOut(t, () => t.remove()), 3600);
}

let lastFocus = null;

/**
 * openDialog(content, { label, wide, full, side, sheet })
 *  side:  slides in from the right (demo guide)
 *  sheet: becomes a bottom sheet on phones (filters, price details)
 *  full:  near full-screen (photo gallery)
 */
export function openDialog(content, { label = 'Dialog', wide = false, full = false, side = false, sheet = true, onClose } = {}) {
  closeDialog(true);
  lastFocus = document.activeElement;
  const back = document.createElement('div');
  back.className = `dlg-back ${side ? 'is-side' : ''} ${sheet ? 'is-sheet' : ''}`;
  back.id = 'dialog';
  back.innerHTML = String(html`<div class="dlg ${wide ? 'dlg--wide' : ''} ${full ? 'dlg--full' : ''}" role="dialog" aria-modal="true" aria-label="${label}">
    <button class="icon-btn dlg__x" data-close aria-label="Close">${icon('x')}</button>${content}</div>`);
  back._onClose = onClose;
  back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-close]')) closeDialog(); });
  back.addEventListener('keydown', trapFocus);
  document.body.appendChild(back);
  document.body.classList.add('no-scroll');
  popIn(back, { y: 0, scale: 1 });
  popIn(back.firstElementChild, { x: side ? 24 : 0, y: side ? 0 : 12, scale: side ? 1 : 0.98 });
  const first = back.querySelector('[autofocus]') || back.querySelector('.dlg h2') || back.querySelector('button');
  if (first) { if (!first.matches('button, input, select, textarea, a')) first.setAttribute('tabindex', '-1'); first.focus({ preventScroll: true }); }
  return back;
}

export function closeDialog(immediate = false) {
  const d = $('#dialog');
  if (!d) return;
  const finish = () => {
    d.remove();
    document.body.classList.remove('no-scroll');
    if (d._onClose) d._onClose();
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  };
  if (immediate) finish(); else popOut(d.firstElementChild, finish, { x: d.classList.contains('is-side') ? 14 : 0 });
}

function trapFocus(e) {
  if (e.key === 'Escape') { e.stopPropagation(); closeDialog(); return; }
  if (e.key !== 'Tab') return;
  const items = [...e.currentTarget.querySelectorAll('a[href], button:not([disabled]), input:not([type=hidden]), select, textarea, [tabindex="0"]')].filter((el) => el.offsetParent !== null);
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
  else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
}

export function confirmDialog({ title, body, yes = 'Confirm', no = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    let answered = false;
    const d = openDialog(html`<h2>${title}</h2><p class="muted">${body}</p>
      <div class="row" style="justify-content:flex-end;margin-top:24px"><button class="btn btn--secondary" data-no>${no}</button><button class="btn ${danger ? 'btn--danger' : ''}" data-yes>${yes}</button></div>`,
      { label: title, onClose: () => { if (!answered) resolve(false); } });
    d.querySelector('[data-yes]').addEventListener('click', () => { answered = true; closeDialog(); resolve(true); });
    d.querySelector('[data-no]').addEventListener('click', () => { answered = true; closeDialog(); resolve(false); });
  });
}

export function download(filename, text, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
