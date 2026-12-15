const shell = document.querySelector('#auth-shell');
const formColumn = document.querySelector('#auth-form-column');
const formWrap = document.querySelector('#auth-form-wrap');
const loginView = document.querySelector('#login-view');
const signupView = document.querySelector('#signup-view');
const welcomeLogin = document.querySelector('#welcome-login');
const welcomeSignup = document.querySelector('#welcome-signup');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let switchTimer;

function setResult(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle('is-error', isError && Boolean(message));
}

function setVisible(element, visible) {
  element.hidden = !visible;
  element.inert = !visible;
}

function switchView(mode, instant = false) {
  if (!shell) return;
  const signup = mode === 'signup';
  const noMotion = instant || reducedMotion.matches;
  clearTimeout(switchTimer);
  shell.classList.toggle('reduce-motion', reducedMotion.matches);
  formWrap.classList.toggle('is-changing', !noMotion);
  shell.classList.toggle('is-signup', signup);
  const finishSwitch = () => {
    formColumn.classList.toggle('order-lg-2', signup);
    setVisible(loginView, !signup);
    setVisible(signupView, signup);
    setVisible(welcomeLogin, !signup);
    setVisible(welcomeSignup, signup);
    formWrap.classList.remove('is-changing');
    if (!instant) (signup ? document.querySelector('#signup-heading') : document.querySelector('#login-heading')).scrollIntoView({ block: 'nearest' });
  };
  if (noMotion) finishSwitch();
  else switchTimer = setTimeout(finishSwitch, 180);
}

if (shell) {
  document.querySelectorAll('[data-switch]').forEach((button) => button.addEventListener('click', () => switchView(button.dataset.switch)));
  switchView(new URLSearchParams(window.location.search).get('mode') === 'signup' ? 'signup' : 'login', true);
}

if (new URLSearchParams(window.location.search).get('password_updated') === '1') {
  const feedback = document.querySelector('#user-login-form .auth-result, #admin-login-form .auth-result');
  if (feedback) setResult(feedback, 'Your password has been changed. Please log in with your new password.');
}

document.querySelectorAll('[data-password-toggle]').forEach((button) => {
  button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.passwordToggle);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    if (!button.querySelector('.auth-eye')) button.textContent = show ? 'Hide' : 'Show';
    button.setAttribute('aria-pressed', String(show));
    button.setAttribute('aria-label', `${show ? 'Hide' : 'Show'} ${input.id.includes('confirm') ? 'confirm password' : 'password'}`);
  });
});

function errorFor(input, message) {
  document.getElementById(`${input.id}-error`).textContent = message;
  input.setAttribute('aria-invalid', String(Boolean(message)));
  const ids = (input.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== `${input.id}-error`);
  if (message) ids.push(`${input.id}-error`);
  if (ids.length) input.setAttribute('aria-describedby', ids.join(' '));
  else input.removeAttribute('aria-describedby');
}

