<?php if ($adminPage ?? false): ?>
  <footer class="admin-content-footer"><div class="admin-footer-brand"><img src="../../assets/img/logo/casaeskenita_icon.png" alt="Casa Eskenita"><span>Casa Eskenita | Admin portal</span></div><span class="admin-footer-section"><?= ['reservations' => 'Reservations & Billing', 'rooms' => 'Rooms & Housekeeping', 'guests' => 'Guest Records', 'inventory' => 'Stock & Supplies', 'cash-audit' => 'Financial Operations', 'staff' => 'Access Governance'][$activeTab ?? 'dashboard'] ?? 'Daily property summary' ?></span></footer>
  </main>
  </div>
  </div>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
  </body>

  </html>
<?php else: ?>
  <footer id="contact" class="page-width">
    <div class="footer">
      <?php if (($currentPage ?? '') !== 'contact'): ?>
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
                  <div><span class="home-contact-label">Visit us</span>
                    <p>Brgy. San Rafael, Sto. Tomas City, Batangas</p>
                  </div>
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
      <?php endif; ?>
      <div class="footer-links row g-4">
        <div class="col-md-4 footer-brand">
          <a href="../../../index.php" data-home-link aria-label="Casa Eskenita home"><img class="footer-logo" src="../../assets/img/logo/casaeskenita_icon.png" alt="Casa Eskenita"></a>
          <p class="footer-tagline">Your Right Choice.</p>
          <div class="footer-social"><span>Follow Us:</span><a href="https://www.facebook.com/p/Casa-Eskenita-100094109153362/" target="_blank" rel="noopener noreferrer" aria-label="Casa Eskenita on Facebook"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5H17V3.9a20 20 0 0 0-2.4-.1c-2.4 0-4.1 1.5-4.1 4.2v2H7.8v3h2.7v8h3Z"></path>
              </svg></a></div>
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
            <li><a href="faqs.php">FAQs</a></li>
            <li><a href="booking-policy.php">Booking Policy</a></li>
          </ul>
        </div>
        <div class="col-6 col-md">
          <h3>Legal</h3>
          <ul>
            <li><a href="terms-and-conditions.php">Terms and Conditions</a></li>
            <li><a href="privacy-policy.php">Privacy Policy</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom text-center">
        <span>&copy; 2026 Casa Eskenita. All rights reserved.</span>
      </div>
    </div>
  </footer>
<?php endif; ?>
