/**
 * FOR HOSTS (concept): the property owner's side of the same data. A booking made as a guest
 * appears here at once because both views read the same inventory, which is what prevents
 * double bookings. Staff reply to guests here; the guest sees it in their trip.
 */
import { html, $, $$ } from '../core/html.js';
import { inr } from '../core/format.js';
import { addDays, fmtDay, fmtWeekday, fmtRange, parseISO } from '../core/dates.js';
import { icon } from '../ui/icons.js';
import { initials } from '../ui/components.js';
import { toast } from '../ui/overlay.js';
import { state, TODAY } from '../store.js';
import { PROPERTIES, getProperty, getRoom } from '../data/catalog.js';
import { inventory, needsHost, hostReply } from '../api.js';
import { unitIds, unitInfo } from '../domain/units.js';
import { statusOf } from '../domain/bookings.js';
import { hostSuggestions } from '../domain/assistant.js';
import { msgHtml } from './trip.js';

export const title = () => 'For hosts';
const DAYS = 14;

export function render({ query }) {
  const p = getProperty(query.p) || getProperty('natura');
  const dates = Array.from({ length: DAYS }, (_, i) => addDays(TODAY, i));
  const mine = state.bookings.filter((b) => b.propertyId === p.id && b.status !== 'cancelled');
  let occupied = 0, cells = 0;
  const rows = p.rooms.map((room) => html`<tr class="cal__room"><th scope="rowgroup" colspan="${DAYS + 1}">${room.name}</th></tr>
    ${unitIds(room).map((u) => html`<tr><th scope="row">${unitInfo(room, u).label.replace('Bunk ', 'B').replace(' · lower', ' L').replace(' · upper', ' U')}</th>${dates.map((d) => {
      const o = inventory.occupant(p, room, u, d, addDays(d, 1));
      cells++; if (o) occupied++;
      const kind = o ? o.kind : 'free';
      const label = `${unitInfo(room, u).label}, ${fmtDay(d)}: ${kind === 'sociotels' ? `${o.booking.guest.name}, ${o.booking.ref}` : kind === 'external' ? 'booked on another channel' : 'free'}`;
      return kind === 'sociotels' ? html`<td class="c c--soc"><a href="#/host?p=${p.id}&t=${o.booking.ref}" title="${label}" aria-label="${label}"></a></td>`
        : html`<td class="c c--${kind}" title="${label}"><span class="sr">${label}</span></td>`;
    })}</tr>`)}`);
  const threads = mine.filter((b) => state.threads[b.ref]).sort((a, b) => Number(needsHost(b.ref)) - Number(needsHost(a.ref)));
  const active = (query.t && threads.find((b) => b.ref === query.t)) || threads.find((b) => needsHost(b.ref)) || threads[0] || null;
  const kpis = [
    ['Occupancy, next 14 days', `${Math.round((occupied / cells) * 100)}%`],
    ['In house today', String(mine.filter((b) => statusOf(b, TODAY) === 'in-stay').length)],
    ['Messages waiting', String(threads.filter((b) => needsHost(b.ref)).length)],
    ['Collected via Sociotels', inr(mine.reduce((s, b) => s + b.paid, 0))],
  ];

  return html`<section class="container page">
    <div class="row-between" style="margin-bottom:24px"><div><p class="eyebrow">Concept · owner view</p><h1 class="h-page">For hosts</h1></div>
      <label class="field" style="min-width:200px"><span class="field__label">Property</span><select class="input" data-prop>${PROPERTIES.map((x) => html`<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${x.short}</option>`)}</select></label></div>

    <div class="kpis">${kpis.map(([l, v]) => html`<div class="card card--pad"><p class="xsmall muted">${l}</p><p class="kpi num">${v}</p></div>`)}</div>

    <section class="card card--pad stack-3">
      <div class="row-between"><h2 class="section-title" style="margin:0">Bed calendar</h2>
        <div class="legend small"><span><i class="sw sw--free"></i>Free</span><span><i class="sw sw--soc"></i>Sociotels</span><span><i class="sw sw--ext"></i>Other channels</span></div></div>
      <div class="cal-wrap" tabindex="0" aria-label="Bed calendar, scrolls sideways"><table class="hcal"><thead><tr><th scope="col"><span class="sr">Bed</span></th>${dates.map((d) => html`<th scope="col" class="${d === TODAY ? 'is-today' : ''}"><small>${fmtWeekday(d)}</small>${parseISO(d).getDate()}</th>`)}</tr></thead><tbody>${rows}</tbody></table></div>
    </section>

    <div class="host-grid">
      <section class="card inbox" aria-labelledby="inbox-h"><h2 id="inbox-h" class="section-title" style="padding:20px 20px 0;margin-bottom:8px">Inbox</h2>
        ${threads.length ? html`<ul>${threads.map((b) => { const t = state.threads[b.ref]; const last = [...t].reverse().find((m) => m.from !== 'system') || t[t.length - 1]; return html`<li><a class="${active && active.ref === b.ref ? 'is-on' : ''}" href="#/host?p=${p.id}&t=${b.ref}">
          <span class="avatar" aria-hidden="true">${initials(b.guest.name)}</span><span class="inbox__txt"><strong class="small">${b.guest.name}${needsHost(b.ref) ? html` <span class="tag tag--accent">Reply</span>` : ''}</strong><span class="xsmall muted">${fmtRange(b.checkIn, b.checkOut)} · ${b.ref}</span><span class="xsmall muted clip">${last.text}</span></span></a></li>`; })}</ul>`
        : html`<p class="small muted" style="padding:20px">No conversations for this property yet.</p>`}
      </section>
      <section class="card chat chat--host">${active ? conversation(active, p) : html`<p class="small muted" style="padding:24px">Choose a conversation.</p>`}</section>
    </div>

    <section class="card card--pad stack-3">
      <div class="row-between"><h2 class="section-title" style="margin:0">Channel sync <span class="small muted" style="font-weight:400">simulated</span></h2><button class="btn btn--secondary btn--sm" data-sync>${icon('refresh', 'icon-sm')} Sync now</button></div>
      <div class="chips">${['Sociotels website', 'AxisRooms channel manager', 'OTA listings', 'WhatsApp enquiries', 'Walk-ins'].map((n) => html`<span class="tag">${icon('check', 'icon-sm')} ${n}</span>`)}</div>
      <p class="small muted" data-sync-msg>A booking on any channel blocks that bed everywhere within seconds: one inventory, no double bookings.</p>
    </section>
  </section>`;
}

