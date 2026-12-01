/**
 * FIT ENGINE: ranks properties for this guest's trip and, more importantly, explains WHY.
 * A ranked list without reasons asks the guest to trust a black box; a reason like
 * "150 Mbps Wi-Fi and 14 desks" lets them check it.
 *
 * score = purpose match (vibe scores) + budget fit + availability + women-only need + rating
 */
import { effectiveNightly, tierFor } from './pricing.js';

export function fitFor(property, trip, availability) {
  const { purposes = [], budget, women, nights = 1, guests = 1 } = trip;
  const reasons = [];
  const misses = [];
  let score = 0;

  // 1. purpose match
  for (const p of purposes) {
    const v = property.vibe[p];
    score += v * 30;
    if (v >= 0.8) reasons.push(purposeReason(property, p));
    else if (v < 0.5) misses.push(p === 'work' ? `Wi-Fi is modest (${property.work.wifi} Mbps)` : p === 'quiet' ? 'Lively, can be noisy' : 'Smaller social scene');
  }
  if (!purposes.length) score += property.vibe.social * 10;

  // 2. availability for these dates (only room types that fit the party)
  const open = availability.filter(({ room, free }) =>
    (room.type === 'dorm' ? free.length >= guests : free.length * room.sleeps >= guests) && (!women || room.women || room.type === 'private'));
  if (!open.length) { score -= 100; misses.push('Full for your dates'); }

  // 3. price: cheapest open option, effective per night for this stay length
  const cheapest = open.length ? Math.min(...open.map(({ room }) => effectiveNightly(room.price, nights))) : null;
  if (budget && cheapest != null) {
    if (cheapest <= budget) { score += 15; } else { score -= 20; misses.push(`Above your budget (from ₹${cheapest.toLocaleString('en-IN')})`); }
  }
  const tier = tierFor(nights);
  if (tier && open.length) reasons.push(`${tier.label} applies: ${tier.pct}% off for ${nights} nights`);

  // 4. women-only need
  if (women) {
    if (open.some(({ room }) => room.women)) { score += 12; reasons.push('Female-only dorm free for your dates'); }
    else if (property.rooms.some((r) => r.women)) misses.push('Female-only dorm is full for these dates');
    else misses.push('No female-only dorm (private rooms only)');
  }

  score += (property.rating - 4) * 10;

  const level = score >= 55 ? 'strong' : score >= 25 ? 'good' : score > -50 ? 'partial' : 'none';
  return { score, level, reasons: reasons.slice(0, 3), misses: misses.slice(0, 2), cheapest, openRooms: open.length };
}

function purposeReason(p, purpose) {
  if (purpose === 'work') return `${p.work.wifi} Mbps Wi-Fi, ${p.work.desks} desks${p.work.backup ? ', power backup' : ''}`;
  if (purpose === 'social') return `${p.events.length} community events every week`;
  return `Quiet hours ${p.work.quietHours}, calm setting`;
}

export const FIT_LABEL = { strong: 'Strong fit', good: 'Good fit', partial: 'Partial fit', none: 'Not available' };
