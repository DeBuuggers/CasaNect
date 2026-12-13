(() => {
  const panel = document.getElementById('profile-panel');
  if (!panel) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'booking-confirmation';
  dialog.setAttribute('aria-labelledby', 'qr-dialog-title');
  dialog.innerHTML = `<div class="confirmation-content">
    <h2 id="qr-dialog-title">QRPh payment</h2>
    <p data-qr-booking></p><p data-qr-timer role="status"></p>
    <p>Choose your payment app and scan the corresponding QR code. Upload a screenshot and the transaction reference; staff will verify it at the hotel.</p>
    <label for="qr-wallet">Payment app</label><select id="qr-wallet" class="form-control"><option value="">Select payment app</option><option value="gcash">GCash</option><option value="maya">Maya</option></select>
    <img data-qr-image alt="" hidden style="max-width:100%;max-height:320px;object-fit:contain;margin:1rem auto">
    <form data-qr-form>
      <label for="qr-reference">Payment transaction reference</label><input id="qr-reference" name="reference_number" class="form-control" maxlength="100" required>
      <label for="qr-screenshot">Payment screenshot (JPEG, PNG or WebP; up to 5 MB)</label><input id="qr-screenshot" name="proof" class="form-control" type="file" accept="image/jpeg,image/png,image/webp" required>
      <p data-qr-result role="status"></p><button class="pill pill-green" type="submit">Submit payment proof</button>
    </form>
    <button type="button" class="btn btn-outline-secondary mt-3" data-qr-close>Close</button>
  </div>`;
  document.body.append(dialog);
  const form = dialog.querySelector('[data-qr-form]');
  const timer = dialog.querySelector('[data-qr-timer]');
  const result = dialog.querySelector('[data-qr-result]');
  const wallet = dialog.querySelector('#qr-wallet');
  const image = dialog.querySelector('[data-qr-image]');
  const button = form.querySelector('[type="submit"]');
  let booking, interval;
  function updateTimer() {
    const remaining = Math.max(0, Math.ceil((Date.parse(booking.hold_expires_at) - Date.now()) / 1000));
    timer.textContent = remaining ? `Time remaining: ${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}` : 'The payment window has expired. Do not send payment; make a new reservation.';
    if (!remaining) button.disabled = true;
  }
  wallet.addEventListener('change', () => {
    image.hidden = !wallet.value;
    if (wallet.value) {
      image.src = `../../assets/img/property/${wallet.value}_qrph.jpg`;
      image.alt = `${wallet.value === 'maya' ? 'Maya' : 'GCash'} QRPh payment code`;
    }
  });
  dialog.querySelector('[data-qr-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => clearInterval(interval));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!wallet.value) { result.textContent = 'Select the payment app used.'; wallet.focus(); return; }
    if (Date.parse(booking.hold_expires_at) <= Date.now()) { updateTimer(); return; }
    const data = new FormData(form);
    data.set('action', 'submit');
    data.set('csrf', panel.dataset.csrf);
    data.set('reservation_id', booking.reservation_id);
    button.disabled = true;
    result.textContent = 'Submitting proof…';
    try {
      const response = await fetch('../../../backend/api/payments.php', { method: 'POST', body: data });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'Could not submit proof.');
      clearInterval(interval);
      timer.textContent = '';
      result.textContent = body.message;
      form.querySelectorAll('input').forEach(input => { input.disabled = true; });
      document.querySelector('#confirmation-pay-qr')?.setAttribute('hidden', '');
      window.dispatchEvent(new Event('booking-payment-submitted'));
    } catch (error) {
      result.textContent = error.message || 'Could not submit proof.';
      button.disabled = false;
      updateTimer();
    }
  });
  window.QrPayment = {
    open(details) {
      booking = details;
      form.reset();
      form.querySelectorAll('input').forEach(input => { input.disabled = false; });
      button.disabled = false;
      result.textContent = '';
      image.hidden = true;
      dialog.querySelector('[data-qr-booking]').textContent = `Booking ${booking.booking_reference} · Amount due: ${new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(booking.balance))}`;
      updateTimer();
      clearInterval(interval);
      interval = setInterval(updateTimer, 1000);
      dialog.showModal();
    }
  };
})();
