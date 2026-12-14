(() => {
  const carousel = document.getElementById('announcements-carousel');
  const about = document.getElementById('public-about-content');
  if (!carousel && !about) return;
  function announcementCopy(item) {
    const legacy = {
      '10-Hour Day & Night Promo Rates Available': {
        body: 'Need a quick rest or remote-work sanctuary? Book our 10-Hour Day Promo (8:00 AM - 6:00 PM) or 10-Hour Night Promo (8:00 PM - 6:00 AM) starting at PHP 1,100.',
        title: '10-Hour Day & Night Promo',
        text: 'Relax and unwind with a 10-hour stay, anytime of the day or night, for as low as ₱899!'
      },
      'Instant QRPh Online Booking Confirmation': {
        body: 'Upload your QRPh transfer screenshot within 15 minutes of booking for rapid front-desk verification and guaranteed room lock.',
        title: 'Pay with Maya & GCash',
        text: 'Scan the QR code and upload your payment screenshot within 15 minutes.'
      }
    };
    const replacement = legacy[item.title];
    if (replacement && item.body === replacement.body) return { title: replacement.title, body: replacement.text };
    const paymentLabel = value => String(value || '').replace(/\bQRPh\b/gi, 'Maya & GCash');
    return { title: paymentLabel(item.title), body: paymentLabel(item.body) };
  }
  const type = carousel ? 'announcement' : 'about_us';
  fetch(`../../../backend/api/content.php?type=${type}`).then(async response => {
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Content unavailable.');
    if (carousel) {
      const status = document.getElementById('announcements-status');
      const inner = carousel.querySelector('.carousel-inner');
      const indicators = carousel.querySelector('.carousel-indicators');
      inner.replaceChildren(); indicators.replaceChildren();
      if (!result.content.length) { status.textContent = 'No announcements at this time.'; return; }
      const photos = ['imgImageFamilyRoom.png', 'imgImageStandardQueen.png', 'imgImageDeluxeTwin.png'];
      result.content.forEach((item, index) => {
        const content = announcementCopy(item);
        const slide = document.createElement('div'); slide.className = `carousel-item${index === 0 ? ' active' : ''}`;
        const article = document.createElement('article'); article.className = 'announcement-slide row g-0 align-items-stretch';
        const copy = document.createElement('div'); copy.className = 'col-12 col-md-7 announcement-slide-copy';
        const badge = document.createElement('div'); badge.className = 'd-flex align-items-center gap-2';
        const icon = document.createElement('img'); icon.className = 'announcement-icon'; icon.src = '../../assets/img/icons/announcement.svg'; icon.alt = '';
        const label = document.createElement('span'); label.className = 'promo-label'; label.textContent = 'Announcement';
        badge.append(icon, label);
        const eyebrow = document.createElement('p'); eyebrow.className = 'announcement-label'; eyebrow.textContent = 'News from Casa Eskenita';
        const title = document.createElement('h3'); title.textContent = content.title;
        const body = document.createElement('p'); body.className = 'announcement-body'; body.textContent = content.body;
        const link = document.createElement('a'); link.className = 'pill pill-light'; link.href = 'rooms.php';
        link.append(document.createTextNode('Book a Room '));
        const arrowWrap = document.createElement('span'); const arrow = document.createElement('img'); arrow.src = '../../assets/img/icons/arrow.svg'; arrow.alt = ''; arrowWrap.append(arrow); link.append(arrowWrap);
        copy.append(badge, eyebrow, title, body, link);
        const photo = document.createElement('div'); photo.className = 'col-md-5 announcement-slide-photo';
        const img = document.createElement('img'); img.src = `../../assets/img/rooms/${photos[index % photos.length]}`; img.alt = ''; photo.append(img);
        article.append(copy, photo); slide.append(article); inner.append(slide);
        const indicator = document.createElement('button'); indicator.type = 'button'; indicator.dataset.bsTarget = '#announcements-carousel'; indicator.dataset.bsSlideTo = index; indicator.setAttribute('aria-label', `Announcement ${index + 1}`); if (!index) { indicator.className = 'active'; indicator.setAttribute('aria-current', 'true'); } indicators.append(indicator);
      });
      carousel.querySelectorAll('.carousel-control-prev,.carousel-control-next,.carousel-indicators').forEach(element => { element.hidden = result.content.length < 2; });
      carousel.hidden = false; status.hidden = true;
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const updateMotion = () => carousel.classList.toggle('reduce-motion', motion.matches);
      motion.addEventListener('change', updateMotion); updateMotion();
      if (window.bootstrap?.Carousel) window.bootstrap.Carousel.getOrCreateInstance(carousel, { interval: false, wrap: true, touch: true });
    } else if (result.content.length) {
      about.replaceChildren();
      result.content.forEach(item => {
        const title = document.createElement('h2');
        if (item.title === 'A warm welcome, every stay') {
          title.append('A warm welcome, ');
          const emphasis = document.createElement('em'); emphasis.textContent = 'every stay'; title.append(emphasis);
        } else {
          title.textContent = item.title;
        }
        about.append(title);
        item.body.split(/\r?\n\s*\r?\n/).forEach(paragraph => {
          const body = document.createElement('p'); body.className = 'section-copy'; body.style.whiteSpace = 'pre-line'; body.textContent = paragraph; about.append(body);
        });
      });
    }
  }).catch(() => { if (carousel) document.getElementById('announcements-status').textContent = 'Announcements are temporarily unavailable.'; });
})();
