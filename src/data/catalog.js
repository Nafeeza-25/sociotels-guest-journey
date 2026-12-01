/**
 * DEMO CATALOGUE.
 * "Natura Backpackers Community Hostel" (Puducherry) is Sociotels' real first property, used by name only.
 * Every price, bed count, review, event, facility figure and the five other properties are invented
 * placeholders for this prototype. In production this data lives in the database (see docs/03-technical-note.md).
 *
 * Shape of a property:
 *   vibe      0..1 scores used by the "fit" engine (work, social, quiet). They stand in for what would be
 *             derived from real signals: Wi-Fi tests, review tags, event frequency, noise reports.
 *   work      facts a remote worker checks before booking.
 *   safety    facts a solo (often female) traveller checks before booking.
 *   rooms     sellable room types. A dorm sells BEDS, a private room sells the ROOM.
 */

const dorm = (id, name, beds, price, extra = {}) => ({
  id, name, type: 'dorm', units: beds, sleeps: 1, price, women: false, ac: true,
  features: ['Curtained bunk with reading light and charging point', 'Locker under every bed'],
  ...extra,
});
const room = (id, name, count, price, sleeps, extra = {}) => ({
  id, name, type: 'private', units: count, sleeps, price, women: false, ac: true,
  features: ['Private bathroom', 'Daily housekeeping'],
  ...extra,
});

export const WHATSAPP = '917092377615'; // number printed on Sociotels' public fellowship material

export const EXTRAS = {
  breakfast:  { id: 'breakfast',  name: 'Community breakfast',     note: 'Per guest, per night',          price: 150, per: 'guest-night', icon: 'coffee' },
  desk:       { id: 'desk',       name: 'Co-working desk pass',    note: 'Per guest, per night',          price: 180, per: 'guest-night', icon: 'monitor' },
  pickup:     { id: 'pickup',     name: 'Station or airport pickup', note: 'One way, per booking',        price: 600, per: 'stay',        icon: 'truck' },
  laundry:    { id: 'laundry',    name: 'Laundry bundle',          note: 'Up to 5 kg, per booking',       price: 250, per: 'stay',        icon: 'drop' },
  experience: { id: 'experience', name: 'Local experience pass',   note: 'One guided outing, per guest',  price: 450, per: 'guest',       icon: 'sun' },
};

export const VOUCHERS = {
  WELCOME10:        { kind: 'percent', value: 10,   label: '10% off your first Sociotels stay' },
  'PARTNER-TRAVELX': { kind: 'percent', value: 5,   label: '5% partner discount (TravelX referral)', partner: 'TravelX Agency' },
  'STAY-1500':      { kind: 'flat',    value: 1500, label: '₹1,500 Sociotels stay credit' },
};

