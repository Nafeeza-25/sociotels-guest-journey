/* Sociotels guest-journey prototype - utilities.
   Classic scripts + one global namespace (SOC) so the app also runs from file:// with no build step. */
window.SOC = window.SOC || {};
(function (S) {
  S.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  S.$ = (sel, root) => (root || document).querySelector(sel);
  S.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  S.icon = (name, cls) => `<span class="ic ${cls || ''}" aria-hidden="true">${S.icons[name] || ''}</span>`;

  /* ---------- dates (all dates are local 'YYYY-MM-DD' strings) ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  S.iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  S.parse = (s) => new Date(s + 'T00:00:00');
  S.today = () => S.iso(new Date());
  S.addDays = (s, n) => { const d = S.parse(s); d.setDate(d.getDate() + n); return S.iso(d); };
  S.diffDays = (a, b) => Math.round((S.parse(b) - S.parse(a)) / 864e5);
  S.fmtDate = (s, long) => S.parse(s).toLocaleDateString('en-IN', long ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' });
  S.fmtShort = (s) => S.parse(s).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  S.inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
  S.plural = (n, w, p) => `${n} ${n === 1 ? w : p || w + 's'}`;

  /* ---------- deterministic randomness (seeded demo inventory) ---------- */
  S.hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  S.rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  /* ---------- storage that never throws (private mode / blocked storage) ---------- */
  const mem = {};
  S.store = {
    get(k, fallback) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch (e) { return k in mem ? mem[k] : fallback; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { mem[k] = v; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { delete mem[k]; } },
  };

  /* ---------- toast + modal ---------- */
  S.toast = (msg, kind) => {
    const box = S.$('#toasts'); if (!box) return;
    const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.setAttribute('role', 'status'); t.textContent = msg;
    box.appendChild(t); setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3700);
  };
  S.modal = (html, opts) => {
    S.closeModal();
    const m = document.createElement('div'); m.id = 'modal'; m.className = 'modal-back';
    m.innerHTML = `<div class="modal ${opts && opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${S.esc((opts && opts.label) || 'Dialog')}"><button class="modal-x" data-close aria-label="Close">${S.icon('x')}</button>${html}</div>`;
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) S.closeModal(); });
    document.body.appendChild(m); const f = m.querySelector('button, input, select'); if (f) f.focus();
    return m;
  };
  S.closeModal = () => { const m = S.$('#modal'); if (m) m.remove(); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') S.closeModal(); });

  S.download = (filename, text, mime) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: mime || 'text/plain' })); a.download = filename;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
})(window.SOC);