function conversation(b, p) {
  const t = state.threads[b.ref] || [];
  const lastGuest = [...t].reverse().find((m) => m.from === 'guest');
  return html`<header class="chat__head"><span class="avatar" aria-hidden="true">${initials(b.guest.name)}</span><div><strong>${b.guest.name}</strong><p class="xsmall muted">${b.allocations.map((a) => `${getRoom(p, a.roomId).name}, ${unitInfo(getRoom(p, a.roomId), a.unit).label}`).join(' · ')} · ${fmtRange(b.checkIn, b.checkOut)}</p></div></header>
    <div class="chat__log is-host" data-log tabindex="0" aria-label="Conversation with ${b.guest.name}">${t.map((m) => msgHtml(m, p))}</div>
    <div class="chat__quick">${hostSuggestions(lastGuest && lastGuest.text).map((s) => html`<button class="chip" data-suggest="${s}">${s}</button>`)}</div>
    <form class="chat__form" data-reply="${b.ref}"><label class="sr" for="reply">Reply as the ${p.short} team</label><input class="input" id="reply" name="msg" placeholder="Reply as the ${p.short} team" autocomplete="off"><button class="btn" type="submit">Send</button></form>`;
}

export function mount(root, { go, refresh }) {
  $('[data-prop]', root).addEventListener('change', (e) => go(`#/host?p=${e.target.value}`));
  const log = $('[data-log]', root);
  if (log) log.scrollTop = log.scrollHeight;
  const form = $('[data-reply]', root);
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = form.msg.value.trim();
      if (!v) return;
      form.msg.value = '';
      await hostReply(form.dataset.reply, v);
      toast('Reply sent. The guest sees it in their trip.');
      refresh();
    });
    $$('[data-suggest]', root).forEach((c) => c.addEventListener('click', () => { form.msg.value = c.dataset.suggest; form.msg.focus(); }));
  }
  $('[data-sync]', root).addEventListener('click', (e) => {
    const btn = e.currentTarget, m = $('[data-sync-msg]', root);
    btn.classList.add('is-loading'); m.textContent = 'Syncing with 5 channels…';
    setTimeout(() => { btn.classList.remove('is-loading'); m.textContent = `Synced at ${new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}. No conflicts. (Simulated: production calls the channel manager’s API.)`; }, 1000);
  });
}
