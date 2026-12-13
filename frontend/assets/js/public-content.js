(() => {
  const carousel = document.getElementById('announcements-carousel');
  const about = document.getElementById('public-about-content');
  if (!carousel && !about) return;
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
      result.content.forEach((item, index) => {
        const slide = document.createElement('div'); slide.className = `carousel-item${index === 0 ? ' active' : ''}`;
        const article = document.createElement('article'); article.className = 'announcement-slide row g-0 align-items-stretch';
        const copy = document.createElement('div'); copy.className = 'col-md-7 announcement-slide-copy';
        const title = document.createElement('h3'); title.textContent = item.title;
        const body = document.createElement('p'); body.textContent = item.body;
        copy.append(title, body);
        const photo = document.createElement('div'); photo.className = 'col-md-5 announcement-slide-photo';
        const img = document.createElement('img'); img.src = '../../assets/img/rooms/imgImageStandardQueen.png'; img.alt = 'Guest room'; photo.append(img);
        article.append(copy, photo); slide.append(article); inner.append(slide);
        const indicator = document.createElement('button'); indicator.type = 'button'; indicator.dataset.bsTarget = '#announcements-carousel'; indicator.dataset.bsSlideTo = index; indicator.setAttribute('aria-label', `Announcement ${index + 1}`); if (!index) { indicator.className = 'active'; indicator.setAttribute('aria-current', 'true'); } indicators.append(indicator);
      });
      carousel.querySelectorAll('.carousel-control-prev,.carousel-control-next,.carousel-indicators').forEach(element => { element.hidden = result.content.length < 2; });
      carousel.hidden = false; status.hidden = true;
    } else if (result.content.length) {
      about.replaceChildren();
      result.content.forEach(item => { const title = document.createElement('h2'); title.textContent = item.title; const body = document.createElement('p'); body.className = 'section-copy'; body.style.whiteSpace = 'pre-line'; body.textContent = item.body; about.append(title, body); });
    }
  }).catch(() => { if (carousel) document.getElementById('announcements-status').textContent = 'Announcements are temporarily unavailable.'; });
})();
