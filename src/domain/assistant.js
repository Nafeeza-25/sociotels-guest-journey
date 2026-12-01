/**
 * House assistant: instant answers to the questions guests ask most, so they don't wait for
 * staff, and so staff aren't answering "what time is check-in?" for the hundredth time.
 * Anything it can't answer is left for the property team, who reply from the Host console.
 * Production: same intents, answered from the property's own settings; optionally an LLM
 * grounded on those settings, with the staff inbox as the fallback.
 */

const INTENTS = [
  [/early|check.?in|arrive early/i, (p) => `Check-in is from ${p.checkIn}. If your bed is ready earlier we'll message you here, and you can always leave your bags with us for free.`],
  [/late|midnight|night|eta/i, () => `Late arrivals are fine. The desk keeps your keycard ready; just share your rough arrival time here.`],
  [/direction|reach|where|map|auto|taxi|station|airport/i, (p) => `${p.note} We can also arrange a pickup: add it from your booking or ask us here.`],
  [/breakfast|food|eat|veg|kitchen/i, () => `Community breakfast runs 8–10 AM (veg and vegan options always). The kitchen is open to guests all day.`],
  [/wi-?fi|internet|work|desk|call/i, (p) => `Wi-Fi is about ${p.work.wifi} Mbps${p.work.backup ? ' with power backup' : ''}, and there are ${p.work.desks} desks in the work area. Quiet hours are ${p.work.quietHours}.`],
  [/extend|longer|extra night|stay more/i, () => `Happy to have you longer! Open the "Extend" tab in your booking: it checks your exact bed instantly.`],
  [/cancel|refund/i, () => `Cancellation is free up to 48 hours before check-in, from the Overview tab of your booking.`],
  [/towel|linen|locker|lock/i, () => `Linen and a towel are included. Every bed has a locker; bring a padlock or borrow one at the desk.`],
];

/** Returns an answer string, or null if a human should reply. */
export function assistantReply(property, text) {
  const hit = INTENTS.find(([re]) => re.test(text));
  return hit ? hit[1](property) : null;
}

export const QUICK_QUESTIONS = ['Can I check in early?', 'How do I get there?', 'I’ll arrive late tonight', 'How’s the Wi-Fi for calls?'];

/** Suggested replies for the host, based on the guest's last message. */
export function hostSuggestions(text = '') {
  if (/late|night/i.test(text)) return ['No problem, we’ll keep your keycard at the desk.', 'Safe travels! Message us when you’re 30 minutes away.'];
  if (/early/i.test(text)) return ['Your bed should be ready by 11. Come by anytime, we’ll store your bags.', 'Early check-in is confirmed for you.'];
  if (/extend|longer/i.test(text)) return ['Your bed is free, go ahead and extend from the app!', 'We can move you to a quieter bunk for the extra nights.'];
  return ['Thanks for the message! We’ll sort this out for you.', 'Welcome! Let us know if you need anything at all.', 'See you soon!'];
}
