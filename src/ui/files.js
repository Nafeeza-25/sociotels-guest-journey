/** Downloadable files: calendar invite (.ics) and a plain-text receipt. */
import { getProperty, getRoom } from '../data/catalog.js';
import { unitInfo } from '../domain/units.js';
import { inr } from '../core/format.js';
import { download } from './overlay.js';

export function downloadIcs(b) {
  const p = getProperty(b.propertyId);
  const f = (d) => d.replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sociotels//Prototype//EN', 'BEGIN:VEVENT',
    `UID:${b.ref}@sociotels.demo`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${f(b.checkIn)}`, `DTEND;VALUE=DATE:${f(b.checkOut)}`,
    `SUMMARY:Stay at ${p.name}`, `LOCATION:${p.area}\\, ${p.city}`, `DESCRIPTION:Booking ${b.ref}. Check-in from ${p.checkIn}\\, check-out by ${p.checkOut}.`,
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  download(`sociotels-${b.ref}.ics`, ics, 'text/calendar');
}

export function downloadReceipt(b) {
  const p = getProperty(b.propertyId);
  const lines = b.allocations.map((a) => `  ${getRoom(p, a.roomId).name}, ${unitInfo(getRoom(p, a.roomId), a.unit).label}: ${a.from} to ${a.to}`);
  download(`receipt-${b.ref}.txt`, [
    'SOCIOTELS · BOOKING RECEIPT (PROTOTYPE, NOT A TAX INVOICE)', '',
    `Booking:  ${b.ref}`, `Guest:    ${b.guest.name}`, `Property: ${p.name}, ${p.city}`, `Stay:     ${b.checkIn} to ${b.checkOut}`, ...lines, '',
    `Total:    ${inr(b.total)}`, `Paid:     ${inr(b.paid)}`, b.paid < b.total ? `Due at check-in: ${inr(b.total - b.paid)}` : 'Paid in full',
  ].join('\n'));
}