export const PROPERTIES = [
  {
    id: 'natura', name: 'Natura Backpackers Community Hostel', short: 'Natura', city: 'Puducherry', region: 'Tamil Nadu', area: 'Heritage Town',
    real: true, scene: 'heritage', palette: ['#F2C14E', '#B8336A', '#1D2340'],
    pitch: 'A lime-washed townhouse two lanes from the promenade, run like a home with a long dinner table.',
    rating: 4.6, reviews: 212, occupancy: 0.42,
    vibe: { work: 0.7, social: 0.95, quiet: 0.45 },
    work: { wifi: 80, desks: 8, quietHours: '11 PM – 7 AM', backup: true },
    safety: ['Staffed desk 24 hours', 'Female-only dorm on its own floor', 'Keycard entry'],
    tags: ['Social', 'Women-friendly', 'Walkable'],
    amenities: ['wifi', 'ac', 'lock', 'coffee', 'monitor', 'drop', 'music', 'bike'],
    checkIn: '1:00 PM', checkOut: '11:00 AM',
    note: 'Walk to the promenade, French Quarter cafés and Auroville day-trip pickups.',
    rooms: [
      dorm('n-d6', '6-bed mixed dorm', 6, 650),
      dorm('n-d4f', '4-bed female-only dorm', 4, 750, { women: true }),
      dorm('n-d8', '8-bed budget dorm', 8, 520, { ac: false, features: ['Ceiling fans', 'Locker under every bed', 'Charging point at every bunk'] }),
      room('n-p2', 'Courtyard double', 3, 1900, 2),
      room('n-w', 'Work room with desk', 2, 2300, 2, { longStay: true, features: ['Desk and ergonomic chair', 'Private bathroom', 'Weekly housekeeping'] }),
    ],
    extras: ['desk', 'pickup', 'laundry', 'experience'],
    events: [[1, 'Heritage walk through White Town', '7:00 AM'], [3, 'Long-table community dinner', '7:30 PM'], [5, 'Sunset meet-up at the promenade', '5:30 PM'], [0, 'Auroville cycle trip', '8:00 AM']],
  },
  {
    id: 'varkala', name: 'Sociotels Varkala Cliff House', short: 'Varkala Cliff', city: 'Varkala', region: 'Kerala', area: 'North Cliff',
    scene: 'cliff', palette: ['#7FC8C4', '#E2A23B', '#163847'],
    pitch: 'Cliff-top house with a sea-facing work lounge, made for people who answer email at sunrise.',
    rating: 4.7, reviews: 175, occupancy: 0.6,
    vibe: { work: 0.95, social: 0.6, quiet: 0.75 },
    work: { wifi: 150, desks: 14, quietHours: '10 PM – 8 AM', backup: true },
    safety: ['Staffed desk 24 hours', 'CCTV in common areas', 'Lockers with power sockets'],
    tags: ['Work-ready', 'Sea view', 'Long stays'],
    amenities: ['wifi', 'ac', 'lock', 'monitor', 'coffee', 'drop', 'music'],
    checkIn: '1:00 PM', checkOut: '11:00 AM',
    note: 'Cliff path, cafés and the beach steps are three minutes away.',
    rooms: [
      dorm('v-d6', '6-bed mixed dorm', 6, 780, { longStay: true }),
      dorm('v-d4f', '4-bed female-only dorm', 4, 850, { women: true }),
      room('v-p2', 'Sea-view room', 4, 3000, 2),
      room('v-w', 'Work suite with balcony', 3, 3400, 2, { longStay: true, features: ['Desk with monitor', 'Sea-view balcony', 'Weekly housekeeping'] }),
    ],
    extras: ['desk', 'pickup', 'laundry', 'experience'],
    events: [[3, 'Remote workers’ lunch', '1:00 PM'], [6, 'Cliff-top sunset jam', '6:00 PM']],
  },
  {
    id: 'kochi', name: 'Sociotels Fort Kochi House', short: 'Fort Kochi', city: 'Kochi', region: 'Kerala', area: 'Fort Kochi',
    scene: 'harbour', palette: ['#E9C46A', '#C8553D', '#264653'],
    pitch: 'A restored trader’s house turned co-living base, with a 24-hour work room and a courtyard kitchen.',
    rating: 4.6, reviews: 133, occupancy: 0.5,
    vibe: { work: 0.9, social: 0.7, quiet: 0.7 },
    work: { wifi: 120, desks: 18, quietHours: '10 PM – 7 AM', backup: true },
    safety: ['Staffed desk 24 hours', 'Keycard entry', 'Well-lit street, near the ferry'],
    tags: ['Co-living', 'Long stays', 'Heritage'],
    amenities: ['wifi', 'ac', 'lock', 'monitor', 'coffee', 'drop'],
    checkIn: '2:00 PM', checkOut: '11:00 AM',
    note: 'Monthly stays include weekly housekeeping and a laundry credit.',
    rooms: [
      dorm('k-d6', '6-bed co-living dorm', 6, 600, { longStay: true }),
      room('k-p2', 'Heritage room', 4, 2200, 2),
      room('k-w', 'Studio with kitchenette', 3, 2600, 2, { longStay: true, features: ['Kitchenette', 'Desk and monitor stand', 'Weekly housekeeping'] }),
    ],
    extras: ['desk', 'pickup', 'laundry', 'experience'],
    events: [[1, 'Founders and freelancers coffee', '9:00 AM'], [5, 'Fort Kochi food walk', '6:30 PM']],
  },
  {
    id: 'palolem', name: 'Sociotels Palolem Beach House', short: 'Palolem', city: 'Goa', region: 'Goa', area: 'Palolem',
    scene: 'beach', palette: ['#8ECAE6', '#E76F51', '#1B3A4B'],
    pitch: 'Barefoot beach house with a rooftop yoga deck and a café that never quite closes.',
    rating: 4.4, reviews: 148, occupancy: 0.48,
    vibe: { work: 0.45, social: 0.9, quiet: 0.35 },
    work: { wifi: 40, desks: 4, quietHours: '12 AM – 8 AM', backup: false },
    safety: ['Staffed desk until 1 AM', 'Female-only dorm', 'Lockers'],
    tags: ['Beach', 'Social'],
    amenities: ['wifi', 'ac', 'lock', 'coffee', 'sun', 'bike'],
    checkIn: '2:00 PM', checkOut: '11:00 AM',
    note: 'Four minutes on foot to the sand.',
    rooms: [
      dorm('p-d8', '8-bed mixed dorm', 8, 700),
      dorm('p-d4f', '4-bed female-only dorm', 4, 850, { women: true }),
      room('p-p2', 'Garden room', 4, 2600, 2),
    ],
    extras: ['pickup', 'laundry', 'experience'],
    events: [[2, 'Sunrise yoga on the roof', '6:30 AM'], [4, 'Beach clean-up and barbecue', '5:00 PM'], [6, 'Open-mic night', '8:30 PM']],
  },
  {
    id: 'hampi', name: 'Sociotels Hampi Boulders', short: 'Hampi', city: 'Hampi', region: 'Karnataka', area: 'Virupapur Gaddi',
    scene: 'boulders', palette: ['#F4A259', '#BC4B51', '#2E2A4F'],
    pitch: 'A quiet courtyard among the boulders, for slow mornings and long walks through the ruins.',
    rating: 4.5, reviews: 96, occupancy: 0.4,
    vibe: { work: 0.35, social: 0.55, quiet: 0.95 },
    work: { wifi: 25, desks: 2, quietHours: '10 PM – 7 AM', backup: false },
    safety: ['Owner lives on site', 'Lockers', 'Ferry pickup on request'],
    tags: ['Quiet', 'Heritage', 'Budget'],
    amenities: ['wifi', 'lock', 'coffee', 'bike', 'sun'],
    checkIn: '12:00 PM', checkOut: '10:30 AM',
    note: 'A short ferry ride from the main temple area.',
    rooms: [
      dorm('h-d6', '6-bed mixed dorm', 6, 480, { ac: false, features: ['Ceiling fans', 'Locker under every bed'] }),
      room('h-p2', 'Courtyard room', 5, 1800, 2),
      room('h-p3', 'Family room', 2, 2400, 3),
    ],
    extras: ['pickup', 'laundry', 'experience'],
    events: [[1, 'Sunrise boulder walk', '6:00 AM'], [5, 'Courtyard storytelling night', '8:00 PM']],
  },
  {
    id: 'rishikesh', name: 'Sociotels Rishikesh Riverside', short: 'Rishikesh', city: 'Rishikesh', region: 'Uttarakhand', area: 'Tapovan',
    scene: 'river', palette: ['#A7C957', '#386641', '#1F2D3D'],
    pitch: 'Riverside community house for yoga mornings, rafting afternoons and campfire nights.',
    rating: 4.3, reviews: 121, occupancy: 0.5,
    vibe: { work: 0.5, social: 0.8, quiet: 0.6 },
    work: { wifi: 50, desks: 6, quietHours: '10 PM – 6 AM', backup: true },
    safety: ['Staffed desk 24 hours', 'Female-only dorm', 'Lockers'],
    tags: ['Wellness', 'Adventure', 'Budget'],
    amenities: ['wifi', 'lock', 'coffee', 'sun', 'music'],
    checkIn: '12:00 PM', checkOut: '10:00 AM',
    note: 'Rafting and trekking desk on site.',
    rooms: [
      dorm('r-d10', '10-bed budget dorm', 10, 450, { ac: false, features: ['Ceiling fans', 'Locker under every bed'] }),
      dorm('r-d4f', '4-bed female-only dorm', 4, 600, { women: true, ac: false }),
      room('r-p2', 'River-view room', 3, 2100, 2),
    ],
    extras: ['pickup', 'laundry', 'experience'],
    events: [[2, 'Morning yoga by the river', '6:30 AM'], [4, 'Campfire and songs', '8:00 PM'], [0, 'Group rafting trip', '10:00 AM']],
  },
];

