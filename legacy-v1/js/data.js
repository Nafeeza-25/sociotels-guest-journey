/* DEMO DATA. Natura Backpackers (Puducherry) is Sociotels' real first property by name only;
   every price, bed count, review, event and the other five properties are invented placeholders for this prototype. */
window.SOC = window.SOC || {};
(function (S) {
  const dorm = (id, name, beds, price, extra) => Object.assign({ id, name, type: 'dorm', units: beds, capacity: 1, price, gender: 'mixed', ac: true, features: ['Individual reading light & charging point', 'Lockable locker under each bed', 'Privacy curtains'] }, extra || {});
  const priv = (id, name, rooms, price, cap, extra) => Object.assign({ id, name, type: 'private', units: rooms, capacity: cap, price, gender: 'mixed', ac: true, features: ['Private bathroom', 'Fast Wi-Fi', 'Daily housekeeping'] }, extra || {});

  S.WHATSAPP = '917092377615'; // number printed on the Sociotels fellowship poster
  S.TAX_RATE = 0.12;           // demo GST rate - configurable per property in a real system

  S.EXTRAS = {
    breakfast: { id: 'breakfast', name: 'Community breakfast', note: 'Per guest, per night', price: 150, per: 'guest-night', icon: 'coffee' },
    pickup: { id: 'pickup', name: 'Station / airport pickup', note: 'One way, per booking', price: 600, per: 'stay', icon: 'truck' },
    laundry: { id: 'laundry', name: 'Laundry bundle', note: 'Up to 5 kg, per booking', price: 250, per: 'stay', icon: 'drop' },
    cowork: { id: 'cowork', name: 'Co-working desk pass', note: 'Per guest, per night', price: 200, per: 'guest-night', icon: 'monitor' },
    experience: { id: 'experience', name: 'Local experience pass', note: 'Guided walk or day trip, per guest', price: 500, per: 'guest', icon: 'sun' },
  };

  S.VOUCHERS = {
    WELCOME10: { type: 'percent', value: 10, label: '10% off your first stay', partner: null },
    'PARTNER-TRAVELX': { type: 'percent', value: 5, label: '5% partner discount (TravelX referral)', partner: 'TravelX Agency' },
    'VOUCHER-1500': { type: 'flat', value: 1500, label: '₹1,500 Sociotels stay voucher', partner: null },
  };

  S.PROPERTIES = [
    {
      id: 'natura', name: 'Natura Backpackers Community Hostel', city: 'Puducherry', state: 'Tamil Nadu', area: 'Heritage Town', flagship: true, demo: false,
      tagline: 'Social hostel steps from the French Quarter, promenade and cafés.', theme: ['#f6b73c', '#e8553d', '#16224f'], rating: 4.6, reviewCount: 212, occupancy: 0.42,
      tags: ['Social hostel', 'Women-friendly', 'Workation-ready'], amenities: ['wifi', 'ac', 'lock', 'coffee', 'monitor', 'drop', 'music', 'bike'],
      amenityLabels: ['Fast Wi-Fi', 'Air-conditioned rooms', 'Lockers', 'Common kitchen & café corner', 'Co-working nook', 'Laundry', 'Community events', 'Bicycle rental'],
      note: 'Walkable to the promenade, French Quarter cafés and Auroville day-trip pick-ups.', checkIn: '1:00 PM', checkOut: '11:00 AM',
      rooms: [dorm('n-d6', '6-bed mixed dorm', 6, 650), dorm('n-d4f', '4-bed female-only dorm', 4, 750, { gender: 'female' }), dorm('n-d8', '8-bed budget dorm', 8, 520, { ac: false, features: ['Ceiling fans', 'Lockable locker under each bed', 'Charging point'] }), priv('n-p2', 'Private double with AC', 3, 1900, 2), priv('n-w', 'Workation private with desk', 2, 2300, 2, { features: ['Ergonomic desk & chair', 'Fast Wi-Fi', 'Private bathroom', 'Weekly housekeeping'] })],
      extras: ['breakfast', 'pickup', 'laundry', 'cowork', 'experience'],
      events: [['Mon', 'Heritage walk through White Town'], ['Wed', 'Community dinner & board games'], ['Fri', 'Sunset beach meet-up'], ['Sun', 'Auroville day trip (optional)']],
    },
    {
      id: 'palolem', name: 'Sociotels Palolem Beach Hostel', city: 'Goa', state: 'Goa', area: 'Palolem', demo: true,
      tagline: 'Barefoot beach hostel with a rooftop yoga deck.', theme: ['#4cc9f0', '#f72585', '#3a0ca3'], rating: 4.4, reviewCount: 148, occupancy: 0.48,
      tags: ['Beachfront', 'Social hostel'], amenities: ['wifi', 'ac', 'lock', 'coffee', 'sun', 'bike'],
      amenityLabels: ['Fast Wi-Fi', 'Air-conditioned rooms', 'Lockers', 'Café', 'Rooftop yoga deck', 'Scooter rental desk'],
      note: '4 minutes on foot to the beach.', checkIn: '2:00 PM', checkOut: '11:00 AM',
      rooms: [dorm('p-d8', '8-bed mixed dorm', 8, 700), dorm('p-d4f', '4-bed female-only dorm', 4, 850, { gender: 'female' }), priv('p-p2', 'Garden private room', 4, 2600, 2)],
      extras: ['breakfast', 'pickup', 'laundry', 'experience'],
      events: [['Tue', 'Sunrise yoga'], ['Thu', 'Beach clean-up & BBQ'], ['Sat', 'Open-mic night']],
    },
    {
      id: 'hampi', name: 'Sociotels Hampi Boulders Stay', city: 'Hampi', state: 'Karnataka', area: 'Virupapur Gaddi', demo: true,
      tagline: 'Quiet courtyard stay among the boulders and ruins.', theme: ['#ffb703', '#fb8500', '#023047'], rating: 4.5, reviewCount: 96, occupancy: 0.4,
      tags: ['Heritage', 'Quiet'], amenities: ['wifi', 'lock', 'coffee', 'bike', 'sun'],
      amenityLabels: ['Wi-Fi', 'Lockers', 'Courtyard café', 'Bicycle rental', 'Sunset terrace'],
      note: 'Short ferry ride from the main temple area.', checkIn: '12:00 PM', checkOut: '10:30 AM',
      rooms: [dorm('h-d6', '6-bed mixed dorm', 6, 480, { ac: false }), priv('h-p2', 'Courtyard private room', 5, 1800, 2), priv('h-p3', 'Family room (3 guests)', 2, 2400, 3)],
      extras: ['breakfast', 'pickup', 'laundry', 'experience'],
      events: [['Mon', 'Sunrise boulder walk'], ['Fri', 'Courtyard storytelling night']],
    },
    {
      id: 'varkala', name: 'Sociotels Varkala Cliff House', city: 'Varkala', state: 'Kerala', area: 'North Cliff', demo: true,
      tagline: 'Cliff-top stay with sea-facing co-working lounge.', theme: ['#2ec4b6', '#ff9f1c', '#011627'], rating: 4.7, reviewCount: 175, occupancy: 0.62,
      tags: ['Workation-ready', 'Sea view'], amenities: ['wifi', 'ac', 'lock', 'monitor', 'coffee', 'drop', 'music'],
      amenityLabels: ['Fibre Wi-Fi', 'Air-conditioned rooms', 'Lockers', 'Sea-view co-working', 'Café', 'Laundry', 'Live-music evenings'],
      note: 'Cliff path, cafés and beach within 3 minutes.', checkIn: '1:00 PM', checkOut: '11:00 AM',
      rooms: [dorm('v-d6', '6-bed mixed dorm', 6, 780), priv('v-p2', 'Sea-view private room', 4, 3000, 2), priv('v-w', 'Workation suite with desk', 3, 3400, 2, { features: ['Ergonomic desk & chair', 'Fibre Wi-Fi', 'Sea-view balcony', 'Weekly housekeeping'] })],
      extras: ['breakfast', 'pickup', 'laundry', 'cowork', 'experience'],
      events: [['Wed', 'Remote-worker lunch'], ['Sat', 'Cliff-top sunset jam']],
    },
    {
      id: 'rishikesh', name: 'Sociotels Rishikesh Riverside', city: 'Rishikesh', state: 'Uttarakhand', area: 'Tapovan', demo: true,
      tagline: 'Riverside community hostel for yoga and adventure travellers.', theme: ['#80ed99', '#38a3a5', '#22577a'], rating: 4.3, reviewCount: 121, occupancy: 0.5,
      tags: ['Adventure', 'Wellness'], amenities: ['wifi', 'lock', 'coffee', 'sun', 'music'],
      amenityLabels: ['Wi-Fi', 'Lockers', 'Riverside café', 'Yoga shala', 'Campfire evenings'],
      note: 'Rafting and trekking desk on site.', checkIn: '12:00 PM', checkOut: '10:00 AM',
      rooms: [dorm('r-d10', '10-bed budget dorm', 10, 450, { ac: false }), dorm('r-d4f', '4-bed female-only dorm', 4, 600, { gender: 'female', ac: false }), priv('r-p2', 'River-view private room', 3, 2100, 2)],
      extras: ['breakfast', 'pickup', 'laundry', 'experience'],
      events: [['Tue', 'Morning yoga'], ['Thu', 'Campfire & singing'], ['Sun', 'Rafting group trip']],
    },
    {
      id: 'kochi', name: 'Sociotels Fort Kochi Workation Hub', city: 'Kochi', state: 'Kerala', area: 'Fort Kochi', demo: true,
      tagline: 'Heritage house turned co-living and co-working base.', theme: ['#ffd166', '#ef476f', '#073b4c'], rating: 4.6, reviewCount: 133, occupancy: 0.5,
      tags: ['Extended stays', 'Co-working'], amenities: ['wifi', 'ac', 'lock', 'monitor', 'coffee', 'drop'],
      amenityLabels: ['Fibre Wi-Fi', 'Air-conditioned rooms', 'Lockers', '24h co-working', 'Café', 'Laundry'],
      note: 'Monthly stays include weekly housekeeping and laundry credit.', checkIn: '2:00 PM', checkOut: '11:00 AM',
      rooms: [dorm('k-d6', '6-bed mixed dorm', 6, 600), priv('k-p2', 'Heritage private room', 4, 2200, 2), priv('k-w', 'Monthly workation studio', 3, 2600, 2, { features: ['Kitchenette', 'Desk & monitor stand', 'Fibre Wi-Fi', 'Weekly housekeeping'] })],
      extras: ['breakfast', 'pickup', 'laundry', 'cowork', 'experience'],
      events: [['Mon', 'Founders & freelancers coffee'], ['Fri', 'Fort Kochi food walk']],
    },
  ];

  S.REVIEWS_SEED = [
    ['Aarav M.', 5, 'Easy to meet people, bunks had proper curtains and lights. Staff arranged a late check-in without fuss.', 'Solo traveller'],
    ['Meera S.', 4, 'Clean, safe and friendly. Wi-Fi was good enough for video calls. Hot water timing could be better.', 'Workation'],
    ['Tobias K.', 5, 'The community dinner made the trip. Great value for the location.', 'Backpacker'],
    ['Ishita R.', 4, 'Female dorm felt secure. Would book again for a longer stay.', 'Solo female traveller'],
  ];

  S.getProperty = (id) => S.PROPERTIES.find((p) => p.id === id);
  S.getRoom = (prop, roomId) => prop.rooms.find((r) => r.id === roomId);
  /* Physical units: dorm beds A1.. (bunk numbering), private rooms R1.. */
  S.unitIds = (room) => Array.from({ length: room.units }, (_, i) => (room.type === 'dorm' ? 'B' : 'R') + (i + 1));
  S.unitLabel = (room, uid) => {
    const n = Number(uid.slice(1));
    if (room.type !== 'dorm') return 'Room ' + n;
    return `Bunk ${Math.ceil(n / 2)} · ${n % 2 ? 'lower' : 'upper'}`;
  };
})(window.SOC);
