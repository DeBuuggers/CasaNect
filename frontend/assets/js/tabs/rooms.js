const roomFilters = document.querySelectorAll('[data-room-filter]');
const roomFilterValue = document.querySelector('#room-filter-value');
const listings = document.querySelectorAll('.room-listing');
const viewRooms = document.querySelector('.rooms-intro-button');
const roomsSection = document.querySelector('#available-rooms');

viewRooms.addEventListener('click', (event) => {
  event.preventDefault();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  roomsSection.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
});

roomFilters.forEach((filter) => {
  filter.addEventListener('click', () => {
    const selectedType = filter.dataset.roomFilter;
    roomFilterValue.textContent = filter.textContent;
    roomFilters.forEach((option) => {
      const selected = option === filter;
      option.classList.toggle('active', selected);
      option.setAttribute('aria-pressed', String(selected));
    });
    listings.forEach((listing) => {
      listing.hidden = listing.dataset.available === 'false' || (selectedType !== 'all' && listing.dataset.roomType !== selectedType);
    });
  });
});

const availabilityForm = document.getElementById('room-availability-search');
const availabilityStatus = document.getElementById('room-availability-status');
availabilityForm.elements.package.addEventListener('change', () => {
  const promo = availabilityForm.elements.package.value !== 'overnight';
  if (promo) availabilityForm.elements.nights.value = '1';
  availabilityForm.elements.nights.readOnly = promo;
});
availabilityForm.addEventListener('submit', async event => {
  event.preventDefault();
  const ages = availabilityForm.elements.ages.value.trim();
  const children = ages ? ages.split(',').map(value => value.trim()) : [];
  if (children.some(value => !/^\d+$/.test(value) || Number(value) > 17)) { availabilityStatus.textContent = 'Enter child ages between 0 and 17.'; return; }
  const params = new URLSearchParams({ action: 'available', package: availabilityForm.elements.package.value, date: availabilityForm.elements.date.value, nights: availabilityForm.elements.nights.value, adults: availabilityForm.elements.adults.value });
  children.forEach(age => params.append('ages[]', age));
  availabilityStatus.textContent = 'Checking availability…';
  try {
    const response = await fetch(`../../../backend/api/bookings.php?${params}`); const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Could not check availability.');
    const available = new Set(data.rooms.map(room => room.room_number));
    listings.forEach(listing => { listing.dataset.available = String(available.has(listing.dataset.roomNumber)); });
    document.querySelector('[data-room-filter][aria-pressed="true"]').click();
    availabilityStatus.textContent = `${data.rooms.length} rooms available for your stay.`;
  } catch (error) { availabilityStatus.textContent = error.message || 'Could not check availability.'; }
});
availabilityForm.addEventListener('reset', () => {
  listings.forEach(listing => { delete listing.dataset.available; });
  document.querySelector('[data-room-filter][aria-pressed="true"]').click();
  availabilityStatus.textContent = '';
  setTimeout(() => { availabilityForm.elements.nights.readOnly = false; }, 0);
});