export const AMENITY_LABELS = {
  wifi: 'Fast Wi-Fi', ac: 'Air-conditioning', lock: 'Lockers', coffee: 'Café or kitchen', monitor: 'Work lounge',
  drop: 'Laundry', music: 'Community events', bike: 'Bicycle rental', sun: 'Terrace or yoga deck',
};

/** Sample reviews. Shuffled per property so pages don't all look the same. */
export const SAMPLE_REVIEWS = [
  { name: 'Aarav M.', stars: 5, who: 'Solo traveller', text: 'Curtains and a light on every bunk, which matters more than you think. Met three people at dinner on night one.' },
  { name: 'Meera S.', stars: 4, who: 'Working remotely', text: 'Wi-Fi held up on video calls all week. Hot water timing in the mornings could be better.' },
  { name: 'Ishita R.', stars: 5, who: 'Solo female traveller', text: 'The female dorm was on its own floor and felt properly safe. Extended twice.' },
  { name: 'Tobias K.', stars: 5, who: 'Backpacker', text: 'Came for two nights, stayed nine. The staff know everyone by name.' },
  { name: 'Karthik V.', stars: 4, who: 'Long stay', text: 'Monthly rate made it cheaper than renting. Laundry credit is a small thing that helps.' },
  { name: 'Leah P.', stars: 4, who: 'Couple', text: 'Private room was quiet even though the common area was busy. Good balance.' },
];

