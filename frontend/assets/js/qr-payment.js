(() => {
  const panel = document.getElementById('profile-panel');
  if (!panel) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'booking-confirmation qr-payment-dialog';
  dialog.setAttribute('aria-labelledby', 'qr-dialog-title');
  dialog.innerHTML = `<div class="confirmation-content">
    <div class="qr-payment-heading">
      <div><p class="eyebrow">Online payment</p><h2 id="qr-dialog-title" tabindex="-1">Maya &amp; GCash <em>Payment</em></h2></div>
      <span class="qr-timer" data-qr-timer aria-label="Payment time remaining">15:00</span>
    </div>
    <div class="qr-booking d-flex flex-column align-items-start gap-2"><span class="qr-booking-pill" data-qr-booking></span><span class="qr-amount-pill">Amount Due: <strong data-qr-amount></strong></span></div>
    <p class="qr-copy">Choose your payment app and scan its QR code. Upload your payment screenshot for staff verification.</p>
    <div class="qr-payment">
      <form data-qr-form novalidate>
        <div class="wallet-options" role="radiogroup" aria-label="Choose a payment app">
          <label><input type="radio" name="wallet" value="maya"><span>Maya</span></label>
          <label><input type="radio" name="wallet" value="gcash"><span>GCash</span></label>
        </div>
        <div class="qr-placeholder" data-qr-placeholder><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><path d="M14 14h3v3h-3zM20 14v3m-6 3h3m3-1v2"></path></svg><span>Select Maya or GCash to view the QR code.</span></div>
        <img class="qr-code-image" data-qr-image alt="" hidden>
        <div class="qr-details d-flex flex-column gap-3">
          <div class="w-100"><label class="form-label" for="qr-screenshot">Payment Screenshot</label><input id="qr-screenshot" name="proof" class="form-control" type="file" accept="image/jpeg,image/png,image/webp" required><p>JPEG, PNG or WebP, up to 5 MB.</p></div>
        </div>
        <p class="qr-result" data-qr-result role="status" aria-live="polite"></p>
        <div class="qr-actions"><button class="pill pill-green qr-confirm" type="submit" disabled>Confirm Booking</button></div>
      </form>
      <div class="qr-actions" data-qr-followup hidden><a class="pill pill-green qr-confirm" href="../../../index.php?view=bookings">View My Bookings</a><a class="qr-contact" href="contact.php" data-qr-contact hidden>Contact the hotel</a></div>
    </div>
  </div>`;
  document.body.append(dialog);

  const form = dialog.querySelector('[data-qr-form]');
  const timer = dialog.querySelector('[data-qr-timer]');
  const result = dialog.querySelector('[data-qr-result]');
  const wallets = [...form.querySelectorAll('input[name="wallet"]')];
  const placeholder = dialog.querySelector('[data-qr-placeholder]');
  const image = dialog.querySelector('[data-qr-image]');
  const screenshot = form.querySelector('#qr-screenshot');
  const button = form.querySelector('[type="submit"]');
  const followup = dialog.querySelector('[data-qr-followup]');
  const contact = dialog.querySelector('[data-qr-contact]');
  const recoveryKey = 'casanect-active-qr-reservation';
  let booking, interval, submitting = false, submitted = false, expired = false, redirecting = false;

  function saveRecovery(id) {
    try { sessionStorage.setItem(recoveryKey, String(id)); } catch (_) {}
  }

  function clearRecovery() {
    try { sessionStorage.removeItem(recoveryKey); } catch (_) {}
  }

  function restartBooking() {
    if (redirecting || submitting || submitted) return;
    redirecting = true;
    clearRecovery();
    const destination = new URL(booking.room_number ? 'booking.php' : 'rooms.php', document.baseURI);
    if (booking.room_number) destination.searchParams.set('room', booking.room_number);
    destination.searchParams.set('payment_expired', '1');
    window.location.assign(destination.href);
  }

  function screenshotProblem() {
    const file = screenshot.files[0];
    if (!file) return '';
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return 'Choose a JPEG, PNG, or WebP image.';
    if (!file.size || file.size > 5 * 1024 * 1024) return 'Choose a non-empty image up to 5 MB.';
    return '';
  }

  function updateButton(clearFeedback = false) {
    const problem = screenshotProblem();
    button.disabled = !screenshot.files.length || Boolean(problem) || submitting || submitted || expired;
    if (problem && !expired && !submitted) result.textContent = problem;
    else if (clearFeedback && !submitting && !expired && !submitted) result.textContent = '';
  }

  function updateTimer() {
    const deadline = Date.parse(booking.hold_expires_at);
    const remaining = Number.isFinite(deadline) ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : 0;
    expired = remaining <= 0;
    timer.textContent = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
    timer.classList.toggle('is-low', remaining <= 300);
    if (expired && !submitted) {
      clearInterval(interval);
      result.textContent = 'The payment window has expired. Returning to the booking form…';
      restartBooking();
    }
    updateButton();
  }

  wallets.forEach(wallet => wallet.addEventListener('change', () => {
    if (!wallet.checked) return;
    image.src = `../../assets/img/property/${wallet.value}_qrph.jpg`;
    image.alt = `${wallet.value === 'maya' ? 'Maya' : 'GCash'} QR code for payment`;
    image.hidden = false;
    placeholder.hidden = true;
    updateButton(true);
  }));
  screenshot.addEventListener('change', () => updateButton(true));
  dialog.addEventListener('cancel', event => event.preventDefault());
  dialog.addEventListener('close', () => clearInterval(interval));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    updateTimer();
    if (expired || submitting || submitted || button.disabled) return;
    if (!wallets.some(wallet => wallet.checked)) {
      result.textContent = 'Please choose Maya or GCash.';
      wallets[0].focus();
      return;
    }
    const data = new FormData(form);
    data.set('action', 'submit');
    data.set('csrf', panel.dataset.csrf);
    data.set('reservation_id', booking.reservation_id);
    submitting = true;
    updateButton();
    result.textContent = 'Submitting payment proof…';
    try {
      const response = await fetch('../../../backend/api/payments.php', { method: 'POST', body: data });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'Could not submit proof.');
      submitted = true;
      clearRecovery();
      clearInterval(interval);
      timer.textContent = 'Submitted';
      timer.classList.remove('is-low');
      timer.setAttribute('aria-label', 'Payment proof submitted');
      result.textContent = body.message;
      form.querySelectorAll('input').forEach(input => { input.disabled = true; });
      followup.hidden = false;
      contact.hidden = true;
      document.querySelector('#confirmation-pay-qr')?.setAttribute('hidden', '');
      window.dispatchEvent(new Event('booking-payment-submitted'));
    } catch (error) {
      result.textContent = (error.message || 'Could not submit proof.').replace(/\bqrph(?:\s+payment)?\b/gi, 'QR Code Payment');
    } finally {
      submitting = false;
      if (!submitted) {
        const failure = result.textContent;
        updateTimer();
        if (!expired) result.textContent = failure;
      }
      updateButton();
    }
  });

  window.QrPayment = {
    open(details) {
      booking = details;
      saveRecovery(booking.reservation_id);
      form.reset();
      form.querySelectorAll('input').forEach(input => { input.disabled = false; });
      submitting = false; submitted = false; expired = false; redirecting = false;
      result.textContent = '';
      image.hidden = true;
      placeholder.hidden = false;
      followup.hidden = true;
      contact.hidden = true;
      timer.setAttribute('aria-label', 'Payment time remaining');
      dialog.querySelector('[data-qr-booking]').textContent = booking.booking_reference;
      dialog.querySelector('[data-qr-amount]').textContent = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(booking.balance));
      clearInterval(interval);
      updateTimer();
      if (!expired) interval = setInterval(updateTimer, 1000);
      dialog.showModal();
      dialog.querySelector('#qr-dialog-title').focus();
    }
  };

  async function restorePayment() {
    let id;
    try { id = sessionStorage.getItem(recoveryKey); } catch (_) { return; }
    if (!/^\d+$/.test(id || '')) return;
    try {
      const response = await fetch(`../../../backend/api/bookings.php?action=detail&reservation_id=${encodeURIComponent(id)}`);
      if ([401, 403, 404].includes(response.status)) { clearRecovery(); return; }
      const body = await response.json();
      if (!response.ok || !body.booking) throw new Error('Could not restore payment.');
      const details = body.booking;
      if (details.payment_option !== 'qrph' || (details.payments || []).some(payment => payment.method === 'qrph')) { clearRecovery(); return; }
      if (Date.parse(details.hold_expires_at) <= Date.now()) {
        booking = details;
        restartBooking();
        return;
      }
      if (details.status !== 'Pending') { clearRecovery(); return; }
      if (!dialog.open) window.QrPayment.open(details);
    } catch (_) {
      const notice = document.createElement('div');
      notice.className = 'alert alert-warning m-3';
      notice.setAttribute('role', 'alert');
      notice.textContent = 'Could not restore your payment right now. Refresh this page to try again before starting another booking.';
      document.body.prepend(notice);
    }
  }
  restorePayment();
})();
