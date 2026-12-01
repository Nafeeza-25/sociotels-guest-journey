/**
 * WORKATIONS: dedicated page for remote workers and extended-stay guests.
 * Uses real catalog specs (Wi-Fi Mbps, desks, power backup, quiet hours) and pricing tiers.
 */
import { html, $$ } from '../core/html.js';
import { addDays } from '../core/dates.js';
import { inr } from '../core/format.js';
import { state, save, TODAY } from '../store.js';
import { PROPERTIES } from '../data/catalog.js';
import { TIERS } from '../domain/pricing.js';
import { icon } from '../ui/icons.js';
import { photo } from '../ui/photo.js';

export const title = () => 'Workations & Long Stays';

const minNightly = (p) => Math.min(...p.rooms.map((r) => r.price));

export function render() {
  const workReady = [...PROPERTIES].sort((a, b) => b.vibe.work - a.vibe.work);
  const monthly = TIERS[0];
  const weekly = TIERS[1];

  return html`<section class="container page stack-6">
    <header class="stack-2" style="max-width: 720px">
      <span class="tag">${icon('monitor', 'icon-sm')} Remote work &amp; coliving</span>
      <h1 class="h-page">Work from a community house, not an isolated flat</h1>
      <p class="muted">Every Sociotels workation stay pairs verified Wi-Fi, power backup, and dedicated desks with automatic long-stay pricing—<strong>${weekly.pct}% off for ${weekly.min}+ nights</strong> and <strong>${monthly.pct}% off for ${monthly.min}+ nights</strong>.</p>
      <div class="row" style="flex-wrap:wrap;gap:10px;margin-top:8px">
        <button class="btn" data-work-nights="7">${icon('calendar', 'icon-sm')} Explore 7-night stays (${weekly.pct}% off)</button>
        <button class="btn btn--secondary" data-work-nights="28">${icon('bolt', 'icon-sm')} Explore 28-night stays (${monthly.pct}% off)</button>
      </div>
    </header>

    <section class="grid-3" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px">
      <div class="card card--pad stack-2">
        <span class="row strong">${icon('wifi')} Verified Wi-Fi &amp; backup</span>
        <p class="small muted">Real Mbps figures and power-backup status listed upfront on every property—no guessing before a client call.</p>
      </div>
      <div class="card card--pad stack-2">
        <span class="row strong">${icon('card')} Automatic tier pricing</span>
        <p class="small muted">Weekly (${weekly.pct}% off) and monthly (${monthly.pct}% off) discounts apply automatically, with downloadable GST-ready receipts.</p>
      </div>
      <div class="card card--pad stack-2">
        <span class="row strong">${icon('refresh')} Seamless extensions</span>
        <p class="small muted">Decided to stay longer? Extend directly from your trip dashboard—keeping your same bed whenever free.</p>
      </div>
    </section>

    <section class="stack-4">
      <div class="row-between">
        <h2 class="section-title" style="margin:0">Work-ready houses</h2>
        <a class="link" href="#/stays">View all stays</a>
      </div>
      <div class="trip-grid">
        ${workReady.map((p) => {
          const base = minNightly(p);
          const monthEst = Math.round(base * (1 - monthly.pct / 100));
          return html`<article class="card card--pad stack-3">
            <a href="#/stay/${p.id}" style="display:block;border-radius:12px;overflow:hidden">
              ${photo(p.hero, { ratio: '4x3', sizes: '(max-width: 640px) 100vw, 340px' })}
            </a>
            <div class="stack-1">
              <div class="row-between">
                <span class="xsmall muted">${p.city}, ${p.region}</span>
                <span class="score">${p.rating}</span>
              </div>
              <h3 style="font-size:var(--t-18);margin:2px 0"><a href="#/stay/${p.id}">${p.name}</a></h3>
              <p class="small muted">${p.pitch}</p>
            </div>
            <ul class="facts" style="margin:0;grid-template-columns:1fr;gap:8px">
              <li>${icon('wifi', 'icon-sm')}<span><strong>${p.work.wifi} Mbps</strong> · ${p.work.desks} desks${p.work.backup ? ' · Power backup' : ''}</span></li>
              <li>${icon('clock', 'icon-sm')}<span>Quiet hours ${p.work.quietHours}</span></li>
            </ul>
            <div class="row-between divider" style="padding-top:12px">
              <div>
                <span class="xsmall muted">From (monthly rate)</span><br>
                <strong>${inr(monthEst)}</strong><span class="xsmall muted"> / night</span>
              </div>
              <a class="btn btn--secondary btn--sm" href="#/stay/${p.id}">Inspect house</a>
            </div>
          </article>`;
        })}
      </div>
    </section>
  </section>`;
}

export function mount(root, { go }) {
  $$('[data-work-nights]', root).forEach((btn) => {
    btn.addEventListener('click', () => {
      const nights = Number(btn.dataset.workNights) || 7;
      state.search.checkIn = addDays(TODAY, 7);
      state.search.checkOut = addDays(TODAY, 7 + nights);
      state.search.purposes = ['work'];
      save();
      go('#/stays');
    });
  });
}
