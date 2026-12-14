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
          <div class="w-100"><label class="form-label" for="qr-reference">Transaction Reference Number</label><input id="qr-reference" name="reference_number" class="form-control" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100" required></div>
          <div class="w-100"><label class="form-label" for="qr-screenshot">Payment Screenshot</label><input id="qr-screenshot" name="proof" class="form-control" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="qr-file-hint" required><p class="qr-file-hint" id="qr-file-hint">JPEG, PNG or WebP, up to 5 MB.</p></div>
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
  const reference = form.querySelector('#qr-reference');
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

  function showBookingReceived() {
    let confirmation = document.getElementById('booking-confirmation');
    if (!confirmation) {
      confirmation = document.createElement('dialog');
      confirmation.id = 'booking-confirmation';
      confirmation.className = 'booking-confirmation';
      confirmation.setAttribute('aria-labelledby', 'confirmation-title');
      confirmation.innerHTML = `<div class="confirmation-content">
        <div class="confirmation-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l4 4L19 6"></path></svg></div>
        <h2 id="confirmation-title">Booking <em>Received</em></h2>
        <div class="confirmation-reference"><strong>Booking Reference</strong><span id="confirmation-reference"></span></div>
        <p class="confirmation-notice text-center" id="confirmation-notice" role="status"></p>
        <div id="confirmation-summary" class="booking-summary"></div>
        <div class="confirmation-actions"><a href="../../../index.php">Back to Home</a><a href="../../../index.php?view=bookings">View My Bookings</a></div>
      </div>`;
      document.body.append(confirmation);
    }
    const title = confirmation.querySelector('#confirmation-title');
    const emphasis = document.createElement('em'); emphasis.textContent = 'Received';
    title.replaceChildren(document.createTextNode('Booking '), emphasis);
    confirmation.querySelector('#confirmation-reference').textContent = booking.booking_reference || '';
    confirmation.querySelector('#confirmation-notice').textContent = 'Your payment screenshot was received. Your reservation is pending staff verification.';
    const summary = confirmation.querySelector('#confirmation-summary');
    summary.replaceChildren();
    const formatDate = value => {
      const date = new Date(value);
      return value && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' }).format(date) : '';
    };
    const selectedWallet = wallets.find(wallet => wallet.checked);
    const details = [
      ['Room', booking.room_number ? `Room ${booking.room_number}${booking.room_type ? ` (${booking.room_type})` : ''}` : ''],
      ['Check-in', formatDate(booking.scheduled_start)],
      ['Check-out', formatDate(booking.scheduled_end)],
      ['Payment', selectedWallet?.value === 'maya' ? 'Maya' : 'GCash']
    ];
    details.forEach(([label, value]) => {
      if (!value) return;
      const row = document.createElement('div'), caption = document.createElement('span'), text = document.createElement('strong');
      caption.textContent = label; text.textContent = value; row.append(caption, text); summary.append(row);
    });
    const amount = booking.bill?.total ?? booking.total ?? booking.balance;
    if (amount != null && Number.isFinite(Number(amount))) {
      const row = document.createElement('div'), total = document.createElement('strong');
      row.className = 'confirmation-total-row'; total.className = 'confirmation-total';
      total.textContent = `Total: ${new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(amount))}`;
      row.append(total); summary.append(row);
    }
    confirmation.querySelector('#confirmation-pay-qr')?.setAttribute('hidden', '');
    dialog.close();
    if (!confirmation.open) confirmation.showModal();
    title.setAttribute('tabindex', '-1'); title.focus();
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
    button.disabled = !reference.value.trim() || !screenshot.files.length || Boolean(problem) || submitting || submitted || expired;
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
  reference.addEventListener('input', () => updateButton(true));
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
    data.set('reference_number', reference.value.trim());
    data.set('action', 'submit');
    data.set('csrf', panel.dataset.csrf);
    data.set('reservation_id', booking.reservation_id);
    submitting = true;
    clearInterval(interval);
    timer.textContent = 'Submitting';
    timer.setAttribute('aria-label', 'Submitting payment proof');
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
      form.querySelectorAll('input').forEach(input => { input.disabled = true; });
      window.dispatchEvent(new Event('booking-payment-submitted'));
      showBookingReceived();
    } catch (error) {
      if (submitted) {
        if (!dialog.open) dialog.showModal();
        result.textContent = 'Your payment screenshot was submitted and is pending staff verification.';
        followup.hidden = false;
      } else result.textContent = (error.message || 'Could not submit proof.').replace(/\bqrph(?:\s+payment)?\b/gi, 'QR Code Payment');
    } finally {
      submitting = false;
      if (!submitted) {
        const failure = result.textContent;
        timer.setAttribute('aria-label', 'Payment time remaining');
        updateTimer();
        if (!expired) {
          result.textContent = failure;
          interval = setInterval(updateTimer, 1000);
        }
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
