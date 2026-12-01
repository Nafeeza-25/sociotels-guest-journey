/**
 * PLAIN-LANGUAGE TRIP SEARCH
 * Turns "quiet place in Kerala to work for 3 weeks under 1500" into structured filters:
 *   { dest: 'Kerala', nights: 21, budget: 1500, purposes: ['quiet', 'work'] }
 *
 * This is deliberately rule-based (regular expressions + keyword lists): it is fast, free,
 * works offline and every result is explainable. The parsed result is always shown to the
 * guest as editable chips, so a wrong guess costs one tap. In production an LLM call could
 * replace `parseTrip` behind the same interface, falling back to these rules if it fails.
 */
import { addDays, weekdayIndex } from '../core/dates.js';

export const PURPOSES = {
  work:   { label: 'Work remotely', icon: 'monitor', words: /\b(work|working|remote|remotely|laptop|wi-?fi|desk|calls?|office|workation|nomad)\b/i },
  social: { label: 'Meet people',   icon: 'users',   words: /\b(meet|people|social|friends|party|community|solo|fun|backpack\w*)\b/i },
  quiet:  { label: 'Slow and quiet', icon: 'leaf',   words: /\b(quiet|calm|peace\w*|slow|relax\w*|rest|unwind|retreat|detox|read(ing)?)\b/i },
};

// destinations: city names, aliases and regions that map to cities in the catalogue
const PLACES = [
  [/\b(pondy|pondicherry|puducherry|auroville)\b/i, 'Puducherry'],
  [/\bvarkala\b/i, 'Varkala'],
  [/\b(kochi|cochin|fort kochi)\b/i, 'Kochi'],
  [/\b(goa|palolem)\b/i, 'Goa'],
  [/\bhampi\b/i, 'Hampi'],
  [/\brishikesh\b/i, 'Rishikesh'],
  [/\bkerala\b/i, 'Kerala'],
  [/\b(tamil nadu)\b/i, 'Tamil Nadu'],
  [/\b(karnataka)\b/i, 'Karnataka'],
  [/\b(uttarakhand|himalaya\w*|mountains?)\b/i, 'Uttarakhand'],
  [/\b(beach|sea|coast)\b/i, 'beach'],
];
const NUMBER_WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, couple: 2, few: 3 };
const num = (s) => (/^\d+$/.test(s) ? Number(s) : NUMBER_WORDS[s.toLowerCase()]);

export function parseTrip(text, today) {
  const t = ` ${String(text || '').toLowerCase()} `;
  const out = { purposes: [] };
  if (!t.trim()) return out;

  for (const [re, place] of PLACES) if (re.test(t)) { out.dest = place; break; }

  // duration: "3 weeks", "10 nights", "a month", "two days", "weekend"
  const dur = t.match(/\b(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten|couple|few)\s*(?:of\s+)?(nights?|days?|weeks?|months?)\b/);
  if (dur) {
    const n = num(dur[1]) || 1;
    const unit = dur[2][0];
    out.nights = unit === 'm' ? n * 30 : unit === 'w' ? n * 7 : n;
  } else if (/\bweekend\b/.test(t)) out.nights = 2;
  else if (/\blong stay|longer|extended\b/.test(t)) out.nights = 28;

  // budget: "under 1500", "below ₹2k", "max 900", "budget 1200"
  const bud = t.match(/(?:under|below|less than|max(?:imum)?|budget(?: of)?|upto|up to|within)\s*(?:rs\.?|₹|inr)?\s*(\d+(?:\.\d+)?)\s*(k)?/);
  if (bud) out.budget = Math.round(Number(bud[1]) * (bud[2] ? 1000 : 1));
  else if (/\b(cheap|budget|backpack\w*|affordable)\b/.test(t)) out.budget = 800;

  // guests
  const g = t.match(/\b(\d+|two|three|four|five|six)\s+(?:of us|people|friends|guests|persons)\b/);
  if (g) out.guests = Math.min(6, num(g[1]) || 1);
  else if (/\b(couple|partner|wife|husband|girlfriend|boyfriend)\b/.test(t) && !/couple of/.test(t)) out.guests = 2;
  else if (/\b(solo|alone|myself|just me)\b/.test(t)) out.guests = 1;

  if (/\b(female|women|woman|girls?|lady|ladies|female-only|women-only)\b/.test(t)) out.women = true;

  for (const [k, p] of Object.entries(PURPOSES)) if (p.words.test(t)) out.purposes.push(k);

  // start date: "tomorrow", "this weekend", "next week", "next month", "from 12 dec"
  if (today) {
    if (/\btomorrow\b/.test(t)) out.checkIn = addDays(today, 1);
    else if (/\b(today|tonight)\b/.test(t)) out.checkIn = today;
    else if (/\bthis weekend\b/.test(t)) out.checkIn = addDays(today, (6 - weekdayIndex(today) + 7) % 7 || 7);
    else if (/\bnext week\b/.test(t)) out.checkIn = addDays(today, 8 - weekdayIndex(today) || 7);
    else if (/\bnext month\b/.test(t)) out.checkIn = addDays(today, 30);
  }
  return out;
}

/** Does a property match a parsed destination (city, region or "beach")? */
export function matchesDest(property, dest) {
  if (!dest) return true;
  if (dest === 'beach') return ['beach', 'cliff'].includes(property.scene);
  return property.city === dest || property.region === dest;
}

/** Short human summary of a parsed trip, used for chips. */
export function describeTrip(p) {
  const bits = [];
  if (p.dest) bits.push({ k: 'dest', label: p.dest === 'beach' ? 'By the sea' : p.dest });
  if (p.nights) bits.push({ k: 'nights', label: p.nights >= 28 ? `${Math.round(p.nights / 7)} weeks` : `${p.nights} ${p.nights === 1 ? 'night' : 'nights'}` });
  if (p.checkIn) bits.push({ k: 'checkIn', label: 'Start date' });
  if (p.guests) bits.push({ k: 'guests', label: `${p.guests} ${p.guests === 1 ? 'guest' : 'guests'}` });
  if (p.budget) bits.push({ k: 'budget', label: `Under ₹${p.budget.toLocaleString('en-IN')}` });
  if (p.women) bits.push({ k: 'women', label: 'Women-only options' });
  for (const k of p.purposes || []) bits.push({ k: 'purpose', v: k, label: PURPOSES[k].label });
  return bits;
}
