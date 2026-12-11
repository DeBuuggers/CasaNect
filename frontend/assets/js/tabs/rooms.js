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
      listing.hidden = selectedType !== 'all' && listing.dataset.roomType !== selectedType;
    });
  });
});

