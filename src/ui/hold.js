/** Live countdown for the 10-minute room hold, shared by the guest, review and payment steps. */
import { html, $ } from '../core/html.js';
import { state, save } from '../store.js';
import { holdLeft } from '../api.js';
import { openDialog, closeDialog } from './overlay.js';

export function startHoldTimer(root, go) {
  let timer = null;
  const tick = () => {
    const el = $('[data-hold-time]', root);
    const left = holdLeft();
    if (el) {
      const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
      el.textContent = `${m}:${String(s).padStart(2, '0')}`;
      $('[data-hold]', root).classList.toggle('is-low', left < 120000);
    }
    if (state.draft && state.draft.holdUntil && left === 0) {
      clearInterval(timer);
      state.draft.holdUntil = null;
      state.draft.holdSelection = null;
      save();
      const d = openDialog(html`<h2>Your hold has ended</h2><p class="muted">We released your room so others can book it. Your details are saved; let’s check it’s still free.</p>
        <div class="row" style="justify-content:flex-end;margin-top:24px"><button class="btn" data-again>Check again</button></div>`, { label: 'Hold ended' });
      d.querySelector('[data-again]').addEventListener('click', () => { closeDialog(true); go('#/book/room'); });
    }
  };
  timer = setInterval(tick, 1000);
  tick();
  return () => clearInterval(timer);
}
