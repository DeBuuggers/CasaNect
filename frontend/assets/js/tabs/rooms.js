const roomType = document.querySelector('#room-type');
const listings = document.querySelectorAll('.room-listing');

roomType.addEventListener('change', () => {
  listings.forEach((listing) => {
    listing.hidden = roomType.value !== 'all' && listing.dataset.roomType !== roomType.value;
  });
});

