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
      <p class="eyebrow">We're here to help</p>
      <h1>Let's <em>talk</em></h1>
      <p>Questions about your stay? We'd love to hear from you.</p>
    </section>
    <section class="contact-content">
      <div class="row g-4 g-lg-5">
        <div class="col-lg-5">
          <p class="eyebrow">Get in touch</p>
          <h2>We're just a <em>message away</em></h2>
          <p class="section-copy">Reach out with questions about our rooms, facilities, or your upcoming visit.</p>
          <div class="contact-details">
            <div><span>Visit us</span>
              <p>Brgy. San Rafael, Sto. Tomas City, Batangas</p>
            </div>
            <div><span>Call us</span><a href="tel:+639951701271">+63 995 170 1271</a></div>
            <div><span>Email us</span><a href="mailto:eskenitacasa@gmail.com">eskenitacasa@gmail.com</a></div>
            <div><span>Front desk</span>
              <p>Open 24 hours, daily</p>
            </div>
            <div><span>Social media</span>
              <p>Social media links will be available soon.</p>
            </div>
          </div>
        </div>
        <div class="col-lg-7">
          <div class="inquiry-card">
            <p class="eyebrow">Send an inquiry</p>
            <h2>How can we <em>help?</em></h2>
            <p class="inquiry-intro">Fill in your details and message. Provide an email address or contact number so we can reach you.</p>
            <form id="inquiry-form" novalidate>
              <div class="row g-3">
                <div class="col-12"><label class="form-label" for="full-name">Full name <span aria-hidden="true">*</span></label><input class="form-control" id="full-name" name="name" autocomplete="name" required></div>
                <div class="col-md-6"><label class="form-label" for="email">Email address</label><input class="form-control" id="email" name="email" type="email" autocomplete="email"></div>
                <div class="col-md-6"><label class="form-label" for="phone">Contact number</label><input class="form-control" id="phone" name="phone" type="tel" autocomplete="tel"></div>
                <div class="col-12"><label class="form-label" for="message">Message <span aria-hidden="true">*</span></label><textarea class="form-control" id="message" name="message" rows="6" required aria-describedby="word-count"></textarea>
                  <div id="word-count" class="form-text" aria-live="polite">0 / 500 words</div>
                </div>
              </div>
              <p class="inquiry-note">Your email app will open with your inquiry. Please send it there to reach us.</p>
              <button class="pill pill-green booking-button mt-3" type="submit">Prepare inquiry <span><img src="../../assets/img/icons/arrowdark.svg" alt=""></span></button>
              <div id="inquiry-status" class="alert alert-info mt-3 d-none" role="status"></div>
            </form>
          </div>
        </div>
      </div>
    </section>
  </main>
  <?php include __DIR__ . '/../../includes/footer.php'; ?>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
  <script src="../../assets/js/tabs/contact.js"></script>
</body>

</html>