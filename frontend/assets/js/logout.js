document.querySelectorAll('.logout-form').forEach((form) => {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    try {

      const endpoint = new URL(form.getAttribute('action'), document.baseURI);
      const response = await fetch(endpoint, { method: 'POST', body: new FormData(form) });
      if (!(response.headers.get('content-type') || '').includes('application/json')) {
        throw new Error('Could not log out. Please refresh the page and try again.');
      }
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'Could not log out.');
      window.location.assign(body.redirect === 'admin' ? '../admin/admin-login.php' : '../../../index.php');
    } catch (error) {
      button.disabled = false;
      const message = document.createElement('p');
      message.setAttribute('role', 'alert');
      message.textContent = error.message || 'Could not log out. Please try again.';
      form.querySelector('[role="alert"]')?.remove();
      form.append(message);
    }
  });
});
