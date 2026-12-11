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
      <h1>Welcome to <em>Casa Eskenita</em></h1>
      <p>Simple comforts, warm hospitality, and a little more room to slow down.</p>
    </section>

    <section class="section-space">
      <div class="row g-4 g-lg-5 align-items-center">
        <div class="col-lg-6">
          <div class="about-story-image">
            <img src="../../assets/img/rooms/imgImageStandardQueen.png" alt="Example of a guest room">
            <div class="about-story-caption">Family-run, locally loved</div>
          </div>
        </div>
        <div class="col-lg-6">
          <p class="eyebrow">Our story</p>
          <h2>A warm welcome, <em>every stay</em></h2>
          <p class="section-copy">Casa Eskenita is a house-like hotel in Sto. Tomas City, Batangas, welcoming guests looking for a comfortable place to stay.</p>
          <p class="section-copy">Whether you are visiting family, travelling for work, or exploring the city, our cozy rooms offer a comfortable place to settle in. We believe a good stay starts with simple comforts and the feeling of being treated like family.</p>
          <a class="pill pill-green mt-4" href="rooms.php">Explore our rooms <span><img src="../../assets/img/icons/imgIcon8.svg" alt=""></span></a>
        </div>
      </div>
    </section>

    <section class="section-space">
      <p class="eyebrow">Made for a comfortable stay</p>
      <h2>The little things <em>that matter</em></h2>
      <div class="row g-3 mt-3">
        <div class="col-sm-6 col-lg-3">
          <article class="highlight highlight-dark">
            <div class="highlight-top"><img src="../../assets/img/icons/imgIcon10.svg" alt=""><span>01</span></div>
            <h3>A comfortable place to stay</h3>
            <p>Settle into a cozy, home-like space.</p>
          </article>
        </div>
        <div class="col-sm-6 col-lg-3">
          <article class="highlight">
            <div class="highlight-top"><img src="../../assets/img/icons/imgIcon18.svg" alt=""><span>02</span></div>
            <h3>Free amenities</h3>
            <p>Complimentary shampoo, body wash, and towels are available, subject to stock.</p>
          </article>
        </div>
        <div class="col-sm-6 col-lg-3">
          <article class="highlight">
            <div class="highlight-top"><img src="../../assets/img/icons/imgIcon12.svg" alt=""><span>03</span></div>
            <h3>Free Wi-Fi</h3>
            <p>Stay connected in your room and in common areas.</p>
          </article>
        </div>
        <div class="col-sm-6 col-lg-3">
          <article class="highlight">
            <div class="highlight-top"><img src="../../assets/img/icons/imgIcon13.svg" alt=""><span>04</span></div>
            <h3>Free parking</h3>
            <p>Free parking is available for guests.</p>
          </article>
        </div>
      </div>
      <p class="about-facilities-note">Separate shared male and female comfort rooms are also available for guests.</p>
    </section>

    <section class="section-space">
      <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <p class="eyebrow">Around the house</p>
          <h2>A closer <em>look</em></h2>
        </div>
        <p class="section-copy">A glimpse of the spaces waiting for you.</p>
      </div>
      <div class="row g-3">
        <div class="col-md-6">
          <figure class="about-gallery-main"><img src="../../assets/img/property/imgImageCasaEskenitaGuesthouseAtGoldenHour.png" alt="Casa Eskenita guesthouse">
            <figcaption>The guesthouse</figcaption>
          </figure>
        </div>
        <div class="col-md-6">
          <div class="row g-3">
            <div class="col-6">
              <figure class="about-gallery-small"><img src="../../assets/img/rooms/imgImageFamilyRoom.png" alt="Example of a guest room">
                <figcaption>A place to unwind</figcaption>
              </figure>
            </div>
            <div class="col-6">
              <figure class="about-gallery-small"><img src="../../assets/img/rooms/imgImageStandardQueen.png" alt="A guest room">
                <figcaption>Guest rooms</figcaption>
              </figure>
            </div>
            <div class="col-6">
              <figure class="about-gallery-small"><img src="../../assets/img/rooms/imgImageDeluxeTwin.png" alt="A twin room">
                <figcaption>Room to relax</figcaption>
              </figure>
            </div>
            <div class="col-6">
              <figure class="about-gallery-small"><img src="../../assets/img/rooms/imgImageEskenitaSuite.png" alt="A suite">
                <figcaption>Our suite</figcaption>
              </figure>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section-space about-visit">
      <div class="row g-4 g-lg-5 align-items-stretch">
        <div class="col-lg-5">
          <p class="eyebrow">Come find us</p>
          <h2>Plan your <em>visit</em></h2>
          <p class="section-copy">Brgy. San Rafael, Sto. Tomas City, Batangas</p>
          <div class="visit-details">
            <div><span>Front desk</span><strong>Open 24 hours, daily</strong></div>
            <div><span>Check-in / Check-out</span><strong>2:00 PM / 12:00 NN</strong></div>
          </div>
          <p class="map-note">The map shows the San Rafael area. Contact us for the exact location and directions.</p>
          <a class="pill pill-green mt-4" href="mailto:eskenitacasa@gmail.com">Get directions <span><img src="../../assets/img/icons/imgIcon8.svg" alt=""></span></a>
        </div>
        <div class="col-lg-7">
          <iframe class="visit-map" title="Map showing San Rafael, Santo Tomas City, Batangas area" src="https://maps.google.com/maps?q=San%20Rafael%2C%20Santo%20Tomas%20City%2C%20Batangas%2C%20Philippines&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
        </div>
      </div>
    </section>
  </main>
  <?php include __DIR__ . '/../../includes/footer.php'; ?>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
</body>

</html>