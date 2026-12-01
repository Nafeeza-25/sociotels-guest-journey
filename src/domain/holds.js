/** A short-lived inventory hold belongs to a bed allocation, not to checkout navigation. */
export function holdSelectionFor(draft) {
  return {
    propertyId: draft.propertyId,
    roomId: draft.roomId,
    checkIn: draft.checkIn,
    checkOut: draft.checkOut,
    units: [...(draft.units || [])].sort(),
  };
}

export function holdIsActiveForDraft(draft, now = Date.now()) {
  if (!draft || !(draft.holdUntil > now) || !draft.holdSelection) return false;
  return JSON.stringify(draft.holdSelection) === JSON.stringify(holdSelectionFor(draft));
}
