<?php if ($adminPage ?? false): ?>
        <footer class="admin-content-footer"><span>Casa Eskenita | Admin portal</span><span><?= ['reservations' => 'Reservations preview | Data resets on reload', 'rooms' => 'Rooms preview | Data resets on reload', 'guests' => 'Guest records preview | Data resets on reload'][$activeTab ?? 'dashboard'] ?? 'Sample dashboard data' ?></span></footer>
      </main>
    </div>
  </div>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
<?php else: ?>
    <footer id="contact" class="page-width">
      <div class="footer">
    <section class="home-contact footer-contact" aria-labelledby="home-contact-heading">
      <div class="row g-4 align-items-center">
        <div class="col-lg-5">
          <p class="eyebrow">Get in touch</p>
          <h2 id="home-contact-heading">We'd love to <em>hear from you</em></h2>
          <p class="section-copy">Have a question about your stay? We're here to help.</p>
        </div>
        <div class="col-lg-7">
          <div class="home-contact-details">
            <div class="home-contact-item">
              <span class="home-contact-icon"><img src="../../assets/img/icons/pin.svg" alt=""></span>
              <div><span class="home-contact-label">Visit us</span><p>Brgy. San Rafael, Sto. Tomas City, Batangas</p></div>
            </div>
            <div class="home-contact-item">
              <span class="home-contact-icon"><img src="../../assets/img/icons/phone.svg" alt=""></span>
              <div><span class="home-contact-label">Call us</span><a href="tel:+639951701271">+63 995 170 1271</a></div>
            </div>
            <div class="home-contact-item">
              <span class="home-contact-icon"><img src="../../assets/img/icons/email.svg" alt=""></span>
              <div><span class="home-contact-label">Email us</span><a href="mailto:eskenitacasa@gmail.com">eskenitacasa@gmail.com</a></div>
            </div>
          </div>
          <a class="pill pill-green home-contact-link" href="contact.php">See More <span><img src="../../assets/img/icons/arrowdark.svg" alt=""></span></a>
        </div>
      </div>
    </section>
        <div class="footer-links row g-4">
          <div class="col-md-4 footer-brand">
            <a href="../../../index.php" data-home-link aria-label="Casa Eskenita home"><img class="footer-logo" src="../../assets/img/logo/casaeskenita_icon.png" alt="Casa Eskenita"></a>
            <p class="footer-tagline">Your Right Choice.</p>
          </div>
          <div class="col-6 col-md">
            <h3>Explore</h3>
            <ul>
              <li>
                <a href="../../../index.php" data-home-link>Home</a>
              </li>
              <li>
                <a href="rooms.php">Rooms</a>
              </li>
              <li>
                <a href="about.php">About Us</a>
              </li>
              <li>
                <a href="contact.php">Contact Us</a>
              </li>
            </ul>
          </div>
          <div class="col-6 col-md">
            <h3>Guest Support</h3>
            <ul>
              <li>FAQs</li>
              <li>Booking Policy</li>
            </ul>
          </div>
          <div class="col-6 col-md">
            <h3>Legal</h3>
            <ul>
              <li>Terms and Conditions</li>
              <li>Privacy Policy</li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom text-center">
          <span>&copy; 2026 Casa Eskenita. All rights reserved.</span>
        </div>
      </div>
    </footer>
<?php endif; ?>
