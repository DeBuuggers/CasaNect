



(() => {
  'use strict';
  const money = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const dateParts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const today = ['year', 'month', 'day'].map(type => dateParts.find(part => part.type === type).value).join('-');
  const date = offset => { const d = new Date(`${today}T12:00:00+08:00`); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0, 10); };
  const image = name => `../../assets/img/rooms/imgImage${name}.png`;
  const rooms = [
    ['101', 'Standard Deluxe', 5, 1850, 'DeluxeTwin'], ['102', 'Standard Room', 3, 1450, 'StandardQueen'],
    ['103', 'Standard Deluxe', 5, 1850, 'DeluxeTwin'], ['104', 'Standard Room', 3, 1450, 'StandardQueen'],
    ['108', 'Garden Suite', 3, 1950, 'EskenitaSuite'], ['201', 'Standard Room', 3, 1450, 'StandardQueen'],
    ['202', 'Standard Room', 3, 1450, 'StandardQueen'], ['203', 'Standard Room', 3, 1450, 'StandardQueen']
  ].map(([number, type, max_occupancy, rate, img]) => ({ number, type, max_occupancy, rate, state: 'Available', photos: [image(img), image(img === 'StandardQueen' ? 'DeluxeTwin' : 'StandardQueen'), image('EskenitaSuite')], facilities: ['Air conditioning', 'Wi-Fi', number === '108' ? 'Private comfort room' : 'Shared comfort room', 'Fresh linens'] }));
  const names = ['Isabel Santos', 'Miguel Reyes', 'Camille Mendoza', 'Rafael Cruz', 'Sofia Garcia', 'Daniel Lim', 'Andrea Ramos', 'Lucas Tan', 'Elena Flores', 'Marco Torres', 'Bianca Navarro', 'Gabriel Aquino', 'Julia Bautista', 'Paolo Rivera', 'Nina Villanueva', 'Luis Castillo', 'Clara Dizon', 'Enzo Mercado'];
  const guests = names.map((full_name, i) => ({ guest_id: `GST-${String(i + 1).padStart(4, '0')}`, full_name, phone: `0917${String(1234000 + i)}`, email: full_name.toLowerCase().replaceAll(' ', '.') + '@example.com', identification_type: 'Passport', identification_reference: `PH-${125001 + i}` }));
  const discounts = [{ discount_id: '', label: 'No discount', rate: 0 }, { discount_id: 'SENIOR', label: 'Senior citizen — 20%', rate: .2 }, { discount_id: 'PWD', label: 'PWD — 20%', rate: .2 }, { discount_id: 'LOYALTY', label: 'Returning guest — 10%', rate: .1 }];
  const addOns = [{ code: 'EXTRA_BED', label: 'Extra bed', price: 350, stock: 6 }, { code: 'FREE_TOILETRIES', label: 'Complimentary toiletries', price: 0, stock: 40 }, { code: 'TOILETRIES', label: 'Toiletries kit', price: 50, stock: 40 }, { code: 'WATER', label: 'Bottled water', price: 35, stock: 32 }, { code: 'TOWEL', label: 'Extra bath towel', price: 0, stock: 30 }, { code: 'BREAKFAST', label: 'Breakfast', price: 180, stock: 20 }, { code: 'LOST_KEY', label: 'Lost room key', price: 500 }, { code: 'EXTENSION_HOUR_RATE', price: 150 }, { code: 'RECEIPT_FEE_RATE', rate: .035 }];
  const statuses = ['Pending', 'Confirmed', 'Checked-In', 'To Be Reviewed', 'Completed', 'Cancelled'];
  let serial = 1040;
  const reservations = guests.map((guest, i) => {
    const status = statuses[i % 6], room = rooms[i % 8], offset = i < 6 ? 0 : (i < 12 ? 4 : 8);
    const start = date(status === 'Completed' || status === 'Cancelled' ? -8 : offset), end = date(status === 'Completed' || status === 'Cancelled' ? -6 : offset + 1);
    const total = room.rate, verified = status === 'Pending' || status === 'Cancelled' ? 0 : status === 'Checked-In' ? total - 350 : total;
    return { reservation_id: `CE-${1021 + i}`, guest_id: guest.guest_id, room_number: room.number, status, start: `${start}T14:00:00+08:00`, end: `${end}T12:00:00+08:00`, adults: 2, reservation_children: [], source: 'online', discount_id: '', receipt_option: 'digital', folio_items: [{ code: 'ROOM', description: 'Room package — 1 night', amount: total }], payments: verified ? [{ payment_id: `PAY-${i}`, method: 'Card', amount: verified, verified: true, gateway_reference: `CE-${i}` }] : [], proof_url: '', reference_number: `QRPH-CE-${i + 1}`, pending_amount: total, hold_expires_at: `${date(i === 0 ? -1 : 1)}T23:59:00+08:00`, inspection: status === 'Completed' ? { key_returned: true, towels_checked: true, amenities_checked: true, missing_items_notes: '' } : null, receipt_number: status === 'Completed' ? `CE-R-2026-${200 + i}` : null, receipt_issued_at: status === 'Completed' ? `${date(-6)}T12:00:00+08:00` : null };
  });
  const fail = message => { throw new Error(message); };
  const paymentEvidence = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="360" height="260"><rect width="360" height="260" fill="#e8efea"/><text x="180" y="90" text-anchor="middle" font-family="Arial" fill="#1b3b2b" font-size="22">QRPh payment evidence</text><text x="180" y="130" text-anchor="middle" font-family="Arial" fill="#1b3b2b" font-size="14">Payment transfer — Awaiting staff verification</text><text x="180" y="165" text-anchor="middle" font-family="Arial" fill="#1b3b2b" font-size="14">QRPH-CE-1</text></svg>');
  reservations[0].proof_url = paymentEvidence;
  reservations[0].payments.push({ payment_id: 'PAY-CE-QR', method: 'QRPh', amount: reservations[0].pending_amount, proof_url: paymentEvidence, reference_number: reservations[0].reference_number, verified: false });
  const get = id => reservations.find(r => r.reservation_id === id) || fail('Reservation not found.');
  const roomFor = r => rooms.find(x => x.number === r.room_number);
  const allowed = (r, states) => states.includes(r.status) || fail(`This action is unavailable while the booking is ${r.status}.`);
  const positive = n => Number.isFinite(Number(n)) && Number(n) > 0 || fail('Enter a positive amount.');
  const overlaps = (a, b, c, d) => new Date(a) < new Date(d) && new Date(b) > new Date(c);
  const available = (number, start, end, exclude) => {
    const room = rooms.find(x => x.number === number);
    return room && room.state === 'Available' && !reservations.some(r => r.reservation_id !== exclude && r.room_number === number && !['Cancelled', 'Completed'].includes(r.status) && overlaps(start, end, r.start, r.end));
  };
  const balance = r => {
    const subtotal = money(r.folio_items.reduce((sum, item) => sum + item.amount, 0));
    const rule = r.applied_discount || discounts.find(d => d.discount_id === r.discount_id) || { rate: 0 }; const discount = money(Math.min(subtotal, rule.kind === 'fixed' ? Number(rule.value) : subtotal * (rule.rate || 0)));
    const receipt_fee = r.receipt_option === 'physical' ? money((subtotal - discount) * addOns.find(a => a.code === 'RECEIPT_FEE_RATE').rate) : 0;
    const total = money(subtotal - discount + receipt_fee), verified_payments = money(r.payments.filter(p => p.verified).reduce((s, p) => s + p.amount, 0));
    return { subtotal, discount, receipt_fee, total, verified_payments, remaining_balance: money(Math.max(0, total - verified_payments)), credit: money(Math.max(0, verified_payments - total)) };
  };
  const guestCharge = (room, adults, children) => {
    const ages = children.map(Number); const count = Number(adults);
    if (!Number.isInteger(count) || count < 1 || ages.some(a => !Number.isInteger(a) || a < 0 || a > 17)) fail('Use at least one adult and child ages from 0 to 17.');
    if (count + ages.length > room.max_occupancy) fail(`Room capacity is ${room.max_occupancy} guests, including children.`);
    return money(Math.max(0, count + ages.filter(a => a >= 7).length - 2) * (window.AdminData?.modules.cash?.addons.find(a => a.code === 'EXTRA_PERSON')?.value ?? 350));
  };
  const contracts = { getReservations: 'fn_get_reservations', getFolioBalance: 'fn_get_folio_balance', updateFolioOptions: 'sp_update_folio_options', expireBookingHolds: 'sp_expire_booking_holds', verifyPayment: 'sp_verify_payment', confirmReservation: 'sp_confirm_reservation', cancelReservation: 'sp_cancel_reservation', createReservation: 'sp_create_reservation', createWalkInReservation: 'sp_create_reservation', getAvailableRooms: 'fn_get_available_rooms', stayWindow: 'fn_stay_window', getRoomRate: 'fn_get_room_rate', calculateExtraGuestCharge: 'fn_calculate_extra_guest_charge', checkInGuest: 'sp_check_in_guest', updateReservationGuests: 'sp_update_reservation_guests', checkRoomAvailability: 'fn_check_room_availability', transferRoom: 'sp_transfer_room', extendStay: 'sp_extend_stay', addInStayItem: 'sp_add_in_stay_item', requestEarlyCheckout: 'sp_request_early_checkout', recordCheckoutInspection: 'sp_record_checkout_inspection', recordPayment: 'sp_record_payment', completeCheckout: 'sp_complete_checkout' };
  const service = {
    contracts, today, rooms, guests, discount_types: discounts, add_ons: addOns, cashShiftOpen: true,
    inventory_items: addOns.filter(a => a.stock !== undefined).map(item => ({ inventory_item_id: `INV-${item.code}`, add_on_code: item.code, get quantity_on_hand() { return item.stock; } })),
    getReservation: get, getGuest: id => guests.find(g => g.guest_id === id),
    getReservations(filters = {}) {
      if (filters.date_from && filters.date_to && filters.date_from > filters.date_to) fail('The date range must end on or after its start.');
      return reservations.filter(r => {
        const g = this.getGuest(r.guest_id), b = balance(r), payment = b.remaining_balance === 0 ? 'paid' : b.verified_payments ? 'partial' : 'unpaid';
        return (!filters.search || `${r.reservation_id} ${g.full_name} ${r.room_number}`.toLowerCase().includes(filters.search.toLowerCase())) && (!filters.status || filters.status === r.status) && (!filters.room_type || filters.room_type === roomFor(r).type) && (!filters.payment_status || filters.payment_status === payment) && (!filters.date_from || r.end.slice(0, 10) >= filters.date_from) && (!filters.date_to || r.start.slice(0, 10) <= filters.date_to);
      });
    },
    getFolioBalance: id => balance(get(id)),
    updateFolioOptions(id, payload) { const r = get(id); allowed(r, ['Pending', 'Confirmed', 'Checked-In', 'To Be Reviewed']); if (!discounts.some(d => d.discount_id === payload.discount_id) || !['digital', 'physical'].includes(payload.receipt_option)) fail('Invalid folio options.'); const old = { discount_id: r.discount_id, receipt_option: r.receipt_option, applied_discount: r.applied_discount }; Object.assign(r, { discount_id: payload.discount_id, receipt_option: payload.receipt_option, applied_discount: structuredClone(discounts.find(d => d.discount_id === payload.discount_id)) }); if (balance(r).credit) { Object.assign(r, old); fail('This discount would exceed the folio total already paid. Resolve the payment before changing options.'); } return balance(r); },
    expireBookingHolds() { let count = 0; reservations.forEach(r => { if (r.status === 'Pending' && new Date(r.hold_expires_at) < new Date()) { r.status = 'Cancelled'; log(r, 'Booking hold expired', 'Expired Pending hold released.'); count++; } }); return count; },
    verifyPayment(id, payment_id) { const r = get(id); allowed(r, ['Pending', 'Confirmed', 'Checked-In', 'To Be Reviewed']); const p = r.payments.find(x => x.payment_id === payment_id); if (!p) fail('Payment not found.'); if (p.method === 'QRPh' && (!p.proof_url || !p.reference_number?.trim())) fail('QRPh proof and reference are required.'); if (p.method === 'Card' && p.gateway_result !== 'Approved' && (!p.proof_url || !p.reference_number)) fail('Review the card payment evidence and reference before verification.'); if (!p.verified && p.amount > balance(r).remaining_balance) fail('Payment exceeds the current balance.'); p.verified = true; return p; },
    confirmReservation(id) { const r = get(id); allowed(r, ['Pending']); if (r.payments.some(p => !p.verified)) fail('Confirm outstanding payments before confirming.'); if (balance(r).remaining_balance > 0 && r.payment_mode !== 'Cash Due at Check-In') fail('Confirm the required payment or explicitly select Cash Due at Check-In.'); if (!available(r.room_number, r.start, r.end, id)) fail('Room is no longer available for this stay.'); r.status = 'Confirmed'; },
    cancelReservation(id) { const r = get(id); allowed(r, ['Pending', 'Confirmed']); r.status = 'Cancelled'; },
    stayWindow({ arrival, nights = 1 }) { if (!/^\d{4}-\d{2}-\d{2}$/.test(arrival) || !Number.isInteger(Number(nights)) || Number(nights) < 1 || Number(nights) > 30) fail('Choose an arrival and 1–30 nights.'); const end = new Date(`${arrival}T12:00:00+08:00`); end.setUTCDate(end.getUTCDate() + Number(nights)); return { start: `${arrival}T14:00:00+08:00`, end: end.toISOString() }; },
    getAvailableRooms({ start, end }) { return rooms.filter(room => available(room.number, start, end)); },
    checkRoomAvailability: ({ room_number, start, end, reservation_id }) => available(room_number, start, end, reservation_id),
    getRoomRate: ({ room_number, nights = 1 }) => money(rooms.find(r => r.number === room_number).rate * Number(nights)),
    calculateExtraGuestCharge: ({ room_number, adults, reservation_children }) => guestCharge(rooms.find(r => r.number === room_number), adults, reservation_children),

    createWalkInReservation(p) {
      if (!['existing', 'new'].includes(p.guest_mode)) fail('Choose an existing or new guest.');
      if (p.arrival < today) fail('Walk-in arrival cannot be in the past.');
      const window = this.stayWindow(p), room = rooms.find(x => x.number === p.room_number);
      if (!room || !available(room.number, window.start, window.end)) fail('Choose an available room.');
      const extra = guestCharge(room, p.adults, p.reservation_children);
      let guest;
      if (p.guest_mode === 'existing') {
        guest = guests.find(g => g.guest_id === p.guest_id);
        if (!guest) fail('Select a valid returning guest.'); if (data?.modules.guests?.guests.find(g => g.guest_id === guest.guest_id)?.is_archived) fail('Archived guest accounts cannot receive a new reservation.');
      } else {
        const details = p.new_guest || {};
        const first_name = String(details.first_name || '').trim(), last_name = String(details.last_name || '').trim();
        const phone = String(details.phone || '').trim(), email = String(details.email || '').trim();
        if (!/^09\d{9}$/.test(phone)) fail('Use an 11-digit Philippine mobile number starting with 09.');
        if (!first_name || !last_name || !phone) fail('First name, last name and contact number are required.');
        if (first_name.length > 100 || last_name.length > 100 || phone.length > 30 || email.length > 150) fail('Guest details exceed the allowed field lengths.');
        if (email && !/^\S+@\S+\.\S+$/.test(email)) fail('Enter a valid email or leave it blank.');
        guest = { guest_id: `GST-${String(guests.length + 1).padStart(4, '0')}`, first_name, last_name, full_name: `${first_name} ${last_name}`, phone, email, identification_type: '', identification_reference: '' };
      }
      const tariff = this.getRoomRate(p);
      const r = { reservation_id: `CE-${++serial}`, guest_id: guest.guest_id, room_number: room.number, ...window, status: 'Pending', source: 'walk_in', adults: Number(p.adults), reservation_children: p.reservation_children, discount_id: '', receipt_option: 'digital', payments: [], folio_items: [{ code: 'ROOM', description: `Room package \u2014 ${p.nights} night(s)`, amount: tariff }, { code: 'EXTRA_GUEST', description: 'Extra guest surcharge', amount: extra }], inspection: null, proof_url: '', reference_number: '', hold_expires_at: new Date(Date.now() + 3600000).toISOString() };
      if (p.guest_mode === 'new') guests.push(guest);
      reservations.unshift(r); return r;
    },
    createReservation(p) { return this.createWalkInReservation(p); },
    checkInGuest(id, p) { const r = get(id); allowed(r, ['Confirmed']); if (r.start.slice(0, 10) > today) fail('Check-in is available on the scheduled arrival date.'); if (roomFor(r).state !== 'Available' || !available(r.room_number, r.start, r.end, id)) fail('Room must be Available and ready.'); if (balance(r).remaining_balance !== 0) fail('Settle the remaining balance before check-in.'); if (!p.identification_type?.trim() || !p.identification_reference?.trim()) fail('Identification details are required.'); if (['TOWEL', 'FREE_TOILETRIES'].some(code => addOns.find(x => x.code === code).stock < r.adults + r.reservation_children.length)) fail('Insufficient complimentary towel inventory.'); Object.assign(this.getGuest(r.guest_id), { identification_type: p.identification_type, identification_reference: p.identification_reference, is_id_verified: true });['TOWEL', 'FREE_TOILETRIES'].forEach(code => { addOns.find(x => x.code === code).stock -= r.adults + r.reservation_children.length; }); r.status = 'Checked-In'; roomFor(r).state = 'Occupied'; r.actual_check_in_at = new Date().toISOString(); r.issued_items = [...(r.reserved_add_ons || []), { code: 'TOWEL', quantity: r.adults + r.reservation_children.length }, { code: 'FREE_TOILETRIES', quantity: r.adults + r.reservation_children.length }]; r.reserved_add_ons = []; r.promo_reminder_sent = !!p.send_promo_reminder; if (r.promo_reminder_sent) this.notifications.push({ reservation_id: id, type: 'promo_reminder', at: new Date().toISOString(), message: 'Late-night promo checkout reminder sent queued.' }); },
    updateReservationGuests(id, p) { const r = get(id); allowed(r, ['Checked-In']); const amount = guestCharge(roomFor(r), p.adults, p.reservation_children); const updated = r.folio_items.filter(i => i.code !== 'EXTRA_GUEST').concat({ code: 'EXTRA_GUEST', description: 'Extra guest surcharge', amount }); if (balance({ ...r, folio_items: updated }).credit) fail('Guest reduction would create a paid credit. Resolve it before changing guests.'); r.adults = Number(p.adults); r.reservation_children = p.reservation_children; r.folio_items = r.folio_items.filter(i => i.code !== 'EXTRA_GUEST'); r.folio_items.push({ code: 'EXTRA_GUEST', description: 'Extra guest surcharge', amount }); },
    transferRoom() { fail('Room transfer is unavailable until the billing rule is decided.'); },
    extendStay(id, { hours }) { const r = get(id); allowed(r, ['Checked-In']); hours = Number(hours); if (!Number.isInteger(hours) || hours < 1 || hours > 24) fail('Choose 1–24 extension hours.'); const end = new Date(new Date(r.end).getTime() + hours * 3600000).toISOString(); if (!available(r.room_number, r.end, end, id)) fail('Extension collides with a blocking reservation.'); r.end = end; r.folio_items.push({ code: 'EXTENSION', description: `Stay extension — ${hours} hour(s)`, amount: hours * addOns.find(a => a.code === 'EXTENSION_HOUR_RATE').price }); },
    addInStayItem(id, { add_on_code, quantity }) { const r = get(id); allowed(r, ['Checked-In']); const item = addOns.find(x => x.code === add_on_code && x.stock !== undefined); quantity = Number(quantity); if (!item || !Number.isInteger(quantity) || quantity < 1 || quantity > item.stock) fail('Quantity must be within available stock.'); item.stock -= quantity; r.issued_items ??= []; r.issued_items.push({ code: item.code, quantity }); r.folio_items.push({ code: item.code, description: `${item.label} × ${quantity}`, amount: money(item.price * quantity) }); },
    requestEarlyCheckout(id) { const r = get(id); allowed(r, ['Checked-In']); r.status = 'To Be Reviewed'; r.early_checkout_requested_at = new Date().toISOString(); },
    recordCheckoutInspection(id, p) {
      const r = get(id); allowed(r, ['Checked-In', 'To Be Reviewed']);
      if (['key_returned', 'towels_checked', 'amenities_checked', 'issued_items_checked'].some(key => typeof p[key] !== 'boolean')) fail('Complete all inspection checklist fields.');
      const missing = !p.towels_checked || !p.amenities_checked || !p.issued_items_checked;
      if (missing && !p.missing_items_notes?.trim()) fail('Describe any missing towels, amenities or issued items.');
      const items = r.folio_items.filter(i => !['LOST_KEY', 'INSPECTION_NOTE'].includes(i.code));
      if (!p.key_returned) items.push({ code: 'LOST_KEY', description: 'Missing Room Key', amount: addOns.find(a => a.code === 'LOST_KEY').price });
      if (missing) items.push({ code: 'INSPECTION_NOTE', description: 'Missing items logged (no charge)', amount: 0 });
      if (balance({ ...r, folio_items: items }).credit) fail('Inspection change would create a paid credit. Resolve it before updating inspection.');
      r.inspection = { ...p, recorded_at: new Date().toISOString() }; r.folio_items = items;
    },
    recordPayment(id, p) { const r = get(id); allowed(r, ['Pending', 'Confirmed', 'Checked-In', 'To Be Reviewed']); positive(p.amount); const amount = money(p.amount); positive(amount); if (amount > balance(r).remaining_balance) fail('Payment cannot exceed the remaining balance.'); if (!['Cash', 'QRPh', 'Card'].includes(p.method)) fail('Choose a payment method.'); if (p.method === 'Cash' && (!this.cashShiftOpen || !Number.isFinite(Number(p.amount_tendered)) || Number(p.amount_tendered) < amount)) fail('Cash requires an open shift and sufficient amount tendered.'); if (p.method === 'QRPh' && (!p.proof_url || !p.reference_number?.trim())) fail('QRPh proof and reference are required.'); if (p.method === 'QRPh' && reservations.some(x => x.payments.some(q => q.reference_number === p.reference_number))) fail('QRPh reference must be unique.'); if (p.method === 'Card' && (!p.gateway_reference?.trim() || p.gateway_result !== 'Approved')) fail('An Approved gateway result and reference are required.'); if (r.payments.some(x => !x.verified)) fail('Confirm the outstanding QRPh payment before recording another payment.'); const payment = { ...p, amount, payment_id: `PAY-${++serial}`, verified: p.method !== 'QRPh', change_given: p.method === 'Cash' ? money(Number(p.amount_tendered) - amount) : 0 }; r.payments.push(payment); return payment; },
    completeCheckout(id) { const r = get(id); allowed(r, ['Checked-In', 'To Be Reviewed']); if (!r.inspection || balance(r).remaining_balance !== 0) fail('Record inspection and settle all verified payments before checkout.'); r.status = 'Completed'; roomFor(r).state = 'For Cleaning'; r.receipt_number = `CE-R-${new Date().getFullYear()}-${++serial}`; r.receipt_issued_at = new Date().toISOString(); return r; }
  };

  const active = reservations.find(r => r.status === 'Checked-In');
  reservations.push({ ...structuredClone(reservations[1]), reservation_id: 'CE-1040', room_number: active.room_number, start: new Date(new Date(active.end).getTime() + 3 * 3600000).toISOString(), end: new Date(new Date(active.end).getTime() + 27 * 3600000).toISOString() });

  const log = (r, action, details = '') => {
    r.operational_logs ??= [];
    r.operational_logs.push({ log_id: `LOG-${++serial}`, staff_name: service.staff_name, at: new Date().toISOString(), action, details });
  };
  Object.assign(service, {
    staff_name: 'Administrator', notifications: [],
    packages: [{ package_id: 'nightly', label: 'Nightly stay \u2014 2 PM to noon' }, { package_id: 'promo', label: 'Late-night promo \u2014 7 PM to 5 AM' }],
    getOperationalLogs(id) { return [...(get(id).operational_logs || [])].reverse(); },
    retainPending(id, { follow_up_note }) { const r = get(id); allowed(r, ['Pending']); if (!follow_up_note?.trim()) fail('A verification failure or follow-up note is required.'); r.follow_up_note = follow_up_note.trim(); log(r, 'Retained Pending', r.follow_up_note); },
    stayWindow({ arrival, departure, nights = 1, package_id = 'nightly' }) {
      if (!['nightly', 'promo'].includes(package_id)) fail('Choose a valid package.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(arrival || '')) fail('Choose a check-in date.');
      const start = new Date(`${arrival}T12:00:00+08:00`); if (!Number.isFinite(start.getTime()) || window.AdminData.businessDate(start) !== arrival) fail('Choose a valid check-in date.');
      if (departure) nights = Math.round((new Date(`${departure}T12:00:00+08:00`) - start) / 86400000);
      nights = Number(nights); if (!Number.isInteger(nights) || nights < 1 || nights > 30) fail('Checkout must be 1-30 nights after arrival.');
      if (package_id === 'promo' && nights !== 1) fail('The late-night promo is one 10-hour package.');
      start.setUTCDate(start.getUTCDate() + nights);
      const endDate = start.toISOString().slice(0, 10);
      return { start: `${arrival}T${package_id === 'promo' ? '19' : '14'}:00:00+08:00`, end: `${endDate}T${package_id === 'promo' ? '05' : '12'}:00:00+08:00`, nights };
    },
    getRoomRate({ room_number, nights = 1, package_id = 'nightly' }) {
      const room = rooms.find(x => x.number === room_number); if (!room) fail('Choose a room.');
      const promo = room.promo_rate ?? (room.type === 'Standard Room' ? 899 : room.type === 'Standard Deluxe' ? 999 : 1200);
      const long = room.long_rate ?? (room.type === 'Standard Room' ? 1250 : room.type === 'Standard Deluxe' ? 1650 : 1750);
      return money(package_id === 'promo' ? promo : (Number(nights) >= 3 ? long : room.rate) * Number(nights));
    },
    quoteWalkIn(p) {
      const window = this.stayWindow(p), rm = rooms.find(x => x.number === p.room_number);
      if (!rm || !available(rm.number, window.start, window.end)) fail('Room is unavailable for this stay.');
      const extra = guestCharge(rm, p.adults, p.reservation_children || []);
      const items = [{ code: 'ROOM', description: `${p.package_id === 'promo' ? 'Late-night promo' : 'Nightly package'} \u2014 ${window.nights} night(s)`, amount: this.getRoomRate({ ...p, nights: window.nights }) }, { code: 'EXTRA_GUEST', description: 'Child \u2014 extra-person surcharge', amount: extra }];
      const seen = new Set();
      for (const entry of p.add_ons || []) {
        const item = addOns.find(a => a.code === entry.add_on_code && a.stock !== undefined), q = Number(entry.quantity);
        if (!item || item.active === false || seen.has(item.code) || !Number.isInteger(q) || q < 1 || q > item.stock) fail('Check add-on quantities against available inventory.');
        seen.add(item.code); items.push({ code: item.code, description: `${item.label} x ${q}`, quantity: q, amount: money(item.price * q) });
      }
      if (!discounts.some(d => d.discount_id === (p.discount_id || '')) || !['digital', 'physical'].includes(p.receipt_option || 'digital')) fail('Choose valid billing options.');
      return { window, folio_items: items, ...balance({ folio_items: items, discount_id: p.discount_id || '', receipt_option: p.receipt_option || 'digital', payments: [] }) };
    }
  });
  service.contracts.retainPending = { procedure: null, operation: 'record_pending_review_note' };
  service.contracts.getOperationalLogs = 'operational_logs';
  service.contracts.quoteWalkIn = ['fn_stay_window', 'fn_get_room_rate', 'fn_calculate_extra_guest_charge', 'fn_get_folio_balance'];
  service.contracts.createWalkInReservation = ['sp_create_reservation', 'sp_record_payment', 'sp_verify_payment', 'sp_confirm_reservation'];
  service.contracts.addInStayItems = 'sp_add_in_stay_item';
  service.addInStayItems = function (id, { add_ons }) {
    allowed(get(id), ['Checked-In']); const seen = new Set();
    if (!add_ons?.length) fail('Select at least one add-on.');
    for (const entry of add_ons) { const item = addOns.find(a => a.code === entry.add_on_code && a.stock !== undefined), q = Number(entry.quantity); if (!item || item.active === false || seen.has(item.code) || !Number.isInteger(q) || q < 1 || q > item.stock) fail('Check quantities against available stock.'); seen.add(item.code); }
    add_ons.forEach(entry => this.addInStayItem(id, entry));
  };
  const baseCreate = service.createWalkInReservation;
  service.createWalkInReservation = function (p) {
    const quote = this.quoteWalkIn(p), method = p.method || 'Cash Due at Check-In';
    if (!['Cash', 'QRPh', 'Card', 'Cash Due at Check-In'].includes(method)) fail('Choose a payment method.');
    if (method === 'Cash' && (!this.cashShiftOpen || !Number.isFinite(Number(p.amount_tendered)) || Number(p.amount_tendered) < quote.total)) fail('An open cash shift and sufficient tendered amount are required.');
    if (method === 'QRPh' && (!p.proof_url || !p.reference_number?.trim() || reservations.some(r => r.payments.some(x => x.reference_number === p.reference_number.trim())))) fail('Upload QRPh proof and enter a unique reference.');
    if (method === 'QRPh' && !p.payment_verified) fail('Confirm the QRPh proof and reference before confirming a walk-in.');
    if (method === 'Card' && (!p.gateway_reference?.trim() || p.gateway_result !== 'Approved')) fail('Card gateway must report Approved with a gateway reference.');
    const oldLength = guests.length, oldSerial = serial, stock = addOns.map(a => a.stock), notificationCount = this.notifications.length;
    let r;
    try {
      r = baseCreate.call(this, { ...p, nights: quote.window.nights });
      r.reservation_id = `CE-${++serial}`;
      r.start = quote.window.start; r.end = quote.window.end; r.package_id = p.package_id || 'nightly'; r.payment_mode = method;
      r.discount_id = p.discount_id || ''; r.applied_discount = structuredClone(discounts.find(d => d.discount_id === r.discount_id)); r.receipt_option = p.receipt_option || 'digital'; r.folio_items = quote.folio_items;
      r.issued_items = [];
      for (const entry of p.add_ons || []) { const item = addOns.find(a => a.code === entry.add_on_code); item.stock -= Number(entry.quantity); r.issued_items.push({ code: item.code, quantity: Number(entry.quantity) }); }
      if (method !== 'Cash Due at Check-In') {
        const payment = this.recordPayment(r.reservation_id, { method, amount: quote.total, amount_tendered: p.amount_tendered, proof_url: p.proof_url, reference_number: p.reference_number?.trim(), gateway_reference: p.gateway_reference?.trim(), gateway_result: p.gateway_result });
        if (!payment.verified) this.verifyPayment(r.reservation_id, payment.payment_id);
      }
      this.confirmReservation(r.reservation_id);
      log(r, 'Walk-in booking created', `Package: ${r.package_id}; payment: ${method}`);
      return r;
    } catch (error) { if (r) { const i = reservations.indexOf(r); if (i >= 0) reservations.splice(i, 1); } guests.splice(oldLength); serial = oldSerial; addOns.forEach((a, i) => { if (stock[i] !== undefined) a.stock = stock[i]; }); this.notifications.splice(notificationCount); throw error; }
  };

  service.createReservation = function (p) {
    if (p.source !== 'online') return this.createWalkInReservation(p);
    if (p.arrival < today) fail('Choose an arrival date today or later.');
    const quote = this.quoteWalkIn(p), method = p.method || 'Cash Due at Check-In';
    if (!['QRPh', 'Card', 'Cash Due at Check-In'].includes(method)) fail('Choose QRPh, Card or Pay at Property.');
    if (method === 'Card' && !p.proof_url) fail('Card payment is collected at the property until the payment gateway is connected.');
    if (p.proof_url && (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.proof_url) || p.proof_url.length > 1400000)) fail('Choose a PNG, JPEG or WebP payment image up to 1 MB.');
    if (method === 'QRPh' && (!p.proof_url || !p.reference_number?.trim())) fail('Upload your payment proof and enter its reference number.');
    if (p.reference_number && reservations.some(r => r.payments.some(payment => payment.reference_number === p.reference_number.trim()))) fail('This payment reference has already been submitted. Check your booking history before submitting again.');
    const r = baseCreate.call(this, { ...p, nights: quote.window.nights });
    Object.assign(r, { source: 'online', created_at: new Date().toISOString(), package_id: p.package_id || 'nightly', start: quote.window.start, end: quote.window.end, payment_mode: method, requested_payment_method: p.requested_payment_method || method, discount_id: p.discount_id || '', applied_discount: structuredClone(discounts.find(d => d.discount_id === (p.discount_id || ''))), receipt_option: p.receipt_option || 'digital', folio_items: quote.folio_items, special_notes: String(p.special_notes || '').trim().slice(0, 1000), proof_url: p.proof_url || '', reference_number: p.reference_number?.trim() || '', issued_items: [], reserved_add_ons: [] });
    const guest = this.getGuest(r.guest_id); Object.assign(guest, { address_line: String(p.new_guest?.address_line || guest.address_line || '').trim(), municipality: String(p.new_guest?.municipality || guest.municipality || '').trim() });
    for (const entry of p.add_ons || []) { const item = addOns.find(a => a.code === entry.add_on_code); item.stock -= entry.quantity; r.reserved_add_ons.push({ code: item.code, quantity: entry.quantity }); }
    if (p.proof_url) r.payments.push({ payment_id: 'PAY-' + (++serial), method, amount: quote.total, verified: false, proof_url: p.proof_url, reference_number: r.reference_number, created_at: r.created_at });
    log(r, 'Online booking received', 'Awaiting staff review.'); return r;
  };
  const releaseReserved = r => { for (const entry of r.reserved_add_ons || []) { const item = addOns.find(a => a.code === entry.code); if (item) item.stock += entry.quantity; } r.reserved_add_ons = []; };
  const cancelOnline = service.cancelReservation; service.cancelReservation = function (id) { const r = get(id); const result = cancelOnline.call(this, id); releaseReserved(r); return result; };
  const expireOnline = service.expireBookingHolds; service.expireBookingHolds = function () { const pending = reservations.filter(r => r.status === 'Pending'); const result = expireOnline.call(this); pending.filter(r => r.status === 'Cancelled').forEach(releaseReserved); return result; };
  const auditMethods = { verifyPayment: 'Payment verified', confirmReservation: 'Reservation confirmed', cancelReservation: 'Reservation cancelled', checkInGuest: 'Guest checked in', updateReservationGuests: 'Guest count updated', transferRoom: 'Room transferred', extendStay: 'Stay extended', addInStayItem: 'Inventory item issued', requestEarlyCheckout: 'Early checkout requested', recordCheckoutInspection: 'Inspection confirmed \u2014 forwarded to billing', recordPayment: 'Payment recorded', completeCheckout: 'Checkout completed', updateFolioOptions: 'Billing options updated' };
  for (const [method, label] of Object.entries(auditMethods)) {
    const original = service[method];
    service[method] = function (id, ...args) {
      const result = original.call(this, id, ...args), r = get(id);
      if (['updateReservationGuests', 'transferRoom', 'extendStay', 'addInStayItem'].includes(method)) r.inspection = null;
      log(r, label, JSON.stringify(args.map(p => typeof p === 'object' ? Object.fromEntries(Object.entries(p).filter(([key]) => !['proof_url', 'identification_reference'].includes(key))) : p)));
      if (method === 'confirmReservation') { r.confirmation_notified_at = new Date().toISOString(); this.notifications.push({ reservation_id: id, type: 'booking_confirmed', at: r.confirmation_notified_at, message: `Confirmation sent to ${this.getGuest(r.guest_id).full_name} queued.` }); }
      return result;
    };
  }
  reservations.forEach((r, i) => {
    r.package_id = 'nightly'; r.payment_mode = i % 3 === 0 ? 'Cash Due at Check-In' : r.payments.some(p => p.method === 'QRPh') ? 'QRPh' : 'Card';
    if (i % 4 === 1) r.source = 'walk_in';
    if (i >= 6 && ['Checked-In', 'To Be Reviewed'].includes(r.status)) r.status = 'Confirmed';
    r.operational_logs = [{ log_id: `SEED-${i}`, staff_name: i % 2 ? 'Front Desk \u2014 Maria' : 'Administrator', at: r.start, action: 'Booking received', details: `${r.source === 'walk_in' ? 'Walk-In' : 'Online'} reservation \u2014 nightly package` }];
    if (['Checked-In', 'To Be Reviewed'].includes(r.status)) { roomFor(r).state = 'Occupied'; r.issued_items = [...(r.reserved_add_ons || []), { code: 'TOWEL', quantity: 2 }, { code: 'TOILETRIES', quantity: 2 }]; }
  });
  reservations[0].payment_mode = 'QRPh';
  reservations[6].payment_mode = 'Cash Due at Check-In'; reservations[6].payments = [];
  reservations[12].payment_mode = 'Card'; reservations[12].payments = [{ payment_id: 'CE-CARD-REVIEW', method: 'Card', amount: roomFor(reservations[12]).rate, verified: false, gateway_reference: 'GATEWAY-CE-12', gateway_result: 'Approved' }];


  rooms.forEach(room => { room.state = ['103', '104'].includes(room.number) ? 'Occupied' : ['201', '202'].includes(room.number) ? 'For Cleaning' : room.number === '108' ? 'Out of Service' : 'Available'; });
  reservations[2].start = `${date(-1)}T14:00:00+08:00`; reservations[2].end = `${today}T12:00:00+08:00`;
  reservations[3].start = `${date(-1)}T14:00:00+08:00`;
  for (const [index, number] of [[4, '202'], [10, '201']]) { const r = reservations[index]; r.room_number = number; r.start = `${date(-1)}T14:00:00+08:00`; r.end = `${today}T12:00:00+08:00`; r.receipt_issued_at = r.end; r.actual_checkout_at = r.end; r.folio_items = [{ code: 'ROOM', description: 'Nightly room stay', amount: rooms.find(room => room.number === number).rate }]; r.payments.forEach(p => p.amount = rooms.find(room => room.number === number).rate); }
  reservations[2].folio_items.push({ code: 'EXTRA_BED', description: 'Extra bed', amount: 350 }, { code: 'EXTENSION', description: 'One-hour stay extension', amount: 150 });
  reservations.forEach(r => { r.applied_discount = structuredClone(discounts.find(d => d.discount_id === r.discount_id)); });
  reservations.forEach((r, i) => r.payments.forEach(p => { p.created_at = r.status === 'Completed' ? r.end : `${today}T09:00:00+08:00`; if (p.verified) { p.method = ['Cash', 'QRPh', 'Card'][i % 3]; p.gateway_result = 'Approved'; p.verified_at = p.created_at; } }));
  const data = window.AdminData;
  if (data) {
    data.bind('reservations', { reservations, rooms, guests, addOns, discounts }); serial = Math.max(serial, ...reservations.map(r => Number(r.reservation_id.split('-').pop()) || 0)) + 1;
    const mutations = ['createWalkInReservation', 'createReservation', 'updateFolioOptions', 'expireBookingHolds', 'verifyPayment', 'confirmReservation', 'cancelReservation', 'checkInGuest', 'updateReservationGuests', 'transferRoom', 'extendStay', 'addInStayItem', 'addInStayItems', 'requestEarlyCheckout', 'recordCheckoutInspection', 'recordPayment', 'completeCheckout', 'retainPending'];
    data.wrap(service, mutations, (method, args) => {
      const r = reservations.find(r => r.reservation_id === args[0]); if (method === 'verifyPayment') { const p = r.payments.find(p => p.payment_id === args[1]); p.verified_at ??= new Date().toISOString(); } if (method === 'recordPayment') { const p = r.payments.at(-1); p.created_at = new Date().toISOString(); const actorId = window.CashAuditService?.getContext().actor.user_id, shift = data.modules.cash?.shifts.find(s => s.user_id === actorId && s.status === 'open'); if (shift) p.shift_id = shift.shift_id; if (p.verified) p.verified_at = p.created_at; } if (method === 'completeCheckout') r.actual_checkout_at = new Date().toISOString();
      if (['checkInGuest', 'addInStayItem', 'createWalkInReservation', 'createReservation', 'cancelReservation', 'expireBookingHolds'].includes(method)) { const inv = data.modules.inventory; if (inv) for (const addon of addOns) { const item = inv.items.find(i => i.add_on_code === addon.code); if (item && item.current_stock !== addon.stock) { const delta = addon.stock - item.current_stock; item.current_stock = addon.stock; inv.movements.push({ movement_id: 'ISS-' + Date.now() + '-' + item.item_id, item_id: item.item_id, item_name: item.item_name, category: item.category, unit: item.unit, movement_type: method === 'checkInGuest' ? 'check_in_issue' : 'add_on_deduction', quantity_change: delta, balance_after: item.current_stock, created_at: new Date().toISOString(), supplier_name: '', notes: 'Guest supplies issued', reference: r?.reservation_id || 'Walk-in booking', operation_key: 'OP-' + today.replaceAll('-', '') + '-' + crypto.randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase(), staff_name: 'Front Desk Staff' }); } } }
    });
  }
  window.ReservationsService = service;
})();