export const getProperty = (id) => PROPERTIES.find((p) => p.id === id);
export const getRoom = (property, roomId) => property && property.rooms.find((r) => r.id === roomId);
export const CITIES = [...new Set(PROPERTIES.map((p) => p.city))];

/* ---------------------------------------------------------------------------
 * MEDIA, LOCATION AND POLICIES, merged into each property below.
 * Photo keys refer to src/data/photos.js (representative Unsplash photos; see ATTRIBUTIONS.md).
 * gallery order: exterior/arrival, shared space, sleeping, bathroom, dining or terrace, the view.
 * geo is the approximate neighbourhood, not an exact address.
 * ------------------------------------------------------------------------- */
const MEDIA = {
  natura: {
    hero: 'n-ext', dest: 'n-blue', gallery: ['n-ext', 'common1', 'dorm1', 'bath2', 'cafe1', 'n-sea'],
    rooms: { 'n-d6': 'dorm1', 'n-d4f': 'dorm2', 'n-d8': 'dorm3', 'n-p2': 'double1', 'n-w': 'desk2' },
    geo: [11.9339, 79.8336], address: 'Heritage Town, Puducherry 605001',
    nearby: [['Promenade Beach', '6 min walk'], ['French Quarter cafés', '4 min walk'], ['Puducherry railway station', '12 min by auto'], ['Auroville', '30 min by road']],
  },
  varkala: {
    hero: 'v-cliff', dest: 'v-coast', gallery: ['v-cliff', 'v-work', 'v-room2', 'bath1', 'v-deck', 'v-coast', 'dorm2'],
    rooms: { 'v-d6': 'dorm2', 'v-d4f': 'dorm1', 'v-p2': 'v-room', 'v-w': 'v-room2' },
    geo: [8.7379, 76.7163], address: 'North Cliff, Varkala, Kerala 695141',
    nearby: [['Cliff path and cafés', '3 min walk'], ['Papanasam Beach steps', '8 min walk'], ['Varkala Sivagiri station', '15 min by auto'], ['Trivandrum airport', '1 hr by road']],
  },
  kochi: {
    hero: 'k-nets', dest: 'k-nets', gallery: ['k-nets', 'k-lounge', 'k-studio', 'bath2', 'k-work', 'cafe2'],
    rooms: { 'k-d6': 'dorm1', 'k-p2': 'double2', 'k-w': 'k-studio' },
    geo: [9.9658, 76.2421], address: 'Fort Kochi, Kochi, Kerala 682001',
    nearby: [['Chinese fishing nets', '5 min walk'], ['Fort Kochi ferry', '7 min walk'], ['Ernakulam Junction station', '35 min by road'], ['Kochi airport', '1 hr 10 min by road']],
  },
  palolem: {
    hero: 'p-bay', dest: 'p-sand', gallery: ['p-huts', 'p-patio', 'dorm3', 'bath1', 'p-roof', 'p-bay', 'p-sand'],
    rooms: { 'p-d8': 'dorm3', 'p-d4f': 'dorm2', 'p-p2': 'double1' },
    geo: [15.0100, 74.0232], address: 'Palolem, Canacona, Goa 403702',
    nearby: [['Palolem Beach', '4 min walk'], ['Canacona station', '10 min by taxi'], ['Agonda Beach', '20 min by scooter'], ['Goa (Dabolim) airport', '1 hr 30 min by road']],
  },
  hampi: {
    hero: 'h-land', dest: 'h-temple', gallery: ['h-arch', 'common2', 'h-room', 'bath2', 'h-bench', 'h-land', 'h-temple'],
    rooms: { 'h-d6': 'dorm2', 'h-p2': 'h-room', 'h-p3': 'twin1' },
    geo: [15.3417, 76.4500], address: 'Virupapur Gaddi, Hampi, Karnataka 583239',
    nearby: [['Hampi ferry point', '6 min walk'], ['Virupaksha Temple', '15 min by ferry and walk'], ['Hosapete station', '40 min by road'], ['Hubballi airport', '3 hr by road']],
  },
  rishikesh: {
    hero: 'r-town', dest: 'r-river', gallery: ['r-town', 'cafe2', 'dorm3', 'bath1', 'r-room', 'r-river', 'r-bridge'],
    rooms: { 'r-d10': 'dorm3', 'r-d4f': 'dorm1', 'r-p2': 'r-room' },
    geo: [30.1290, 78.3200], address: 'Tapovan, Rishikesh, Uttarakhand 249192',
    nearby: [['Ganga riverside', '5 min walk'], ['Lakshman Jhula', '12 min walk'], ['Yoga Niketan Rishikesh station', '20 min by auto'], ['Dehradun airport', '45 min by road']],
  },
};

for (const p of PROPERTIES) {
  const m = MEDIA[p.id];
  Object.assign(p, { hero: m.hero, dest: m.dest, gallery: m.gallery, geo: m.geo, address: m.address, nearby: m.nearby });
  for (const r of p.rooms) r.photo = m.rooms[r.id];
}

/** Policies shown on the property page and at review. Children: dorms are adults-only (18+). */
export const POLICIES = {
  children: 'Children are welcome in private rooms. Dorms are for guests aged 18 and over.',
  id: 'A government photo ID is needed for every adult at check-in.',
  pets: 'Pets are not allowed.',
  smoking: 'No smoking indoors.',
};