function validateInput(input, form) {
  const value = input.value.trim();
  const emailFormat = /^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$/i;
  let message = '';
  if (input.required && !value) message = 'This field is required.';
  else if (value && form.id === 'signup-form' && ['first_name', 'last_name'].includes(input.name) && /(?:^|[\s\-'’])\p{Ll}/u.test(value)) message = 'Start each name with a capital letter.';
  else if (value && input.type === 'email' && (input.validity.typeMismatch || (form.id === 'signup-form' && !emailFormat.test(value)))) message = 'Enter a valid email address, such as name@example.com.';
  else if (value && input.name === 'identifier' && !/^[0-9]{11}$/.test(value)) {
    const email = document.createElement('input');
    email.type = 'email';
    email.value = value;
    if (!email.checkValidity() || (form.id === 'user-login-form' ? !emailFormat.test(value) : !value.includes('@') || /\s/.test(value))) message = 'Enter a valid email address or an 11-digit phone number.';
  } else if (value && input.name === 'phone' && !/^[0-9]{11}$/.test(value)) message = 'Enter exactly 11 digits.';
  else if (value && form.id === 'signup-form' && input.name === 'password' && !/^(?=.*[A-Z])(?=.*[^A-Za-z0-9\s]).{8,}$/.test(input.value)) message = 'Use at least 8 characters, one uppercase letter, and one special character.';
  else if (value && input.name === 'confirm_password' && input.value !== form.elements.password.value) message = 'Passwords do not match.';
  errorFor(input, message);
  return !message;
}

document.querySelectorAll('.auth-form').forEach((form) => {
  const inputs = [...form.querySelectorAll('input:not([type="hidden"])')];
  inputs.forEach((input) => input.addEventListener('input', () => {
    if (form.id === 'signup-form' && input.name === 'phone') input.value = input.value.replace(/[^0-9]/g, '');
    if (form.id === 'signup-form' && ['first_name', 'last_name'].includes(input.name) && input.value.trim()) validateInput(input, form);
    if (input.getAttribute('aria-invalid') === 'true') validateInput(input, form);
    if (input.name === 'password' && form.elements.confirm_password && form.elements.confirm_password.value) validateInput(form.elements.confirm_password, form);
    setResult(form.querySelector('.auth-result'), '');
  }));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const valid = inputs.map((input) => validateInput(input, form));
    if (valid.includes(false)) {
      inputs[valid.indexOf(false)].focus();
      return;
    }
    const registering = form.id === 'signup-form';
    const result = form.querySelector('.auth-result');
    const submit = form.querySelector('[type="submit"]');
    const data = new FormData(form);
    data.set('action', registering ? 'register' : 'login');
    if (!registering) data.set('portal', form.id === 'admin-login-form' ? 'admin' : 'client');
    submit.disabled = true;
    setResult(result, registering ? 'Creating account...' : 'Signing in...');
    try {
      const response = await fetch('../../../backend/api/auth.php', { method: 'POST', body: data });
      const body = await response.json();
      if (!response.ok) {
        const problem = new Error(body.message || 'Sign-in failed.');
        problem.field = body.field;
        throw problem;
      }
      if (registering) {
        const identifier = form.elements.phone.value.trim();
        setResult(result, '');
        form.reset();
        updatePasswordFeedback();
        switchView('login', true);
        document.querySelector('#user-identifier').value = identifier;
        setResult(document.querySelector('#user-login-form .auth-result'), body.message);
        document.querySelector('#user-password').focus();
        submit.disabled = false;
      } else {
        const room = new URLSearchParams(window.location.search).get('booking_room');
        if (body.redirect !== 'admin' && form.id === 'user-login-form' && room && room.trim() && room.trim().length <= 30 && !/[\x00-\x1f\x7f]/.test(room)) {
          const booking = new URL('booking.php', window.location.href);
          booking.searchParams.set('room', room.trim());
          window.location.assign(booking.href);
        } else {
          window.location.assign(body.redirect === 'admin' ? '../admin/dashboard.php' : '../../../index.php');
        }
      }
    } catch (error) {
      const input = registering && ['first_name', 'last_name', 'phone', 'email'].includes(error.field) ? form.elements[error.field] : null;
      if (input) { setResult(result, ''); errorFor(input, error.message); input.focus(); }
      else setResult(result, error.message || 'Sign-in is temporarily unavailable.', true);
      submit.disabled = false;
    }
  });
});
const signupPassword = document.querySelector('#signup-password');
const signupConfirm = document.querySelector('#signup-confirm');

function updatePasswordFeedback() {
  if (!signupPassword || !signupConfirm) return;
  const password = signupPassword.value;
  const requirements = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    special: /[^A-Za-z0-9\s]/.test(password)
  };
  document.querySelectorAll('[data-requirement]').forEach((item) => {
    const met = requirements[item.dataset.requirement];
    item.classList.toggle('is-met', met);
    item.querySelector('span').textContent = met ? '✓' : 'i';
  });
  const match = document.querySelector('#password-match');
  const matches = Boolean(signupConfirm.value) && signupConfirm.value === password;
  match.classList.toggle('is-met', matches);
  match.replaceChildren();
  const icon = document.createElement('span');
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = matches ? '✓' : 'i';
  const message = !signupConfirm.value ? 'Enter your password again' : matches ? 'Passwords match' : 'Passwords do not match';
  match.append(icon, document.createTextNode(` ${message}`));
}

if (signupPassword && signupConfirm) {
  [[signupPassword, '#password-requirements'], [signupConfirm, '#password-match']].forEach(([input, selector]) => {
    const field = input.closest('.auth-field');
    const feedback = document.querySelector(selector);
    field.addEventListener('focusin', () => {
      feedback.classList.add('is-visible');
      feedback.setAttribute('aria-hidden', 'false');
    });
    field.addEventListener('focusout', (event) => {
      if (field.contains(event.relatedTarget)) return;
      feedback.classList.remove('is-visible');
      feedback.setAttribute('aria-hidden', 'true');
    });
  });
  signupPassword.addEventListener('input', updatePasswordFeedback);
  signupConfirm.addEventListener('input', updatePasswordFeedback);
  updatePasswordFeedback();
}
