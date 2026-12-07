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
            <span class="rating"><img src="../assets/imgIcon6.svg" alt=""> The Budget Hotel</span>
            <h1>Casa Eskenita</h1>
            <p class="hero-tagline">Your Right Choice.</p>
            <p class="hero-copy">A comfortable, home-like hotel with cozy rooms and warm hospitality to make you feel right at home.</p>
            <div class="d-flex flex-wrap gap-2">
              <a class="pill pill-light" href="rooms.php">Book a Room <span>
                  <img src="../assets/imgIcon7.svg" alt="">
                </span>
              </a>
            </div>
          </div>
          <div class="col-lg-3">
            <a href="booking.php?room=103" class="featured-card" aria-label="View Room 103">
              <img class="featured-image" src="../assets/imgImageDeluxeTwin.png" alt="Standard Deluxe">
              <div class="p-2 pt-3">
                <div class="eyebrow">Featured room</div>
                <h3>Room 103</h3>
                <p class="featured-type">Standard Deluxe</p>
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
      </div>
    </section>
    <section id="about" class="section-space">
      <div class="row g-4 g-lg-5 align-items-stretch">
        <div class="col-lg-5 d-none d-lg-block">
          <div class="about-photo">
            <img src="../assets/imgImageStandardQueen.png" alt="Example of a guest room">
          </div>
        </div>
        <div class="col-lg-7">
          <p class="eyebrow">Property highlights</p>
          <h2>Your comfort <em>begins</em> here</h2>
          <p class="section-copy">Casa Eskenita is a house-like hotel in Sto. Tomas City, offering cozy rooms and a welcoming place to stay for work, travel, or time with family.</p>
          <div class="about-photo about-photo-mobile d-lg-none mt-4">
            <img src="../assets/imgImageStandardQueen.png" alt="Example of a guest room">
          </div>
          <div class="row g-3 mt-4">
            <div class="col-sm-6">
              <article class="highlight highlight-dark">
                <div class="highlight-top">
                  <svg class="highlight-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"></path><path d="M5.5 9.5V21h13V9.5"></path><path d="M9.5 21v-6h5v6"></path></svg>
                </div>
                <h3>A comfortable place to stay</h3>
                <p>Relax in a cozy, home-like space during your visit.</p>
              </article>
            </div>
            <div class="col-sm-6">
              <article class="highlight highlight-dark">
                <div class="highlight-top">
                  <svg class="highlight-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v3m4-3v3M8 6h8l1 3v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9l1-3Z"></path><path d="M10 13h4m-2-2v4"></path></svg>
                </div>
                <h3>Free Amenities</h3>
                <p>Enjoy complimentary shampoo, body wash, and towels, subject to availability.</p>
              </article>
            </div>
            <div class="col-sm-6">
              <article class="highlight highlight-dark">
                <div class="highlight-top">
                  <span class="highlight-icon-circle"><img src="../assets/imgIcon12.svg" alt=""></span>
                </div>
                <h3>Free Wi-Fi</h3>
                <p>Stay connected with complimentary Wi-Fi during your stay.</p>
              </article>
            </div>
            <div class="col-sm-6">
              <article class="highlight highlight-dark">
                <div class="highlight-top">
                  <span class="highlight-icon-circle"><img src="../assets/imgIcon13.svg" alt=""></span>
                </div>
                <h3>Free Parking</h3>
                <p>Enjoy complimentary parking during your stay, making it easier to come and go at your convenience.</p>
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
      <div class="featured-rooms-scroll" role="region" aria-label="Featured rooms, scroll horizontally" tabindex="0">
        <article class="room featured-room-card">
          <div class="room-image">
            <img src="../assets/imgImageStandardQueen.png" alt="Example of Standard Room">
            <span>Standard Room</span>
          </div>
          <div class="room-body">
            <h3>Room 102</h3>
            <div class="tags"><span>Up to 3 guests</span><span>Free Amenities</span></div>
            <div class="room-price"><strong>&#8369;1,450</strong> / night <a href="booking.php?room=102" aria-label="Book room 102">Book</a></div>
          </div>
        </article>
        <article class="room featured-room-card">
          <div class="room-image">
            <img src="../assets/imgImageStandardQueen.png" alt="Example of Standard Room">
            <span>Standard Room</span>
          </div>
          <div class="room-body">
            <h3>Room 104</h3>
            <div class="tags"><span>Up to 3 guests</span><span>Free Amenities</span></div>
            <div class="room-price"><strong>&#8369;1,450</strong> / night <a href="booking.php?room=104" aria-label="Book room 104">Book</a></div>
          </div>
        </article>
        <article class="room featured-room-card">
          <div class="room-image">
            <img src="../assets/imgImageDeluxeTwin.png" alt="Example of Standard Deluxe">
            <span>Standard Deluxe</span>
          </div>
          <div class="room-body">
            <h3>Room 101</h3>
            <div class="tags"><span>Up to 5 guests</span><span>Free Amenities</span></div>
            <div class="room-price"><strong>&#8369;1,850</strong> / night <a href="booking.php?room=101" aria-label="Book room 101">Book</a></div>
          </div>
        </article>
        <article class="room featured-room-card">
          <div class="room-image">
            <img src="../assets/imgImageDeluxeTwin.png" alt="Example of Standard Deluxe">
            <span>Standard Deluxe</span>
          </div>
          <div class="room-body">
            <h3>Room 103</h3>
            <div class="tags"><span>Up to 5 guests</span><span>Free Amenities</span></div>
            <div class="room-price"><strong>&#8369;1,850</strong> / night <a href="booking.php?room=103" aria-label="Book room 103">Book</a></div>
          </div>
        </article>
        <article class="room featured-room-card">
          <div class="room-image">
            <img src="../assets/imgImageEskenitaSuite.png" alt="Example of Garden Suite">
            <span>Garden Suite</span>
          </div>
          <div class="room-body">
            <h3>Room 108</h3>
            <div class="tags"><span>Up to 3 guests</span><span>Free Amenities</span></div>
            <div class="room-price"><strong>&#8369;1,950</strong> / night <a href="booking.php?room=108" aria-label="Book room 108">Book</a></div>
          </div>
        </article>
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
          <p class="section-copy">Explore our cozy rooms and find a comfortable place to stay.</p>
        </div>
      </div>
      <div class="row g-3">
        <div class="col-lg-6">
          <figure class="gallery-main">
            <img src="../assets/imgImageStandardQueen.png" alt="Example of a guest room">
            <figcaption>
              <strong>Cozy rooms</strong>
              <br>A welcoming place to stay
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
              <p class="eyebrow muted">Guest information</p>
              <h3>Comforts for your stay</h3>
              <p>Complimentary shampoo, body wash, and towels are available for guests, subject to stock.</p>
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