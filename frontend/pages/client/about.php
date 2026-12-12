<!doctype html>
<html lang="en">

<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>About Us</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
  <?php include __DIR__ . '/../../includes/styles.php'; ?>
</head>

<body>
  <?php $currentPage = 'about';
  include __DIR__ . '/../../includes/header.php'; ?>
  <main class="page-width about-page">
    <section class="about-banner">
      <p class="eyebrow">A place to feel at home</p>
      <h1>Welcome to <br><em>Casa Eskenita</em></br></h1>
      <p>Get to know Casa Eskenita, a home turned hotel where warm hospitality and simple comforts make every stay feel like home.</p>
      <a class="pill pill-light about-banner-button" href="#our-story">Discover Our Story <span><img src="../../assets/img/icons/arrow.svg" alt=""></span></a>
    </section>

    <section class="section-space" id="our-story">
      <div class="about-story-card"><div class="row g-4 g-lg-5 align-items-center">
        <div class="col-lg-6 order-2 order-lg-1">
          <div class="about-story-image">
            <img src="../../assets/img/rooms/imgImageStandardQueen.png" alt="Example of a guest room">
          </div>
        </div>
        <div class="col-lg-6 order-1 order-lg-2">
          <p class="eyebrow">Our Story</p>
          <h2>A warm welcome, <em>every stay</em></h2>
          <p class="section-copy">Every great stay begins with a place that feels like home. Established in 2016, Casa Eskenita began as a house that the Panganiban family, who are natives of Santo Tomas, Batangas, transformed into a cozy and welcoming hotel. Located in San Rafael, Sto. Tomas City, Batangas, it was built around a simple vision: to provide guests with a comfortable place to stay while preserving the warmth and familiarity of a home.</p>
          <p class="section-copy">Over the years, Casa Eskenita has welcomed many guests who have enjoyed memorable stays through its clean and well-maintained rooms, friendly and accommodating staff, peaceful atmosphere, and genuine hospitality. Whether you are visiting family, traveling for work, exploring the city, or simply looking for a place to unwind, we strive to make every stay a pleasant experience.</p>
          <p class="section-copy">At Casa Eskenita, we believe that hospitality goes beyond providing a place to sleep. It is about making every guest feel welcome, cared for, and right at home.</p>
          <a class="pill pill-green mt-4 about-action" href="rooms.php">Explore Our Rooms <span><img src="../../assets/img/icons/arrowdark.svg" alt=""></span></a>
        </div>
      </div></div>
    </section>

    <section class="section-space">
      <p class="eyebrow">Made for a Comfortable Stay</p>
      <h2>The little things <em>that matter</em></h2>
      <div class="row g-3 mt-3">
        <div class="col-sm-6 col-lg-3">
          <article class="highlight highlight-dark">
            <div class="highlight-top"><svg class="highlight-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5M5.5 9.5V21h13V9.5M9.5 21v-6h5v6"></path></svg></div>
            <h3>A comfortable place to stay</h3>
            <p>Settle into a cozy, home-like space.</p>
          </article>
        </div>
        <div class="col-sm-6 col-lg-3">
          <article class="highlight highlight-dark">
            <div class="highlight-top"><svg class="highlight-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v3m4-3v3M8 6h8l1 3v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9l1-3ZM10 13h4m-2-2v4"></path></svg></div>
            <h3>Free Amenities</h3>
            <p>Complimentary shampoo, body wash, and towels are available, subject to stock.</p>
          </article>
        </div>
        <div class="col-sm-6 col-lg-3">
          <article class="highlight highlight-dark">
            <div class="highlight-top"><span class="highlight-icon-circle"><img src="../../assets/img/icons/wifi.svg" alt=""></span></div>
            <h3>Free Wi-Fi &amp; Cable TV</h3>
            <p>Stay connected and enjoy cable TV during your stay.</p>
          </article>
        </div>
        <div class="col-sm-6 col-lg-3">
          <article class="highlight highlight-dark">
            <div class="highlight-top"><span class="highlight-icon-circle"><img src="../../assets/img/icons/car.svg" alt=""></span></div>
            <h3>Free Parking</h3>
            <p>Free parking is available for guests.</p>
          </article>
        </div>
      </div>
      <p class="about-facilities-note"><strong>Standard Rooms</strong> have access to shared male and female comfort rooms. The <strong>Garden Suite</strong> has a private comfort room.</p>
    </section>

    <section class="section-space">
      <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <p class="eyebrow">Around the House</p>
          <h2>A closer <em>look</em></h2>
        </div>
      </div>
      <div class="row g-3">
        <div class="col-6 col-lg-4">
          <figure class="about-gallery-item"><img src="../../assets/img/property/imgImageCasaEskenitaGuesthouseAtGoldenHour.png" alt="Illustrative hotel exterior">
            <figcaption>The Exterior</figcaption>
          </figure>
        </div>
        <div class="col-6 col-lg-4">
          <figure class="about-gallery-item"><img src="../../assets/img/rooms/imgImageFamilyRoom.png" alt="Illustrative hotel interior">
            <figcaption>The Interior</figcaption>
          </figure>
        </div>
        <div class="col-6 col-lg-4">
          <figure class="about-gallery-item"><img src="../../assets/img/rooms/imgImageStandardQueen.png" alt="Example of a Standard Room">
            <figcaption>Standard Room</figcaption>
          </figure>
        </div>
        <div class="col-6 col-lg-4">
          <figure class="about-gallery-item"><img src="../../assets/img/rooms/imgImageDeluxeTwin.png" alt="Example of a Standard Deluxe room">
            <figcaption>Standard Deluxe</figcaption>
          </figure>
        </div>
        <div class="col-6 col-lg-4">
          <figure class="about-gallery-item"><img src="../../assets/img/rooms/imgImageEskenitaSuite.png" alt="Example of a Garden Suite">
            <figcaption>Garden Suite</figcaption>
          </figure>
        </div>
        <div class="col-6 col-lg-4">
          <figure class="about-gallery-item">
            <img src="../../assets/img/property/parking-illustration.png" alt="Illustrative image of a parking area">
            <figcaption>Parking</figcaption>
          </figure>
        </div>
      </div>
    </section>

    <section class="section-space about-visit">
      <div class="row g-4 g-lg-5 align-items-stretch">
        <div class="col-lg-5">
          <p class="eyebrow">Come Find Us</p>
          <h2>We're here to <em>help</em></h2>
          <div class="visit-details">
            <div class="visit-location"><span>Location</span><p>Brgy. San Rafael, Sto. Tomas City, Batangas</p></div>
            <div class="visit-hours"><span>Front Desk</span><strong>Open 24 hours daily</strong></div>
            <div class="visit-contact"><span>Follow Us on:</span><a class="visit-social" href="https://www.facebook.com/p/Casa-Eskenita-100094109153362/" target="_blank" rel="noopener noreferrer" aria-label="Casa Eskenita on Facebook"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5H17V3.9a20 20 0 0 0-2.4-.1c-2.4 0-4.1 1.5-4.1 4.2v2H7.8v3h2.7v8h3Z"></path></svg></a></div>
            <div class="visit-contact"><span>Email Us:</span><a class="visit-email" href="mailto:eskenitacasa@gmail.com">eskenitacasa@gmail.com</a></div>
          </div>
          <a class="pill pill-green mt-4 about-action" href="contact.php">Contact Us <span><img src="../../assets/img/icons/arrowdark.svg" alt=""></span></a>
        </div>
        <div class="col-lg-7">
          <iframe class="visit-map" title="Map search for Casa Eskenita in Santo Tomas, Batangas" src="https://maps.google.com/maps?q=Casa%20Eskenita%2C%20San%20Rafael%2C%20Santo%20Tomas%2C%20Batangas&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
        </div>
      </div>
    </section>
  </main>
  <?php include __DIR__ . '/../../includes/footer.php'; ?>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
</body>

</html>
