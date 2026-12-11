(() => {
  if (!document.querySelector('[data-admin-app]')) return;

  const topbar = document.querySelector('.admin-topbar');
  if (topbar) {
    const updateTopbar = () => topbar.classList.toggle('scrolled', window.scrollY > 10);
    updateTopbar();
    window.addEventListener('scroll', updateTopbar, { passive: true });
  }

  const noticeRows = [...document.querySelectorAll('[data-preview-notices] [data-admin-notice]')];
  const unreadCount = document.querySelector('.admin-unread-count');
  const updateUnreadCount = () => {
    if (!unreadCount) return;
    const count = noticeRows.filter((row) => row.classList.contains('is-unread') && !row.classList.contains('is-dismissed')).length;
    unreadCount.textContent = `${count} unread`;
    const emptyState = document.querySelector('[data-alert-empty]');
    if (emptyState) emptyState.hidden = noticeRows.some((row) => !row.classList.contains('is-dismissed'));
  };
  const setNoticeRead = (row, isRead) => {
    row.classList.toggle('is-unread', !isRead);
    row.classList.toggle('is-read', isRead);
    const state = row.querySelector('.admin-notice-state');
    const button = row.querySelector('[data-notice-read]');
    if (state) state.textContent = isRead ? 'Read' : 'Unread';
    if (button) {
      button.setAttribute('aria-label', `Mark ${row.querySelector('.admin-notice-copy strong, .admin-rail-alert-copy strong')?.textContent || 'notification'} as ${isRead ? 'unread' : 'read'}`);
      button.title = `Mark as ${isRead ? 'unread' : 'read'}`;
      button.querySelector('svg')?.setAttribute('aria-label', isRead ? 'Mark as unread' : 'Mark as read');
    }
    updateUnreadCount();
  };

  noticeRows.forEach((row) => {
    row.querySelector('[data-notice-read]')?.addEventListener('click', () => setNoticeRead(row, !row.classList.contains('is-read')));
    row.querySelector('[data-notice-delete]')?.addEventListener('click', () => {
      row.classList.add('is-dismissed');
      row.hidden = true;
      updateUnreadCount();
    });
  });

  updateUnreadCount();

  document.querySelector('[data-mark-all-read]')?.addEventListener('click', () => {
    noticeRows.forEach((row) => {
      if (!row.classList.contains('is-dismissed')) setNoticeRead(row, true);
    });
  });

  const trendSets = JSON.parse(document.querySelector('#dashboard-trends')?.textContent || '{}');
  document.querySelectorAll('[data-trend-period]').forEach((button) => {
    button.addEventListener('click', () => {
      const set = trendSets[button.dataset.trendPeriod];
      const bars = document.querySelector('[data-chart-bars]');
      if (!set || !bars) return;
      document.querySelectorAll('[data-trend-period]').forEach((item) => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      const caption = document.querySelector('[data-trend-caption]');
      if (caption) caption.textContent = `${button.textContent.trim()} view`;
      bars.replaceChildren(...set.labels.map((label, index) => {
        const value = set.values[index];
        const count = set.counts[index];
        const column = document.createElement('div');
        column.className = 'editorial-column';
        const bar = document.createElement('button');
        bar.className = 'editorial-bar';
        bar.type = 'button';
        bar.style.height = `${value}%`;
        bar.setAttribute('aria-label', `${label}: ${value}% occupancy, ${count} of ${set.totalRooms} rooms`);
        const tooltip = document.createElement('span');
        tooltip.className = 'editorial-tooltip';
        const figure = document.createElement('strong');
        figure.textContent = `${value}% occupancy`;
        tooltip.append(label, figure, `${count} of ${set.totalRooms} rooms`);
        bar.append(tooltip);
        const caption = document.createElement('span');
        caption.className = 'editorial-label';
        caption.textContent = label;
        column.append(bar, caption);
        return column;
      }));
    });
  });

  document.querySelectorAll('[data-calendar-month]').forEach((calendar) => {
    const month = Number(calendar.dataset.calendarMonth) - 1;
    const year = Number(calendar.dataset.calendarYear);
    const today = Number(calendar.dataset.calendarDay);
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((label) => {
      const day = document.createElement('span');
      day.className = 'admin-calendar-weekday';
      day.textContent = label;
      return day;
    });
    for (let index = 0; index < firstWeekday; index += 1) {
      const blank = document.createElement('span');
      blank.className = 'admin-calendar-day is-empty';
      cells.push(blank);
    }
    for (let date = 1; date <= daysInMonth; date += 1) {
      const day = document.createElement('span');
      day.className = `admin-calendar-day${date === today ? ' is-today' : ''}`;
      day.textContent = String(date);
      if (date === today) day.setAttribute('aria-current', 'date');
      cells.push(day);
    }
    calendar.replaceChildren(...cells);
  });
})();
