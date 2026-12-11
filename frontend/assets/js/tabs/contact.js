const form = document.querySelector('#inquiry-form');
const nameField = document.querySelector('#full-name');
const emailField = document.querySelector('#email');
const phoneField = document.querySelector('#phone');
const messageField = document.querySelector('#message');
const wordCount = document.querySelector('#word-count');
const status = document.querySelector('#inquiry-status');

function validateFields() {
  const words = messageField.value.trim().split(/\s+/).filter(Boolean).length;
  wordCount.textContent = `${words} / 500 words`;
  nameField.setCustomValidity(nameField.value.trim() ? '' : 'Please enter your full name.');
  messageField.setCustomValidity(!messageField.value.trim() ? 'Please enter a message.' : words > 500 ? 'Your message must be 500 words or fewer.' : '');
  emailField.setCustomValidity(!emailField.value.trim() && !phoneField.value.trim() ? 'Please provide an email address or contact number.' : '');
}

form.addEventListener('input', validateFields);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  validateFields();
  if (!form.reportValidity()) return;

  const body = `Full name: ${nameField.value.trim()}\nEmail: ${emailField.value.trim() || 'Not provided'}\nContact number: ${phoneField.value.trim() || 'Not provided'}\n\nMessage:\n${messageField.value.trim()}`;
  const subject = encodeURIComponent('Inquiry for Casa Eskenita');
  window.location.href = `mailto:eskenitacasa@gmail.com?subject=${subject}&body=${encodeURIComponent(body)}`;
  status.textContent = 'Please send the prepared email in your email app. If it did not open, try again or email eskenitacasa@gmail.com directly.';
  status.classList.remove('d-none');
});
