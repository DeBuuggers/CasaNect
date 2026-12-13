<?php require_once __DIR__ . '/../../../backend/helpers/session.php'; start_app_session(); ?>
<!doctype html>
<html lang="en">

<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Contact Us</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
  <?php include __DIR__ . '/../../includes/styles.php'; ?>
</head>

<body>
  <?php $currentPage = 'contact';
  include __DIR__ . '/../../includes/header.php'; ?>
  <main class="page-width contact-page">
    <section class="contact-banner">
      <p class="eyebrow">Get in touch</p>
      <h1>We'd love to <br><em>hear from you</em></h1>
      <p>Whether you have a question or need assistance, our team is ready to help make your stay more comfortable.</p>
      <a class="pill pill-light contact-banner-button" href="#contact-details">See Contact Details <span><img src="../../assets/img/icons/arrow.svg" alt=""></span></a>
    </section>
    <section class="contact-content" id="contact-details" aria-labelledby="contact-heading">
      <iframe class="contact-map" title="Map search for Casa Eskenita in Santo Tomas, Batangas" src="https://maps.google.com/maps?q=Casa%20Eskenita%2C%20San%20Rafael%2C%20Santo%20Tomas%2C%20Batangas&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
      <div class="contact-info">
        <div class="row g-4 g-lg-5">
          <div class="col-lg-5">
            <p class="eyebrow">Get in touch</p>
            <h2 id="contact-heading">We're here to <em>help</em></h2>
            <p class="section-copy">Get in touch by phone, email, or Facebook for help with your questions and concerns about Casa Eskenita.</p>
            <p class="contact-hours"><span>Front Desk</span><strong>Open 24 hours daily</strong></p>
          </div>
          <div class="col-lg-7">
            <ul class="contact-list">
              <li><span class="contact-icon"><img src="../../assets/img/icons/pin.svg" alt=""></span><div><h3>Visit Us</h3><p>Brgy. San Rafael, Sto. Tomas City, Batangas</p><a href="https://maps.app.goo.gl/8y8UYTMW964XuV4o7" target="_blank" rel="noopener noreferrer">Open in Google Maps</a></div></li>
              <li><span class="contact-icon"><img src="../../assets/img/icons/phone.svg" alt=""></span><div><h3>Call Us</h3><a href="tel:+639951701271">+63 995 170 1271</a></div></li>
              <li><span class="contact-icon"><img src="../../assets/img/icons/email.svg" alt=""></span><div><h3>Email Us</h3><a href="mailto:eskenitacasa@gmail.com">eskenitacasa@gmail.com</a></div></li>
              <li><span class="contact-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5H17V3.9a20 20 0 0 0-2.4-.1c-2.4 0-4.1 1.5-4.1 4.2v2H7.8v3h2.7v8h3Z"></path></svg></span><div><h3>Follow Us</h3><a href="https://www.facebook.com/p/Casa-Eskenita-100094109153362/" target="_blank" rel="noopener noreferrer">Casa Eskenita on Facebook</a></div></li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  </main>
  <?php include __DIR__ . '/../../includes/footer.php'; ?>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
</body>

</html>
