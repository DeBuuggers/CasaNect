<!doctype html>
<html lang="en">

<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Casa Eskenita</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="../css/main.css" rel="stylesheet">
</head>

<body>
  <?php $currentPage = 'home';
  include 'navbar.php'; ?>
  <main id="home" class="page-width">
    <section class="hero">
      <div class="hero-content">
        <div class="row align-items-center gy-4 flex-grow-1">
          <div class="col-lg-9">
            <span class="rating">
              <img src="../assets/imgIcon6.svg" alt=""> 4.9 guest rating · Batangas, Philippines</span>
            <h1>Casa Eskenita</h1>
            <p class="hero-tagline">Your Right Choice.</p>
            <p class="hero-copy">Clean, cozy rooms wrapped in a lush tropical garden. Simple comforts, warm Filipino hospitality, and rates that make sense.</p>
            <div class="d-flex flex-wrap gap-2">
              <a class="pill pill-light" href="rooms.php">Book a Room <span>
                  <img src="../assets/imgIcon7.svg" alt="">
                </span>
              </a>
            </div>
          </div>
          <div class="col-lg-3">
            <a href="rooms.php" class="featured-card">
              <img class="featured-image" src="../assets/imgImageDeluxeTwin.png" alt="Standard Deluxe">
              <div class="p-2 pt-3">
                <div class="eyebrow">Featured room</div>
                <h3>Standard Deluxe</h3>
                <div class="d-flex justify-content-between align-items-center">
                  <span>
                    <strong>₱1,850</strong> / night</span>
                  <span class="arrow">
                    <img src="../assets/imgIcon7.svg" alt="">
                  </span>
                </div>
              </div>
            </a>
          </div>
        </div>
        <div class="hero-details row g-3 align-items-center">
          <div class="col-6 col-md">
            <span>Rooms from</span>
            <strong>₱1,450 <small>/ night</small>
            </strong>
          </div>
          <div class="col-6 col-md">
            <span>Check-in</span>
            <strong>2:00 PM</strong>
          </div>
          <div class="col-6 col-md">
            <span>Check-out</span>
            <strong>12:00 NN</strong>
          </div>
          <div class="col-6 col-md">
            <span>Front desk</span>
            <strong>Open 24/7</strong>
          </div>
          <div class="col-md-auto">
            <a class="pill pill-green" href="mailto:eskenitacasa@gmail.com">Message Us <span>
                <img src="../assets/imgIcon8.svg" alt="">
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
    <section id="about" class="section-space">
      <div class="row g-4 g-lg-5 align-items-stretch">
        <div class="col-lg-5">
          <div class="about-photo">
            <img src="../assets/imgHome.png" alt="Garden veranda">
            <div class="about-caption">
              <img src="../assets/imgIcon10.svg" alt="">
              <div>
                <strong>Family-run, locally loved</strong>
                <br>
                <span>Hosted by people who treat you like kin.</span>
              </div>
            </div>
          </div>
        </div>
        <div class="col-lg-7">
          <p class="eyebrow">Property highlights</p>
          <h2>Your comfort <em>begins</em> here</h2>
          <p class="section-copy">Casa Eskenita is a guesthouse built for restful stays, whether you are visiting relatives, travelling for work, or simply taking a break from the city.</p>
          <div class="row g-3 mt-4">
            <div class="col-sm-6">
              <article class="highlight highlight-dark">
                <div class="highlight-top">
                  <img src="../assets/imgIcon10.svg" alt="">
                  <span>01</span>
                </div>
                <h3>Quiet garden setting</h3>
                <p>Wake up to birdsong and greenery, minutes from the town proper.</p>
              </article>
            </div>
            <div class="col-sm-6">
              <article class="highlight">
                <div class="highlight-top">
                  <img src="../assets/imgIcon11.svg" alt="">
                  <span>02</span>
                </div>
                <h3>Breakfast included</h3>
                <p>Filipino breakfast and barako coffee served daily on the veranda.</p>
              </article>
            </div>
            <div class="col-sm-6">
              <article class="highlight">
                <div class="highlight-top">
                  <img src="../assets/imgIcon12.svg" alt="">
                  <span>03</span>
                </div>
                <h3>Fast, free Wi-Fi</h3>
                <p>Reliable fiber connection in every room and common area.</p>
              </article>
            </div>
            <div class="col-sm-6">
              <article class="highlight">
                <div class="highlight-top">
                  <img src="../assets/imgIcon13.svg" alt="">
                  <span>04</span>
                </div>
                <h3>Free secure parking</h3>
                <p>Gated on-site parking with CCTV for all staying guests.</p>
              </article>
            </div>
          </div>
        </div>
      </div>
    </section>
    <section id="rooms" class="section-space">
      <p class="eyebrow">Featured rooms</p>
      <div class="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
        <h2>Choose your <em>room</em></h2>
        <a class="pill pill-border" href="rooms.php">See Available Rooms <span><img src="../assets/imgIcon7.svg" alt=""></span></a>
      </div>
      <p class="rooms-note mb-4">Rates shown are per night for 1–2 overnight stays. Photos are illustrative.</p>
      <div class="row g-3">
        <div class="col-sm-6 col-lg-3">
          <article class="room">
            <div class="room-image"><img src="../assets/imgImageStandardQueen.png" alt="Example of Standard Room"><span>Room 102</span></div>
            <div class="room-body">
              <h3>Standard Room</h3>
              <p>Up to 3 guests</p>
              <div class="tags"><span>2 guests included</span><span>Wi-Fi</span></div>
              <div class="room-price"><strong>&#8369;1,450</strong> / night <a href="booking.php?room=102" aria-label="Book room 102">Book</a></div>
            </div>
          </article>
        </div>
        <div class="col-sm-6 col-lg-3">
          <article class="room">
            <div class="room-image"><img src="../assets/imgImageDeluxeTwin.png" alt="Example of Standard Deluxe"><span>Room 101</span></div>
            <div class="room-body">
              <h3>Standard Deluxe</h3>
              <p>Up to 5 guests</p>
              <div class="tags"><span>2 guests included</span><span>Wi-Fi</span></div>
              <div class="room-price"><strong>&#8369;1,850</strong> / night <a href="booking.php?room=101" aria-label="Book room 101">Book</a></div>
            </div>
          </article>
        </div>
        <div class="col-sm-6 col-lg-3">
          <article class="room">
            <div class="room-image"><img src="../assets/imgImageDeluxeTwin.png" alt="Example of Standard Deluxe"><span>Room 103</span></div>
            <div class="room-body">
              <h3>Standard Deluxe</h3>
              <p>Up to 5 guests</p>
              <div class="tags"><span>2 guests included</span><span>Wi-Fi</span></div>
              <div class="room-price"><strong>&#8369;1,850</strong> / night <a href="booking.php?room=103" aria-label="Book room 103">Book</a></div>
            </div>
          </article>
        </div>
        <div class="col-sm-6 col-lg-3">
          <article class="room">
            <div class="room-image"><img src="../assets/imgImageEskenitaSuite.png" alt="Example of Garden Suite"><span>Room 108</span></div>
            <div class="room-body">
              <h3>Garden Suite</h3>
              <p>Up to 3 guests</p>
              <div class="tags"><span>2 guests included</span><span>Wi-Fi</span></div>
              <div class="room-price"><strong>&#8369;1,950</strong> / night <a href="booking.php?room=108" aria-label="Book room 108">Book</a></div>
            </div>
          </article>
        </div>
      </div>
    </section>
    <section class="section-space">
      <p class="eyebrow">Photographs</p>
      <div class="row align-items-end mb-4">
        <div class="col-md-8">
          <h2>A closer look at<br>
            <em>Casa Eskenita</em>
          </h2>
        </div>
        <div class="col-md-4">
          <p class="section-copy">From our sunlit rooms to the garden veranda, every corner is made for slowing down.</p>
        </div>
      </div>
      <div class="row g-3">
        <div class="col-lg-6">
          <figure class="gallery-main">
            <img src="../assets/imgHome.png" alt="Garden veranda">
            <figcaption>
              <strong>Garden Veranda</strong>
              <br>Breakfast daily, 6:30 to 10:00 AM
            </figcaption>
          </figure>
        </div>
        <div class="col-lg-6">
          <div class="row g-3">
            <div class="col-6">
              <figure class="gallery-small">
                <img src="../assets/imgImageCasaEskenitaGuesthouseAtGoldenHour.png" alt="The house">
                <figcaption>The house</figcaption>
              </figure>
            </div>
            <div class="col-6">
              <figure class="gallery-small">
                <img src="../assets/imgImageEskenitaSuite.png" alt="Eskenita Suite">
                <figcaption>Eskenita Suite</figcaption>
              </figure>
            </div>
            <div class="col-6">
              <figure class="gallery-small">
                <img src="../assets/imgImageDeluxeTwin.png" alt="Deluxe Twin">
                <figcaption>Deluxe Twin</figcaption>
              </figure>
            </div>
            <div class="col-6">
              <figure class="gallery-small">
                <img src="../assets/imgImageStandardQueen.png" alt="Standard Queen">
                <figcaption>Standard Queen</figcaption>
              </figure>
            </div>
          </div>
        </div>
      </div>
    </section>
    <section class="section-space news">
      <p class="eyebrow">Announcements</p>
      <h2 class="mb-4">News from <em>the house</em>
      </h2>
      <div class="row g-3">
        <div class="col-lg-7">
          <article class="promo row g-0 h-100">
            <div class="col-md-6 promo-copy">
              <div class="d-flex justify-content-between">
                <img class="news-icon" src="../assets/imgIcon17.svg" alt="">
                <span class="promo-label">Promo</span>
              </div>
              <div>
                <p class="eyebrow">3 nights or more</p>
                <h3>Stay longer with our 3-night rates</h3>
                <p>Enjoy a lower nightly room rate when you stay for three nights or more.</p>
                <a class="pill pill-light" href="rooms.php">Book a Room <span>
                    <img src="../assets/imgIcon7.svg" alt="">
                  </span>
                </a>
              </div>
            </div>
            <div class="col-md-6">
              <img class="promo-image" src="../assets/imgImageFamilyRoom.png" alt="Family Room">
            </div>
          </article>
        </div>
        <div class="col-lg-5 d-flex flex-column gap-3">
          <article class="news-card update">
            <div class="d-flex justify-content-between">
              <img class="news-icon" src="../assets/imgIcon18.svg" alt="">
              <span class="eyebrow">Update</span>
            </div>
            <div>
              <p class="eyebrow muted">Posted this week</p>
              <h3>Our garden veranda is now open for breakfast</h3>
              <p>Start your mornings with brewed barako coffee and a classic silog plate served from 6:30 to 10:00 AM.</p>
            </div>
          </article>
          <article class="news-card">
            <div class="d-flex justify-content-between">
              <img class="news-icon" src="../assets/imgIcon19.svg" alt="">
              <span class="eyebrow">Notice</span>
            </div>
            <div>
              <p class="eyebrow muted">Ongoing</p>
              <h3>Early check-in available on request</h3>
              <p>Arriving early? Message us ahead of time and we will do our best to have your room ready.</p>
            </div>
          </article>
        </div>
      </div>
    </section>
  </main>
  <?php include 'footer.php'; ?>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
</body>

</html>