(() => {
  const initialize = () => {
    'use strict';
    const root = document.querySelector('[data-reservations-app]'); if (!root) return;
    const S = window.ReservationsService, $ = s => root.querySelector(s);
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const peso = n => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(n);
    const dt = v => v ? window.AdminUX.dateTime(v) : '—';
    const dateOnly = v => new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric' }).format(new Date(v));
    const status = s => `<span class="rb-status ${esc(s.toLowerCase().replaceAll(' ', '-'))}">${esc(window.AdminData.statusLabel(s))}</span>`;
    const button = (action, label, secondary = false) => `<button type="button" class="rb-button${secondary ? ' secondary' : ''}" data-action="${action}">${label}</button>`;
    const options = (list, value) => list.map(([v, label]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(label)}</option>`).join('');
    const field = (label, name, type = 'text', value = '', attrs = '') => `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
    const select = (label, name, items, value = '', attrs = '') => `<label>${label}<select name="${name}" ${attrs}>${options(items, value)}</select></label>`;
    const check = (label, name, checked = true) => `<label class="rb-check"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''}>${label}</label>`;
    const idFields = g => field('Identification type', 'identification_type', 'text', g?.identification_type || '', 'required maxlength="60"') + field('Identification reference', 'identification_reference', 'text', g?.identification_reference || '', 'required maxlength="100"');
    let paymentReturn = null;
    let segment = 'all', selected = S.getReservations()[2].reservation_id, page = 1, pageSize = 10, workflow = '', paymentMethod = 'Cash', proofUrl = '', opener = null, dialogBooking = null;
    const dialog = $('#rb-dialog'), form = $('#rb-workflow');
    const reservation = () => S.getReservation(selected), room = r => S.rooms.find(x => x.number === r.room_number);
    const notice = message => { $('#rb-notice').textContent = message; };
    const error = message => { $('#rb-form-error').textContent = message; };
    const filters = () => Object.fromEntries(new FormData($('#rb-filters')));
    const children = value => value.trim() ? value.split(',').map(v => { if (!v.trim()) throw new Error('Enter child ages separated by commas.'); return Number(v.trim()); }) : [];
    const childFields = r => field('Adults', 'adults', 'number', r?.adults || 2, 'required min="1" max="5" step="1"') + field('Child ages (comma separated)', 'reservation_children', 'text', r?.reservation_children?.join(', ') || '', 'placeholder="e.g. 4, 9"');
    function actions(r) {
      if (r.status === 'Pending') return button('verify', 'Confirm Payment') + button('cancel', 'Cancel Reservation', true);
      if (r.status === 'Confirmed') return button('checkin', 'Check In Guest') + button('payment', 'Record Payment', true) + button('cancel', 'Cancel Reservation', true);
      if (r.status === 'Checked-In') return button('updates', 'In-Stay Updates') + button('early', 'Request Early Checkout', true) + button('payment', 'Record Payment', true) + button('inspection', 'Check Out Guest');
      if (r.status === 'To Be Reviewed') return button('inspection', 'Early Checkout Review &amp; Inspection', true) + button('payment', 'Record Payment', true) + button('checkout', 'Complete Checkout');
      return `<div class="rb-receipt"><strong>${r.receipt_number ? esc(r.receipt_number) : 'No receipt issued'}</strong><br>${r.receipt_issued_at ? 'Issued ' + dt(r.receipt_issued_at) : 'This reservation was cancelled before receipt issuance.'}</div>`;
    }
    function spotlight() {
      const r = reservation(), g = S.getGuest(r.guest_id), rm = room(r), b = S.getFolioBalance(selected), locked = ['Completed', 'Cancelled'].includes(r.status);
      $('#rb-folio-meta').innerHTML = `<span class="rb-status">${esc(r.reservation_id)}</span><span class="rb-status rb-source">${r.source === 'walk_in' ? 'Walk-In' : 'Online'}</span>${status(r.status)}`;
      $('#rb-spotlight').innerHTML = `<aside class="rb-guest"><p class="admin-card-kicker">SELECTED GUEST</p><div class="rb-avatar" aria-hidden="true">${esc(g.full_name.split(' ').map(w => w[0]).slice(0, 2).join(''))}</div><h2>${esc(g.full_name)}</h2><span class="rb-muted">${esc(g.guest_id)}</span><dl>${[['Phone number', g.phone], ['Email address', g.email], ['Government ID', g.identification_type], ['ID reference', g.identification_reference]].map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value || 'Not provided')}</dd></div>`).join('')}</dl><div class="rb-stay"><div><span>STAY WINDOW</span>${dt(r.start)}<br>to ${dt(r.end)}</div><div><span>GUESTS &amp; CAPACITY</span>${r.adults} adults, ${r.reservation_children.length} children<br>Maximum ${rm.max_occupancy} guests</div></div></aside>
      <div class="rb-booking"><div class="rb-compact-room"><img src="${rm.photos[0]}" alt="${esc(rm.type)}" width="72" height="72"><div><h3>Room ${rm.number} &middot; ${esc(rm.type)}</h3><div class="rb-facilities">${rm.facilities.map(f => `<span>${esc(f)}</span>`).join('')}</div></div></div>${r.status === 'To Be Reviewed' ? '<div class="rb-early-banner">Checkout review requires inspection and settlement.</div>' : ''}
      <div class="rb-folio" data-function="fn_get_folio_balance"><div class="rb-ledger-heading"><h3>Running Bill &amp; Itemized Guest Bill</h3>${r.status === 'Checked-In' ? button('addon', '+ Add Item', true) : ''}</div>${r.folio_items.map(item => `<div class="rb-folio-line"><span>${esc(item.description)}</span><strong>${peso(item.amount)}</strong></div>`).join('')}
      <div class="rb-folio-options" data-procedure="sp_update_folio_options">${select('Discount', 'discount_id', S.discount_types.map(d => [d.discount_id, d.label]), r.discount_id, locked ? 'disabled' : '')}<fieldset class="rb-receipt-toggle" ${locked ? 'disabled' : ''}><legend>Receipt option</legend>${['digital', 'physical'].map(value => `<label><input type="radio" name="receipt_option" value="${value}" ${r.receipt_option === value ? 'checked' : ''}>${value === 'digital' ? 'Digital &mdash; &#8369;0.00' : 'Physical &mdash; +3.5%'}</label>`).join('')}</fieldset></div><p class="rb-form-help">${locked ? 'This folio is closed.' : 'One discount per folio. Discount and receipt changes save automatically.'}</p>
      ${[['Subtotal', b.subtotal], ['Discount', -b.discount], ['Receipt fee', b.receipt_fee], ['Total', b.total], ['Verified payments', b.verified_payments]].map(([label, value]) => `<div class="rb-folio-line"><span>${label}</span><strong>${peso(value)}</strong></div>`).join('')}<div class="rb-folio-line rb-folio-total"><span>Remaining balance</span><strong>${peso(b.remaining_balance)}</strong></div></div>
      <div class="rb-payment-history"><h3>Verified Payments</h3>${r.payments.filter(p => p.verified).map(p => `<div class="rb-folio-line"><span>${esc(p.method)} &mdash; ${esc(p.reference_number || p.gateway_reference || p.payment_id)}</span><strong>${peso(p.amount)}</strong></div>`).join('') || '<p class="rb-form-help">No verified payments.</p>'}</div></div>`;
      $('#rb-folio-footer').innerHTML = `<div class="rb-folio-secondary"><button type="button" class="rb-button secondary" data-folio-close>Close</button>${['Pending', 'Confirmed'].includes(r.status) ? button('cancel', 'Cancel Reservation', true) : ''}${button('logs', 'Activity Log', true)}</div><div class="rb-folio-primary">${actions(r).replace(button('cancel', 'Cancel Reservation', true), '')}</div>`;
    }
    const pendingProof = r => !['Cancelled', 'Completed'].includes(r.status) && (r.payments.some(p => !p.verified) || r.status === 'Pending' && Boolean(r.proof_url));
    const isArrival = r => r.start.slice(0, 10) === S.today && ['Pending', 'Confirmed'].includes(r.status);
    const segments = [['all', 'All Bookings', () => true], ['arrivals', 'Arrivals Today', isArrival], ['inhouse', 'Checked-In', r => r.status === 'Checked-In'], ['payments', 'Pending Payment', pendingProof], ['confirmed', 'Confirmed', r => r.status === 'Confirmed'], ['completed', 'Checked-Out', r => r.status === 'Completed']];
    function summary() {
      const records = S.getReservations();
      $('#rb-kpis').innerHTML = [['Arrivals Today', records.filter(isArrival).length, 'Expected from 2:00 PM'], ['In-House Stays', records.filter(r => r.status === 'Checked-In').length, 'Currently occupied rooms'], ['Departures Today', records.filter(r => ['Checked-In', 'To Be Reviewed'].includes(r.status) && r.end.slice(0, 10) === S.today).length, '12:00 PM standard checkout'], ['Pending Payment Verification', records.filter(pendingProof).length, 'Requires front desk review']].map(([label, count, caption], i) => `<div class="col-12 col-sm-6 col-xl-3"><article class="bento-card rb-kpi ${i === 0 ? 'is-highlighted' : ''}"><h2>${label}</h2><strong>${count}</strong><p>${caption}</p></article></div>`).join('');
      $('#rb-segments').innerHTML = segments.map(([key, label, predicate]) => `<button type="button" data-segment="${key}" class="rb-segment ${segment === key ? 'is-active' : ''}" aria-pressed="${segment === key}">${label}<span class="rb-segment-count">${records.filter(predicate).length}</span></button>`).join('');
    }
    function render() {
      spotlight(); summary(); let rows;
      try { const f = filters(); rows = S.getReservations({ ...f, date_from: '', date_to: '' }).filter(segments.find(([key]) => key === segment)[2]).filter(r => (!f.date_from || r.start.slice(0, 10) >= f.date_from) && (!f.date_to || r.end.slice(0, 10) <= f.date_to)); if (f.date_from && f.date_to && f.date_from > f.date_to) throw Error('Check-Out To must be on or after Check-In From.'); $('#rb-filters [name=date_to]').setCustomValidity(''); } catch (e) { notice(e.message); rows = []; }
      const pages = Math.max(1, Math.ceil(rows.length / pageSize)); page = Math.min(page, pages);
      $('#rb-count').textContent = `${rows.length} reservation${rows.length === 1 ? '' : 's'}`;
      $('#rb-rows').innerHTML = rows.slice((page - 1) * pageSize, page * pageSize).map(r => { const g = S.getGuest(r.guest_id), rm = room(r), b = S.getFolioBalance(r.reservation_id), nights = Math.max(1, Math.round((new Date(r.end) - new Date(r.start)) / 86400000)), quick = pendingProof(r) || r.status === 'Pending' ? ['verify', 'Confirm Payment'] : r.status === 'Confirmed' && r.start.slice(0, 10) <= S.today ? ['checkin', 'Check In Guest'] : r.status === 'Checked-In' ? ['inspection', 'Check Out Guest'] : r.status === 'To Be Reviewed' ? ['checkout', 'Check Out Guest'] : null; return `<tr data-reservation-id="${r.reservation_id}" class="${r.reservation_id === selected ? 'is-selected' : ''}" aria-selected="${r.reservation_id === selected}"><td><div class="rb-room-cell"><img src="${rm.photos[0]}" alt="" loading="lazy"><div><strong>Room ${rm.number}</strong><small>${esc(rm.type)}</small></div></div></td><td><div class="rb-booking-reference"><strong>${r.reservation_id}</strong><span class="rb-status rb-source">${r.source === 'walk_in' ? 'Walk-In' : 'Online'}</span></div><small class="rb-guest-name">${esc(g.full_name)}</small></td><td>${dateOnly(r.start)} &ndash; ${dateOnly(r.end)}, ${new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', year: 'numeric' }).format(new Date(r.end))}<small>${r.package_id === 'promo' ? '10-hour stay' : `${nights} ${nights === 1 ? 'night' : 'nights'}`}<br>${new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit' }).format(new Date(r.start))} arrival</small></td><td><strong>${peso(b.total)}</strong><small class="${b.remaining_balance > 0 ? 'rb-balance-due' : 'rb-balance-settled'}">${b.remaining_balance > 0 ? `${peso(b.remaining_balance)} remaining` : 'Settled'}</small></td><td>${status(b.remaining_balance === 0 ? 'Paid' : b.verified_payments ? 'Partial' : 'Unpaid')}</td><td>${status(r.status)}</td><td><div class="rb-row-actions"><button type="button" class="rb-button secondary" data-select="${r.reservation_id}" aria-label="Open guest bill ${r.reservation_id} for ${esc(g.full_name)}">Guest Bill & Stay</button>${quick ? `<button type="button" class="rb-button" data-quick="${quick[0]}" data-booking="${r.reservation_id}">${quick[1]}</button>` : ''}</div></td></tr>`; }).join('') || '<tr><td colspan="7" class="rb-empty">No reservations match these filters. Try a wider date range or reset the filters.</td></tr>';
      $('#rb-showing').textContent = `Showing ${rows.length ? (page - 1) * pageSize + 1 : 0}?${Math.min(page * pageSize, rows.length)} of ${rows.length} reservations`;
      $('#rb-page-label').textContent = `Page ${page} of ${pages}`;
      $('[data-action=previous]').disabled = page === 1; $('[data-action=next]').disabled = page === pages;
    }
    function close() { paymentReturn = null; dialog.close(); opener?.focus(); }
    function setDialog(title, html, submit = 'Save', disabled = false) {
      $('#rb-dialog-title').textContent = title; $('#rb-dialog-body').innerHTML = html; $('#rb-submit').textContent = submit; $('#rb-submit').disabled = disabled; $('#rb-submit').hidden = false; error('');
    }
    const session = html => `<div class="rb-session" id="rb-live-session" aria-live="polite">${html}</div>`;
    const inspectionFields = r => check('Room key returned', 'key_returned', r.inspection?.key_returned ?? true) + check('Towels accounted for', 'towels_checked', r.inspection?.towels_checked ?? true) + check('Amenities checked', 'amenities_checked', r.inspection?.amenities_checked ?? true) + check('Issued items accounted for', 'issued_items_checked', r.inspection?.issued_items_checked ?? true) + `<label>Missing items \u2014 inspection notes<textarea name="missing_items_notes" rows="3" maxlength="1000">${esc(r.inspection?.missing_items_notes || '')}</textarea></label>` + session(`Issued items: ${(r.issued_items || []).map(i => esc(S.add_ons.find(a => a.code === i.code)?.label || i.code) + ' x ' + i.quantity).join(', ') || 'None recorded'}<br>Inspection charge: &#8369;0.00. Other missing items are logged without a charge.`);
    function gate(r) { const b = S.getFolioBalance(r.reservation_id); return `<ul class="rb-checklist"><li class="${r.inspection ? 'is-valid' : ''}">${r.inspection ? 'Ready' : 'Required'}: checkout inspection recorded</li><li class="${b.remaining_balance === 0 ? 'is-valid' : ''}">${b.remaining_balance === 0 ? 'Ready' : 'Required'}: verified remaining balance ${peso(b.remaining_balance)}</li></ul>`; }
    function open(action) {
      $('#rb-folio-dialog').close(); workflow = action; dialogBooking = selected; opener = document.activeElement; form.reset(); dialog.classList.toggle('rb-drawer', action === 'verify'); const r = reservation(), g = S.getGuest(r.guest_id), b = S.getFolioBalance(selected); proofUrl = '';
      const procedure = { walkin: 'sp_create_reservation', verify: 'sp_verify_payment', checkin: 'sp_check_in_guest', guests: 'sp_update_reservation_guests', transfer: 'sp_transfer_room', extension: 'sp_extend_stay', addon: 'sp_add_in_stay_item', early: 'sp_request_early_checkout', inspection: 'sp_record_checkout_inspection', payment: 'sp_record_payment', checkout: 'sp_complete_checkout', cancel: 'sp_cancel_reservation', expire: 'sp_expire_booking_holds' };
      form.dataset.procedure = procedure[action] || '';
      if (action === 'walkin') {
        setDialog('Front-Desk Walk-In Reservation', `<input type="hidden" name="source" value="walk_in"><div id="rb-walkin-guest"></div><h3 class="rb-form-section-title">Stay & Policy Validation</h3><div class="rb-form-grid">${select('Package', 'package_id', S.packages.map(p => [p.package_id, p.label]), 'nightly', 'required')}${field('Check-in date', 'arrival', 'date', S.today, `required min="${S.today}"`)}${field('Check-out date', 'departure', 'date', '', 'required')}${field('Package nights', 'nights', 'number', 1, 'required min="1" max="30" step="1"')}<div>${select('Available room', 'room_number', [], '', 'required')}<span id="rb-room-capacity" class="rb-room-capacity"></span></div>${childFields(null)}</div><div class="rb-policy-grid" id="rb-policy-checks" aria-live="polite"></div><h3 class="rb-form-section-title">Billing Options & Payment</h3><div class="rb-addon-picker">${addOnCards(S.add_ons.filter(a => a.stock !== undefined))}</div><div class="rb-form-grid">${select('Single discount', 'discount_id', S.discount_types.map(d => [d.discount_id, d.label]))}${select('Receipt preference', 'receipt_option', [['digital', 'Digital \u2014 \u20b10.00'], ['physical', 'Physical \u2014 +3.5%']])}${select('Process selected payment', 'method', [['Cash Due at Check-In', 'Cash Due at Check-In'], ['Cash', 'Cash'], ['QRPh', 'QRPh'], ['Card', 'Card']], 'Cash Due at Check-In')}</div><input type="hidden" name="amount" value="0"><div id="rb-payment-fields"></div>${session('Choose a room for live pricing.')}`, 'Create, Confirm & Notify');
        $('#rb-walkin-guest').append($('#rb-walkin-guest-template').content.cloneNode(true));
        filterGuests(); setGuestMode(); syncDeparture(); paymentMethod = 'Cash Due at Check-In'; paymentFields(); updateRooms();
      } else if (action === 'verify') {
        const pending = r.payments.filter(p => !p.verified), cashDue = r.payment_mode === 'Cash Due at Check-In';
        setDialog('Reservation Confirmation \u2014 Pending Review', `<div class="rb-session"><strong>${esc(r.reservation_id)} \u2014 ${esc(g.full_name)}</strong><br>Room ${r.room_number} \u2014 ${esc(r.package_id === 'promo' ? 'Late-night promo' : 'Nightly package')}<br>${dt(r.start)} to ${dt(r.end)}<br>Running bill ${peso(b.total)} \u2014 verified ${peso(b.verified_payments)}<br>Payment mode: ${esc(r.requested_payment_method === 'Card' && !r.payments.length ? 'Card at property' : r.payment_mode || 'Not recorded')}</div>${cashDue ? '<p class="rb-form-help">Cash is allowed to remain due at check-in. Settle the balance before recording actual check-in.</p>' : ''}${pending.map(p => `<article class="rb-payment-review"><h3>${esc(p.method)} \u2014 ${peso(p.amount)}</h3>${(p.method === 'QRPh' || p.proof_url) ? `${p.proof_url ? `<img class="rb-proof" src="${esc(p.proof_url)}" alt="QRPh proof">` : '<p>No proof uploaded.</p>'}${field('Reference number', 'reference_number', 'text', p.reference_number, 'required maxlength="100"')}` : `<p>Gateway result: ${esc(p.gateway_result || 'Not reported')}<br>Gateway reference: ${esc(p.gateway_reference || 'Not recorded')}</p>`}<button type="button" class="rb-button" data-verify-payment="${esc(p.payment_id)}" data-procedure="sp_verify_payment">Confirm ${esc(p.method)} Payment</button></article>`).join('')}${!pending.length ? `<p class="rb-form-help">${b.remaining_balance === 0 ? 'All required payments verified.' : cashDue ? 'Cash balance deferred to check-in.' : 'Required payment has not been verified.'}</p>` : ''}<label>Verification failure \u2014 follow-up note<textarea name="follow_up_note" rows="3" maxlength="1000" placeholder="Required when retaining Pending">${esc(r.follow_up_note || '')}</textarea></label>${r.status === 'Pending' ? button('retain', 'Retain Pending (Verification Failed)', true) : ''}${b.remaining_balance > 0 && !cashDue ? button('payment', 'Record Payment', true) : ''}`, 'Mark Confirmed & Notify Customer', r.status !== 'Pending' || (!cashDue && b.remaining_balance !== 0) || pending.length > 0);
        if (r.status !== 'Pending') { $('#rb-submit').hidden = true; if (r.inspection) $('#rb-dialog-body').insertAdjacentHTML('beforeend', button('checkout', 'Return to Billing & Receipts', true)); else if (r.status === 'Confirmed') $('#rb-dialog-body').insertAdjacentHTML('beforeend', button('checkin', 'Return to Check-In', true)); }
      } else if (action === 'checkin') {
        const ready = room(r).state === 'Available' && S.checkRoomAvailability({ room_number: r.room_number, start: r.start, end: r.end, reservation_id: selected }), count = r.adults + r.reservation_children.length;
        setDialog('Check-In Confirmation', `<ul class="rb-checklist"><li class="${r.status === 'Confirmed' ? 'is-valid' : ''}">Confirmed Reservation: ${esc(r.status)}</li><li id="rb-id-ready">Government ID: complete both fields</li><li class="${ready ? 'is-valid' : ''}">Room Readiness: ${esc(room(r).state)}</li><li class="${b.remaining_balance === 0 ? 'is-valid' : ''}">Required Payments: ${peso(b.remaining_balance)} due</li></ul><div class="rb-form-grid">${idFields(g)}</div>${b.remaining_balance > 0 ? button('settle-checkin', 'Quick Settle Balance', true) : ''}<div class="rb-session">Complimentary amenities issued: ${count} bath towels and ${count} toiletries kits.<br>${['TOWEL', 'FREE_TOILETRIES'].map(code => { const item = S.add_ons.find(a => a.code === code); return `${esc(item.label)} stock: ${item.stock} to ${item.stock - count}`; }).join('<br>')}</div>${r.package_id === 'promo' ? check('Send Late-Night Promo Reminder', 'send_promo_reminder', true) : ''}<p class="rb-form-help">Staff: ${esc(S.staff_name)}. Actual check-in time and inventory deductions will be recorded.</p>`, 'Record Actual Check-In', r.status !== 'Confirmed' || !ready || b.remaining_balance !== 0);
      } else if (action === 'guests') {
        setDialog('Update guest count', `<p class="rb-form-help">Room ${r.room_number} accommodates up to ${room(r).max_occupancy} guests, including children. Tariff: &#8369;300 per chargeable guest above two; children under 7 stay free.</p><div class="rb-form-grid">${childFields(r)}</div>${session('')}`, 'Update Guests');
      } else if (action === 'transfer') {
        const targets = S.rooms.filter(x => x.number !== r.room_number && S.checkRoomAvailability({ room_number: x.number, start: r.start, end: r.end, reservation_id: selected }));
        setDialog('Room transfer', `<div class="rb-form-grid">${select('Available target room', 'room_number', targets.map(x => [x.number, `${x.number} — ${x.type} — max ${x.max_occupancy}`]), '', 'required')}<label>Transfer reason<textarea name="transfer_reason" required maxlength="500" rows="3"></textarea></label></div>${session('')}<p class="rb-form-help">Upgrade differences only. The previous room will reset to For Cleaning.</p>`, 'Transfer Room', !targets.length);
      } else if (action === 'extension') {
        setDialog('A little longer', `${field('Extension hours', 'hours', 'number', 1, 'required min="1" max="24" step="1"')}${session('')}<p class="rb-form-help">&#8369;150 per hour. Availability is checked against the next blocking reservation; the next confirmed stay takes priority.</p>`, 'Extend Stay');
      } else if (action === 'addon') {
        setDialog('In-stay add-ons', `<div class="rb-addon-picker" id="rb-instay-items">${addOnCards(S.add_ons.filter(a => a.stock !== undefined))}</div>${session('Select an item to calculate the folio charge.')}`, 'Add to Guest Bill');
      } else if (action === 'inspection') {
        setDialog(r.status === 'To Be Reviewed' ? 'Early checkout review & inspection' : 'Inspection & checkout', `<p class="rb-form-help">${esc(r.reservation_id)} \u2014 Room ${r.room_number}. ${r.early_checkout_requested_at ? 'Early checkout requested ' + dt(r.early_checkout_requested_at) + '.' : ''}</p>${inspectionFields(r)}${gate(r)}`, 'Confirm Inspection & Forward to Billing');
      } else if (action === 'early') {
        setDialog('Request early checkout', `<p>Move ${esc(r.reservation_id)} to <strong>To Be Reviewed</strong> for a front-desk inspection.</p><p class="rb-form-help">Existing charges remain on the folio. Inspect the room and settle the balance before completing checkout.</p>`, 'Request Early Checkout');
      } else if (action === 'payment') {
        paymentReturn = r.inspection ? 'checkout' : paymentReturn; paymentMethod = 'Cash'; setDialog('Record a payment', `<p class="rb-form-help">${esc(r.reservation_id)} \u2014 Remaining verified balance <strong>${peso(b.remaining_balance)}</strong></p><div class="rb-payment-tabs d-flex flex-wrap" role="group" aria-label="Payment method">${['Cash', 'QRPh', 'Card'].map(m => `<button type="button" class="rb-button secondary" data-payment-method="${m}" aria-pressed="${m === paymentMethod}">${m}</button>`).join('')}</div><input type="hidden" name="method" value="Cash">${field('Payment amount', 'amount', 'number', b.remaining_balance, `required min="0.01" max="${b.remaining_balance}" step="0.01"`)}<div id="rb-payment-fields"></div>${session('')}`, 'Record Payment', b.remaining_balance === 0); paymentFields();
      } else if (action === 'checkout') {
        setDialog('Billing & Receipts \u2014 Settlement', `<p class="rb-form-help">${esc(r.reservation_id)} \u2014 ${esc(g.full_name)}. A receipt will be generated and Room ${r.room_number} marked For Cleaning.</p><div class="rb-session">Running bill ${peso(b.total)}<br>Verified payments ${peso(b.verified_payments)}<br><strong>Remaining ${peso(b.remaining_balance)}</strong></div>${gate(r)}${r.payments.some(p => !p.verified) ? button('verify', 'Confirm Pending Payment', true) : ''}${!r.inspection ? button('inspection', 'Record Inspection', true) : ''}${b.remaining_balance > 0 ? button('payment', 'Record Payment', true) : ''}`, 'Complete Checkout', !r.inspection || b.remaining_balance !== 0);
      } else if (action === 'logs') {
        dialog.classList.add('rb-drawer'); setDialog('Activity Log', `<p class="rb-form-help">${esc(r.reservation_id)} \u2014 approved changes and review history</p><div class="rb-log-list">${S.getOperationalLogs(selected).map(entry => `<article><strong>${esc(entry.action)}</strong><p>${esc(entry.details)}</p><small>${esc(entry.staff_name)} \u2014 ${dt(entry.at)}</small></article>`).join('')}</div>`, 'Done'); $('#rb-submit').hidden = true;
      } else if (action === 'cancel') {
        setDialog('Cancel reservation', `<p>Cancel <strong>${esc(r.reservation_id)}</strong> for ${esc(g.full_name)}?</p><p class="rb-form-help">${b.verified_payments > 0 ? 'Verified payments remain recorded. Any refund requires a separate back-office process.' : 'The booking hold will be released.'}</p>`, 'Cancel Reservation');
      } else if (action === 'expire') {
        setDialog('Clear Expired Holds', `<p>Release Pending reservations whose booking holds have expired.</p><p class="rb-form-help">Active holds and confirmed bookings remain in the queue.</p>`, 'Clear Expired Holds');
      }
      if (action === 'walkin') {
        const body = $('#rb-dialog-body'), nodes = [...body.children], headings = nodes.filter(node => node.matches('h3.rb-form-section-title'));
        const stay = nodes.indexOf(headings[0]), payment = nodes.indexOf(headings[1]);
        const review = document.createElement('div'); review.className = 'admin-action-summary'; review.setAttribute('aria-live', 'polite'); nodes.push(review);
        window.AdminUX.guide(body, form, ['Guest Info', 'Room & Stay', 'Payment & Confirm'], [nodes.slice(0, stay), nodes.slice(stay, payment), nodes.slice(payment)], $('#rb-submit'), () => {
          const fields = form.elements, name = fields.guest_mode.value === 'new' ? [fields.first_name.value, fields.last_name.value].filter(Boolean).join(' ') : (S.getGuest(fields.guest_id.value)?.full_name || 'Selected guest');
          review.textContent = `${name || 'Guest details'}, Room ${fields.room_number.value || 'not selected'}, ${dateOnly(fields.arrival.value)} to ${dateOnly(fields.departure.value)}. Review these details and the live bill before creating this booking.`;
        });
      }
      if (action !== 'walkin' && !$('#rb-dialog-body .admin-action-context')) $('#rb-dialog-body').insertAdjacentHTML('afterbegin', `<p class="admin-action-context">${esc(g.full_name)} &mdash; Room ${esc(r.room_number)} &mdash; ${esc(r.reservation_id)}${r.special_notes ? `<br>Guest requests: ${esc(r.special_notes)}` : ''}</p>`);
      if (!dialog.open) dialog.showModal(); live();
    }
    function addOnCards(items) {
      return items.map(item => {
        const card = $('#rb-addon-card-template').content.firstElementChild.cloneNode(true);
        card.dataset.itemCode = item.code; card.querySelector('[data-item-name]').textContent = item.label;
        const price = card.querySelector('[data-item-price]'); price.textContent = item.price === 0 ? 'Free' : peso(item.price); price.classList.toggle('rb-free-tag', item.price === 0);
        const input = card.querySelector('[data-add-on]'); input.name = `addon_${item.code}`; input.dataset.addOn = item.code; input.value = 0;
        card.querySelector('[role=group]').setAttribute('aria-label', `${item.label} quantity`);
        card.querySelector('output').setAttribute('aria-label', `${item.label} quantity`);
        card.querySelectorAll('[data-step]').forEach(button => button.setAttribute('aria-label', `${button.dataset.step === '1' ? 'Add' : 'Remove'} ${item.label}`));
        updateAddOnCard(card, item); return card.outerHTML;
      }).join('');
    }
    function updateAddOnCard(card, item) {
      const input = card.querySelector('[data-add-on]'), q = Math.min(item.stock, Math.max(0, Math.trunc(Number(input.value) || 0)));
      input.value = q; card.querySelector('output').textContent = q;
      card.classList.toggle('is-selected', q > 0); card.classList.toggle('is-unavailable', item.stock === 0); card.setAttribute('aria-disabled', String(item.stock === 0));
      card.querySelector('[data-step="-1"]').disabled = q === 0; card.querySelector('[data-step="1"]').disabled = q === item.stock;
      const remaining = item.stock - q, pill = card.querySelector('[data-stock-label]');
      pill.textContent = remaining === 0 ? 'Out of stock' : remaining <= 5 ? `${remaining} left` : `${remaining} in stock`;
      pill.className = `rb-stock-pill ${remaining === 0 ? 'is-empty' : remaining <= 5 ? 'is-low' : 'is-normal'}`;
      pill.title = `${item.stock} available before selection; ${remaining} remaining after selection`;
    }
    function selectedAddOns() { return [...form.querySelectorAll('[data-add-on]')].filter(input => Number(input.value) > 0).map(input => ({ add_on_code: input.dataset.addOn, quantity: Number(input.value) })); }
    function policyStrip() {
      const f = form.elements, rm = S.rooms.find(r => r.number === f.room_number.value); let available = false, capacity = 'Select a room', capacityValid = false, surcharge = 'Enter valid ages', childValid = false;
      if (rm) {
        try { const w = S.stayWindow({ arrival: f.arrival.value, departure: f.departure.value, package_id: f.package_id.value }); available = S.checkRoomAvailability({ room_number: rm.number, ...w }); } catch (e) { }
        try { const ages = children(f.reservation_children.value), adults = Number(f.adults.value); capacityValid = Number.isInteger(adults) && adults >= 1 && adults + ages.length <= rm.max_occupancy; capacity = capacityValid ? `Within ${rm.max_occupancy} guests` : `Exceeds max (${rm.max_occupancy})`; const charge = S.calculateExtraGuestCharge({ room_number: rm.number, adults, reservation_children: ages }); childValid = true; surcharge = charge === 0 ? `${peso(0)} (Free)` : peso(charge); } catch (e) { if (capacityValid) surcharge = 'Check child ages'; }
      }
      $('#rb-room-capacity').textContent = rm ? `Max ${rm.max_occupancy} guests` : '';
      $('#rb-policy-checks').innerHTML = [['ROOM AVAILABILITY', available ? 'Available' : 'Unavailable', available], ['CAPACITY', capacity, capacityValid], ['CHILD SURCHARGE', surcharge, childValid]].map(([label, value, valid]) => `<div class="rb-policy-card ${valid ? 'is-valid' : 'is-warning'}"><span>${label}</span><strong>${esc(value)}</strong></div>`).join('');
    }
    function walkInPayload() {
      const f = form.elements, data = Object.fromEntries(new FormData(form));
      return { arrival: f.arrival.value, departure: f.departure.value, nights: Number(f.nights.value), package_id: f.package_id.value, room_number: f.room_number.value, adults: Number(f.adults.value), reservation_children: children(f.reservation_children.value), discount_id: f.discount_id.value, receipt_option: f.receipt_option.value, method: f.method.value, amount_tendered: Number(data.amount_tendered || 0), proof_url: proofUrl, reference_number: data.reference_number, gateway_reference: data.gateway_reference, gateway_result: data.gateway_result, payment_verified: !!data.payment_verified, add_ons: selectedAddOns() };
    }
    function syncDeparture() {
      const f = form.elements; try { const w = S.stayWindow({ arrival: f.arrival.value, nights: Number(f.nights.value), package_id: f.package_id.value }); f.departure.value = w.end.slice(0, 10); f.departure.min = new Date(new Date(`${f.arrival.value}T12:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10); } catch (e) { f.departure.value = ''; }
    }
    function openUpdate(kind = 'guests') {
      const action = { bed: 'addon', guests: 'guests', towels: 'addon', toiletries: 'addon', extension: 'extension' }[kind];
      open(action);
      if (action === 'addon') {
        const allowed = kind === 'bed' ? ['EXTRA_BED'] : kind === 'towels' ? ['TOWEL'] : ['FREE_TOILETRIES', 'TOILETRIES'];
        $('#rb-instay-items').innerHTML = addOnCards(S.add_ons.filter(a => allowed.includes(a.code)));
      }
      $('#rb-dialog-body').insertAdjacentHTML('afterbegin', select('In-Stay Update', 'update_action', [['bed', 'Extra Bed \u2014 \u20b1350'], ['guests', 'Additional Guest'], ['towels', 'Additional Towels \u2014 Free'], ['toiletries', 'Toiletries \u2014 Free or Paid'], ['extension', 'Time Extension \u2014 \u20b1150 per hour']], kind));
      $('#rb-dialog-body').insertAdjacentHTML('beforeend', `<div class="rb-session">Running bill: <strong>${peso(S.getFolioBalance(selected).total)}</strong><br>Approved updates log ${esc(S.staff_name)} and timestamp.</div>${button('logs', 'View Activity Log', true)}`); live();
    }
    function setGuestMode() {
      const isNew = form.elements.guest_mode.value === 'new';
      const existing = $('#rb-existing-guest'), fresh = $('#rb-new-guest');
      existing.hidden = isNew; existing.disabled = isNew;
      fresh.hidden = !isNew; fresh.disabled = !isNew;
      error('');
    }
    function filterGuests() {
      const input = form.elements.guest_search, guestSelect = form.elements.guest_id;
      const search = input.value.trim().toLowerCase(), previous = guestSelect.value;
      const matches = S.guests.filter(g => `${g.full_name} ${g.guest_id} ${g.phone} ${g.email}`.toLowerCase().includes(search));
      guestSelect.innerHTML = options([['', 'Select a returning guest'], ...matches.map(g => [g.guest_id, `${g.full_name} \u2014 ${g.guest_id}`])], previous);
      $('#rb-guest-search-status').textContent = matches.length ? `${matches.length} guest(s) found` : 'No matching guest. Choose Assist Sign-Up to register inline.';
    }
    function paymentFields() {
      form.elements.method.value = paymentMethod; proofUrl = '';
      $('#rb-payment-fields').innerHTML = paymentMethod === 'Cash' ? `<p class="rb-form-help">${S.cashShiftOpen ? 'Cash shift open' : 'Open a cash shift in Cash & Audit before accepting cash'}</p>${field('Amount tendered', 'amount_tendered', 'number', form.elements.amount.value, 'required min="0" step="0.01"')}<input type="hidden" name="change_given" value="0">` : paymentMethod === 'QRPh' ? `${field('Unique QRPh reference', 'reference_number', 'text', '', 'required maxlength="100"')}${field('Upload proof (image, max 5 MB)', 'proof_url', 'file', '', 'required accept="image/png,image/jpeg,image/webp"')}<img class="rb-proof" id="rb-upload-session" alt="Payment proof image" hidden>${workflow === 'walkin' ? check('I verified the QRPh proof and reference', 'payment_verified', false) : ''}` : paymentMethod === 'Cash Due at Check-In' ? '<p class="rb-form-help">Confirm now. Cash must be settled before check-in.</p>' : field('Gateway reference', 'gateway_reference', 'text', '', 'required maxlength="100"') + select('Gateway result', 'gateway_result', [['Approved', 'Approved'], ['Declined', 'Declined'], ['Pending', 'Pending']]);
      if (workflow === 'walkin' && paymentMethod === 'QRPh') form.elements.payment_verified.required = true;
      $$('.rb-payment-tabs button').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.paymentMethod === paymentMethod)); live();
    }
    function $$(s) { return [...root.querySelectorAll(s)]; }
    function updateRooms() {
      const f = form.elements, old = f.room_number.value;
      try { const w = S.stayWindow({ arrival: f.arrival.value, departure: f.departure.value, nights: Number(f.nights.value), package_id: f.package_id.value }); f.room_number.innerHTML = options(S.getAvailableRooms(w).map(r => [r.number, `Room ${r.number} \u2014 ${r.type}`]), old); }
      catch (e) { f.room_number.innerHTML = ''; } live();
    }
    function live() {
      const p = $('#rb-live-session'); if (workflow === 'checkin') { const valid = !!form.elements.identification_type.value.trim() && !!form.elements.identification_reference.value.trim(); const badge = $('#rb-id-ready'); const current = reservation(), count = current.adults + current.reservation_children.length, ready = room(current).state === 'Available' && S.checkRoomAvailability({ room_number: current.room_number, start: current.start, end: current.end, reservation_id: selected }), stockReady = ['TOWEL', 'FREE_TOILETRIES'].every(code => S.add_ons.find(a => a.code === code).stock >= count); $('#rb-submit').disabled = !valid || current.status !== 'Confirmed' || !ready || !stockReady || S.getFolioBalance(selected).remaining_balance !== 0; badge.classList.toggle('is-valid', valid); badge.textContent = valid ? 'Government ID: Ready' : 'Government ID: complete both fields'; } if (!p) return; const f = form.elements, r = reservation(); let text = '', blocked = false, billHtml = '';
      try {
        if (workflow === 'walkin') {
          policyStrip();
          if (!f.room_number.value) throw new Error('No rooms available for this stay. Choose another arrival date.');
          const payload = walkInPayload(), q = S.quoteWalkIn(payload); form.elements.amount.value = q.total;
          text = `${dt(q.window.start)} to ${dt(q.window.end)}<br>${q.folio_items.map(i => `${esc(i.description)}: ${peso(i.amount)}`).join('<br>')}<br>Discount: -${peso(q.discount)} \u2014 receipt fee ${peso(q.receipt_fee)}<br><strong>Total ${peso(q.total)}</strong>`; billHtml = text;
          if (paymentMethod === 'Cash') {
            const change = Number(f.amount_tendered.value) - q.total;
            if (!S.cashShiftOpen || change < 0) throw new Error('Cash requires an open shift and sufficient tendered amount.');
            f.change_given.value = change.toFixed(2); text += `<br>Change given: ${peso(change)}`;
          }
          if (paymentMethod === 'Card' && f.gateway_result.value !== 'Approved') throw new Error('Card gateway must report Approved.');
          if (paymentMethod === 'QRPh' && (!proofUrl || !f.reference_number.value.trim() || !f.payment_verified.checked)) throw new Error('Upload proof, enter a reference and verify QRPh payment before confirming.');
        } else if (workflow === 'guests') {
          const amount = S.calculateExtraGuestCharge({ room_number: r.room_number, adults: Number(f.adults.value), reservation_children: children(f.reservation_children.value) }); text = `Recalculated extra guest folio line: <strong>${peso(amount)}</strong>`;
        } else if (workflow === 'transfer') {
          const next = S.rooms.find(x => x.number === f.room_number.value); if (!next) throw new Error('No target room available.'); S.calculateExtraGuestCharge({ room_number: next.number, adults: r.adults, reservation_children: r.reservation_children }); const nights = Math.max(1, Math.round((new Date(r.end) - new Date(r.start)) / 86400000)); text = `Upgrade-only difference: <strong>${peso(Math.max(0, next.rate - room(r).rate) * nights)}</strong>`;
        } else if (workflow === 'extension') {
          const hours = Number(f.hours.value); if (!Number.isInteger(hours) || hours < 1 || hours > 24) throw new Error('Choose 1–24 hours.'); const end = new Date(new Date(r.end).getTime() + hours * 3600000).toISOString(); if (!S.checkRoomAvailability({ room_number: r.room_number, start: r.end, end, reservation_id: selected })) throw new Error('Collision: a blocking next reservation prevents this extension.'); text = `New checkout: ${dt(end)}<br>Extension charge: <strong>${peso(hours * 150)}</strong>`;
        } else if (workflow === 'addon') {
          const entries = selectedAddOns(); if (!entries.length) throw new Error('Choose an add-on using the quantity controls.');
          let total = 0; const lines = entries.map(entry => { const item = S.add_ons.find(a => a.code === entry.add_on_code); if (entry.quantity > item.stock) throw new Error('Selected quantity exceeds available stock.'); total += item.price * entry.quantity; return `${esc(item.label)}: ${entry.quantity} selected, ${item.stock - entry.quantity} remaining`; }); text = `${lines.join('<br>')}<br>Guest Bill charge: <strong>${peso(total)}</strong>`;
        } else if (workflow === 'inspection') {
          const key = f.key_returned.checked; text = `${key ? 'Room key returned' : 'LOST_KEY penalty: <strong>&#8369;500.00</strong>'}<br>Other missing towels \u2014 amenities: &#8369;0.00, logged in inspection notes.`;
        } else if (workflow === 'payment') {
          const amount = Number(f.amount.value), b = S.getFolioBalance(selected); if (!Number.isFinite(amount) || amount <= 0 || amount > b.remaining_balance) throw new Error('Enter a positive payment within the remaining balance.');
          if (paymentMethod === 'Cash') {
            if (!S.cashShiftOpen) throw new Error('Cash payment blocked: no open staff cash shift.'); const change = Number(f.amount_tendered.value) - amount; if (change < 0) throw new Error('Amount tendered must cover the payment.'); f.change_given.value = change.toFixed(2); text = `Change given: <strong>${peso(change)}</strong>`;
          } else if (paymentMethod === 'Card' && f.gateway_result.value !== 'Approved') throw new Error('Card gateway must report Approved.'); else text = paymentMethod === 'QRPh' ? 'QRPh payments count toward the balance after staff verification.' : 'Record the provider gateway reference. Card details are never collected here.';
          if (r.payments.some(x => !x.verified)) throw new Error('Confirm the outstanding QRPh payment before recording another payment.');
        }
      } catch (e) { text = billHtml + (billHtml ? '<br>' : '') + esc(e.message); blocked = true; }
      p.innerHTML = text; if (['walkin', 'guests', 'transfer', 'extension', 'addon', 'payment'].includes(workflow)) $('#rb-submit').disabled = blocked;
    }
    form.addEventListener('input', e => {
      error('');
      if (workflow === 'walkin') {
        if (e.target.name === 'guest_search') filterGuests();
        if (['arrival', 'nights', 'package_id'].includes(e.target.name)) { if (e.target.name === 'package_id' && form.elements.package_id.value === 'promo') form.elements.nights.value = 1; syncDeparture(); updateRooms(); return; }
        if (e.target.name === 'departure') { try { form.elements.nights.value = S.stayWindow({ arrival: form.elements.arrival.value, departure: form.elements.departure.value, package_id: form.elements.package_id.value }).nights; } catch (e) { } updateRooms(); return; }
      }
      live();
    });
    form.addEventListener('change', async e => {
      if (e.target.name === 'update_action') { openUpdate(e.target.value); return; }
      if (workflow === 'walkin' && e.target.name === 'guest_mode') setGuestMode();
      if (workflow === 'walkin' && e.target.name === 'method') { paymentMethod = e.target.value; paymentFields(); return; }
      if (e.target.name === 'proof_url') {
        const file = e.target.files[0]; proofUrl = ''; const img = $('#rb-upload-session'); img.hidden = true;
        if (!file) return; if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { e.target.value = ''; error('Choose a PNG, JPEG or WebP image up to 5 MB.'); return; }
        const reader = new FileReader(); reader.onload = () => { if (e.target.files[0] !== file || !dialog.open) return; proofUrl = reader.result; img.src = proofUrl; img.hidden = false; live(); }; reader.readAsDataURL(file);
      }
      live();
    });
    form.addEventListener('submit', async e => {
      e.preventDefault(); if (!form.reportValidity() || $('#rb-submit').disabled) return;
      const actionAtStart = workflow, bookingAtStart = selected;
      const confirmations = { checkin: ['check-in', 'Yes, Check In'], checkout: ['checkout', 'Yes, Check Out'], cancel: ['cancellation', 'Yes, Cancel Booking'], verify: ['booking confirmation', 'Yes, Confirm Booking'], payment: ['payment', 'Yes, Record Payment'] };
      if (confirmations[workflow]) {
        const [action, label] = confirmations[workflow], r = reservation(), guest = S.getGuest(r.guest_id);
        const accepted = await window.AdminUX.confirm(`Confirm ${action} for ${guest.full_name} in Room ${r.room_number}? Stay: ${dt(r.start)} to ${dt(r.end)}. Remaining bill: ${peso(S.getFolioBalance(selected).remaining_balance)}.`, label);
        if (!accepted || workflow !== actionAtStart || selected !== bookingAtStart) return;
        if (!form.reportValidity()) return;
      }
      const data = Object.fromEntries(new FormData(form)); $('#rb-submit').disabled = true; error('');
      try {
        if (dialogBooking !== selected) throw new Error('Booking selection changed. Reopen this action.'); let message = 'Reservation updated.';
        switch (workflow) {
          case 'walkin': {
            const guestPayload = data.guest_mode === 'existing'
              ? { guest_mode: 'existing', guest_id: data.guest_id }
              : { guest_mode: 'new', new_guest: { first_name: data.first_name.trim(), last_name: data.last_name.trim(), phone: data.phone.trim(), email: data.email.trim() } };
            const payload = { source: 'walk_in', ...walkInPayload(), ...guestPayload };
            const r = await S.createWalkInReservation(payload); selected = r.reservation_id; $('#rb-filters').reset(); page = 1; message = `${r.reservation_id} confirmed. Customer confirmation queued.`; break;
          }
          case 'verify': await S.confirmReservation(selected); message = 'Reservation confirmed. Customer confirmation queued.'; break;
          case 'checkin': await S.checkInGuest(selected, { identification_type: data.identification_type, identification_reference: data.identification_reference, send_promo_reminder: !!data.send_promo_reminder }); message = 'Guest checked in. Complimentary inventory issued.'; break;
          case 'guests': await S.updateReservationGuests(selected, { adults: Number(data.adults), reservation_children: children(data.reservation_children) }); break;
          case 'transfer': await S.transferRoom(selected, data); message = 'Room transferred. Previous room is For Cleaning.'; break;
          case 'extension': await S.extendStay(selected, data); break;
          case 'addon': await S.addInStayItems(selected, { add_ons: selectedAddOns() }); break;
          case 'early': await S.requestEarlyCheckout(selected); message = 'Early checkout requested. Ready for review and inspection.'; break;
          case 'inspection': await S.recordCheckoutInspection(selected, { key_returned: !!data.key_returned, towels_checked: !!data.towels_checked, amenities_checked: !!data.amenities_checked, issued_items_checked: !!data.issued_items_checked, missing_items_notes: data.missing_items_notes }); render(); open('checkout'); notice('Inspection confirmed. Bill forwarded to Billing & Receipts.'); return;
          case 'payment': { const p = await S.recordPayment(selected, { ...data, amount: Number(data.amount), amount_tendered: Number(data.amount_tendered || 0), proof_url: paymentMethod === 'QRPh' ? proofUrl : undefined }); message = p.verified ? `Payment recorded. ${p.method === 'Cash' ? 'Change ' + peso(p.change_given) : 'Card reference saved.'}` : 'QRPh payment recorded. Confirm proof to apply it to the balance.'; break; }
          case 'checkout': { const r = await S.completeCheckout(selected); message = `Checkout complete. Receipt ${r.receipt_number} issued ${dt(r.receipt_issued_at)}.`; break; }
          case 'cancel': await S.cancelReservation(selected); message = 'Reservation cancelled.'; break;
          case 'expire': message = `${await S.expireBookingHolds()} expired booking hold(s) released.`; break;
        }
        if (workflow === 'payment' && paymentReturn) { const next = paymentReturn; paymentReturn = null; render(); open(next); notice(message); return; } close(); render(); notice(message);
      } catch (e) { error(e.message); $('#rb-submit').disabled = false; live(); }
    });
    root.addEventListener('click', async e => {
      const step = e.target.closest('[data-step]');
      if (step) { const card = step.closest('.rb-addon-card'), item = S.add_ons.find(a => a.code === card.dataset.itemCode), input = card.querySelector('[data-add-on]'); input.value = Number(input.value) + Number(step.dataset.step); updateAddOnCard(card, item); error(''); live(); return; }

      const verify = e.target.closest('[data-verify-payment]'); if (verify) {
        const bookingAtStart = selected, r = reservation(), guest = S.getGuest(r.guest_id);
        if (!await window.AdminUX.confirm(`Confirm ${peso(r.payments.find(payment => payment.payment_id === verify.dataset.verifyPayment)?.amount || 0)} payment for ${guest.full_name} in Room ${r.room_number}? Check the payment reference before continuing.`, 'Yes, Confirm Payment') || selected !== bookingAtStart) return;
        try { verify.disabled = true; const pending = reservation().payments.find(p => p.payment_id === verify.dataset.verifyPayment); if (pending.method === 'QRPh' || pending.proof_url) { const reference = form.elements.reference_number.value.trim(); if (!reference) throw new Error('A QRPh reference is required.'); if (!pending.proof_url) throw new Error('Upload QRPh proof before verification.'); if (S.getReservations().some(r => r.payments.some(p => p !== pending && p.reference_number === reference))) throw new Error('QRPh reference must be unique.'); pending.reference_number = reference; } if (pending.method === 'Card' && pending.gateway_result !== 'Approved' && (!pending.proof_url || !pending.reference_number)) throw new Error('Review the card payment evidence and reference before verification.'); await S.verifyPayment(selected, verify.dataset.verifyPayment); render(); open('verify'); notice('Payment confirmed and saved to the guest bill.'); } catch (err) { error(err.message); verify.disabled = false; } return;
      }
      const method = e.target.closest('[data-payment-method]'); if (method) { paymentMethod = method.dataset.paymentMethod; paymentFields(); return; }
      if (e.target.closest('[data-folio-close]')) { $('#rb-folio-dialog').close(); return; }
      const quick = e.target.closest('[data-quick]'); if (quick) { selected = quick.dataset.booking; render(); open(quick.dataset.quick); return; }
      const pill = e.target.closest('[data-segment]'); if (pill) { segment = pill.dataset.segment; page = 1; render(); $('#rb-segments').querySelector(`[data-segment="${segment}"]`).focus(); return; }
      const action = e.target.closest('[data-action]')?.dataset.action;
      if (action) { if (action === 'updates') { openUpdate(); return; } if (action === 'settle-checkin') { paymentReturn = 'checkin'; open('payment'); return; } if (action === 'retain') { try { await S.retainPending(selected, { follow_up_note: form.elements.follow_up_note.value }); close(); render(); notice('Reservation retained as Pending with follow-up note.'); } catch (e) { error(e.message); } return; } if (action === 'close') { close(); return; } if (action === 'previous' || action === 'next') { page += action === 'next' ? 1 : -1; render(); return; } open(action); return; }
      const row = e.target.closest('[data-reservation-id]'); if (row) { selected = row.dataset.reservationId; render(); $('#rb-folio-dialog').showModal(); }
    });
    root.addEventListener('change', async e => {
      if (e.target.id === 'rb-modify' && e.target.value) { open(e.target.value); e.target.value = ''; }
      if (e.target.closest('.rb-folio-options')) { try { await S.updateFolioOptions(selected, { discount_id: $('.rb-folio-options [name=discount_id]').value, receipt_option: $('.rb-folio-options [name=receipt_option]:checked').value }); notice('Guest Bill options updated.'); } catch (err) { notice(err.message); } render(); }
    });
    const folioDialog = $('#rb-folio-dialog');
    let folioPointerOutside = false;
    const outsideFolio = e => { const bounds = folioDialog.getBoundingClientRect(); return e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom; };
    folioDialog.addEventListener('pointerdown', e => { folioPointerOutside = e.target === folioDialog && outsideFolio(e); });
    folioDialog.addEventListener('click', e => { if (folioPointerOutside && e.target === folioDialog && outsideFolio(e)) folioDialog.close(); folioPointerOutside = false; });
    window.addEventListener('admin-data-change', () => { render(); });
    $('#rb-filters').addEventListener('submit', e => e.preventDefault()); $('#rb-filters').addEventListener('input', () => { page = 1; render(); }); $('#rb-filters').addEventListener('reset', () => setTimeout(() => { segment = 'all'; page = 1; render(); }, 0)); $('#rb-page-size').addEventListener('change', e => { pageSize = Number(e.target.value); page = 1; render(); });
    dialog.addEventListener('click', e => { if (e.target === dialog) { const b = dialog.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) close(); } });
    dialog.addEventListener('cancel', () => { paymentReturn = null; setTimeout(() => opener?.focus(), 0); });
    $('#rb-room-types').insertAdjacentHTML('beforeend', options([...new Set(S.rooms.map(r => r.type))].map(t => [t, t])));
    const route = new URLSearchParams(window.location.search), routeId = route.get('reservation_id'), routeRoom = route.get('room_number'), routeSearch = route.get('search');
    if (segments.some(([key]) => key === route.get('view'))) segment = route.get('view');
    if (routeSearch) $('#rb-filters [name=search]').value = routeSearch;
    if (routeId || routeRoom) {
      const records = S.getReservations(), match = records.find(r => r.reservation_id === routeId);
      if (match) { selected = match.reservation_id; page = Math.floor(records.indexOf(match) / pageSize) + 1; }
      else if (routeRoom) { $('#rb-filters [name=search]').value = routeRoom; const fallback = S.getReservations({ search: routeRoom })[0]; if (fallback) selected = fallback.reservation_id; notice(routeId ? 'Showing reservations for the selected room.' : 'Showing reservations for the selected room.'); }
      render();
      const requested = route.get('action'), current = reservation(); if (match && !requested) $('#rb-folio-dialog').showModal();
      if (match && ((requested === 'verify' && (current.status === 'Pending' || current.payments.some(p => !p.verified))) || (requested === 'checkin' && current.status === 'Confirmed') || (['inspection', 'checkout'].includes(requested) && ['Checked-In', 'To Be Reviewed'].includes(current.status)))) open(requested);
    } else render();
    if (route.get('action') === 'walkin' && !routeId && !routeRoom) open('walkin');
  };
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', initialize, { once: true }); else initialize();
})();
