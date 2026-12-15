<?php
require_once __DIR__ . '/../../../backend/helpers/session.php';
start_app_session();

$supportPage = $supportPage ?? [
  'key' => 'faqs',
  'eyebrow' => 'GUEST SUPPORT',
  'title' => 'Frequently Asked',
  'accent' => 'Questions',
  'intro' => 'Find helpful answers about reservations, payments, and your stay at Casa Eskenita.',
  'section' => 'How can we',
  'section_accent' => 'help?',
  'description' => 'Explore the questions guests ask most often before booking and checking in.',
  'faq' => true,
  'sections' => [
    ['title' => 'How do I reserve a room?', 'paragraphs' => ['Choose a room on the Rooms page, select your stay package and dates, enter your guest details, and choose a payment method. Review your details before confirming your booking.']],
    ['title' => 'When is my booking confirmed?', 'paragraphs' => ['A reservation may be pending while the hotel reviews it or verifies payment. Check My Bookings and your notifications for updates. A payment submission alone does not mean the reservation is confirmed.']],
    ['title' => 'What payment methods can I use?', 'paragraphs' => ['You can choose cash or debit/credit card at the hotel, or pay through the available Maya and GCash QR code option. QR payment proof is reviewed by staff. For card payments, please arrive 45 minutes before your scheduled check-in to settle your payment.']],
    ['title' => 'What are the check-in and check-out times?', 'paragraphs' => ['Overnight stays run from 2:00 PM check-in to 12:00 NN check-out. The 10-hour day promo runs from 7:00 AM to 5:00 PM, and the night promo runs from 7:00 PM to 5:00 AM the next day. Your selected package has a fixed check-out time, even if you arrive late.']],
    ['title' => 'Can I get a refund?', 'paragraphs' => ['Confirmed and paid bookings are subject to the hotel’s no-refund policy. Refunds are available in the specific duplicate-booking or room-unavailability situations described in the Booking Policy.']],
    ['title' => 'How do PWD and Senior Citizen discounts work?', 'paragraphs' => ['Present one valid PWD or Senior Citizen card at check-in for staff verification of the 20% discount. The booking amount shown remains at the regular rate until the discount is confirmed; any eligible difference already paid will be returned.']],
    ['title' => 'Can I request add-ons?', 'paragraphs' => ['Available add-ons can be selected while booking. For an additional request after booking, contact the front desk; availability and applicable charges depend on the item.']],
    ['title' => 'How do I contact Casa Eskenita?', 'paragraphs' => ['Our front desk is open 24 hours daily. Call +63 995 170 1271 or email eskenitacasa@gmail.com for booking questions and assistance.']],
  ],
];
$supportLinks = [
  'faqs' => ['FAQs', 'faqs.php'],
  'booking' => ['Booking Policy', 'booking-policy.php'],
  'terms' => ['Terms and Conditions', 'terms-and-conditions.php'],
  'privacy' => ['Privacy Policy', 'privacy-policy.php'],
];
$escape = static fn($value) => htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= $escape($supportPage['title'] . ' ' . $supportPage['accent']) ?> | Casa Eskenita</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
  <?php include __DIR__ . '/../../includes/styles.php'; ?>
  <style>
    .support-page { padding-top: clamp(18px, 3vw, 32px); padding-bottom: clamp(48px, 7vw, 90px); }
    .support-hero { position: relative; overflow: hidden; padding: clamp(32px, 6vw, 76px); border-radius: clamp(24px, 3vw, 34px); background: linear-gradient(90deg, rgba(21, 41, 31, .96), rgba(21, 41, 31, .65)), url('../../assets/img/banner.JPG') center / cover; color: #fff; }
    .support-hero::after { content: ''; position: absolute; right: -90px; bottom: -170px; width: clamp(220px, 35vw, 430px); aspect-ratio: 1; border: 1px solid #ffffff25; border-radius: 50%; box-shadow: 0 0 0 35px #ffffff08, 0 0 0 70px #ffffff06; pointer-events: none; }
    .support-hero > * { position: relative; z-index: 1; }
    .support-hero .eyebrow { display: inline-flex; width: fit-content; margin: 0; padding: 8px 12px; border: 1px solid #ffffff45; border-radius: 999px; background: #ffffff18; color: #e8f2e7; }
    .support-hero h1 { max-width: 850px; margin: 16px 0; color: #fff; font: 400 clamp(39px, 6vw, 76px)/1.08 Gambetta, Georgia, serif; }
    .support-hero h1 em { color: #d8ead6; }
    .support-hero p:last-child { max-width: 620px; margin: 0; color: #e1ece2; font-size: clamp(14px, 1.2vw, 16px); line-height: 1.7; }
    .support-layout { display: flex; align-items: flex-start; flex-wrap: wrap; gap: 22px; margin-top: clamp(22px, 4vw, 42px); }
    .support-sidebar { flex: 1 1 220px; min-width: min(100%, 220px); }
    .support-content { flex: 3 1 530px; min-width: min(100%, 280px); }
    .support-nav, .support-help, .support-content { padding: clamp(20px, 3vw, 32px); border: 1px solid #dbe8dc; border-radius: 24px; background: #fff; box-shadow: 0 12px 35px #1f3b2c08; }
    .support-nav h2, .support-help h2 { margin: 0 0 14px; color: #1f3b2c; font: 400 24px/1.2 Gambetta, Georgia, serif; }
    .support-nav ul { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; }
    .support-nav a { display: block; padding: 12px 15px; border-radius: 14px; color: #42644d; font-size: 13px; font-weight: 600; text-decoration: none; transition: background .2s, color .2s, transform .2s; }
    .support-nav a:is(:hover, :focus-visible) { background: #edf5eb; color: #1f3b2c; }
    .support-nav a[aria-current=page] { background: #1f3b2c; color: #fff; }
    .support-help { margin-top: 14px; background: #eff6ed; }
    .support-help p { margin: 0 0 16px; color: #607b67; font-size: 13px; line-height: 1.7; }
    .support-page .support-help a { display: inline-flex; align-items: center; justify-content: space-between; gap: 16px; width: fit-content; max-width: 100%; padding: 6px 6px 6px 18px; border: 1px solid #1f3b2c; border-radius: 999px; background: #1f3b2c; color: #fff; font-size: 13px; font-weight: 600; line-height: 1.2; text-decoration: none; transition: transform .2s, background .2s; }
    .support-page .support-help a span { display: grid; flex: 0 0 34px; width: 34px; height: 34px; place-items: center; border-radius: 50%; background: #fff; }
    .support-page .support-help a img { width: 15px; height: 15px; }
    .support-page .support-help a:is(:hover, :focus-visible) { transform: scale(1.03); background: #315b41; color: #fff; }
    .support-content > h2 { margin: 0; color: #1f3b2c; font: 400 clamp(29px, 3vw, 40px)/1.2 Gambetta, Georgia, serif; }
    .support-content > h2 em { color: #456f54; font-weight: 400; }
    .support-intro { max-width: 100%; margin: 12px 0 24px; color: #6b8070; font-size: clamp(13px, 1vw, 14px); line-height: 1.7; overflow-wrap: anywhere; }
    .support-section { margin-top: 12px; padding: clamp(18px, 2.5vw, 24px); border: 1px solid #dfeae0; border-radius: 18px; background: #f8fbf7; }
    .support-section h3 { margin: 0 0 12px; color: #1f3b2c; font: 400 clamp(21px, 2vw, 25px)/1.3 Gambetta, Georgia, serif; overflow-wrap: anywhere; }
    .support-section p, .support-section li { color: #526b59; font-size: 14px; line-height: 1.8; overflow-wrap: anywhere; }
    .support-section p { margin: 0 0 10px; }
    .support-section p:last-child { margin-bottom: 0; }
    .support-section ul { display: grid; gap: 8px; margin: 10px 0 0; padding-left: 20px; }
    .support-section li::marker { color: #648b6b; }
    .support-section a { color: #315e43; font-size: 14px; font-weight: 600; text-underline-offset: 3px; }
    .support-faq { margin-top: 10px; padding: 0 clamp(16px, 2vw, 22px); border: 1px solid #dfeae0; border-radius: 18px; background: #f8fbf7; transition: border-color .2s, background .2s; }
    .support-faq[open] { border-color: #b9d2ba; background: #eff6ed; }
    .support-faq summary { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 18px 0; color: #1f3b2c; font-size: 15px; font-weight: 600; line-height: 1.5; list-style: none; cursor: pointer; }
    .support-faq summary::-webkit-details-marker { display: none; }
    .support-faq summary::after { content: '+'; display: grid; flex: 0 0 32px; width: 32px; height: 32px; place-items: center; border: 1px solid #d5e6d6; border-radius: 50%; background: #f1f7ef; color: #315b41; font-size: 20px; font-weight: 400; }
    .support-faq[open] summary::after { content: '−'; background: #1f3b2c; color: #fff; }
    .support-faq p { max-width: 70ch; margin: 0 0 18px; color: #526b59; font-size: 14px; line-height: 1.8; overflow-wrap: anywhere; }
    .support-page :is(a, summary):focus-visible { outline: 2px solid #6f9d79; outline-offset: 3px; }
  </style>
</head>
<body>
  <?php $currentPage = ''; include __DIR__ . '/../../includes/header.php'; ?>
  <main class="page-width support-page">
    <section class="support-hero" aria-labelledby="support-title">
      <p class="eyebrow"><?= $escape($supportPage['eyebrow']) ?></p>
      <h1 id="support-title"><?= $escape($supportPage['title']) ?> <em><?= $escape($supportPage['accent']) ?></em></h1>
      <p><?= $escape($supportPage['intro']) ?></p>
    </section>
    <div class="support-layout">
      <aside class="support-sidebar">
        <nav class="support-nav" aria-label="Guest information">
          <h2>Guest Information</h2>
          <ul><?php foreach ($supportLinks as $key => [$label, $href]): ?><li><a href="<?= $escape($href) ?>"<?= $supportPage['key'] === $key ? ' aria-current="page"' : '' ?>><?= $escape($label) ?></a></li><?php endforeach; ?></ul>
        </nav>
        <section class="support-help"><h2>Need a hand?</h2><p>Our front desk is here to help with your questions and concerns.</p><a href="contact.php">Contact Us <span aria-hidden="true"><img src="../../assets/img/icons/arrowdark.svg" alt=""></span></a></section>
      </aside>
      <section class="support-content" aria-labelledby="support-content-title">
        <h2 id="support-content-title"><?= $escape($supportPage['section']) ?> <em><?= $escape($supportPage['section_accent']) ?></em></h2>
        <p class="support-intro"><?= $escape($supportPage['description']) ?></p>
        <?php foreach ($supportPage['sections'] as $section): ?>
          <?php if ($supportPage['faq'] ?? false): ?>
            <details class="support-faq"><summary><?= $escape($section['title']) ?></summary><?php foreach ($section['paragraphs'] as $paragraph): ?><p><?= $escape($paragraph) ?></p><?php endforeach; ?></details>
          <?php else: ?>
            <section class="support-section"><h3><?= $escape($section['title']) ?></h3><?php foreach ($section['paragraphs'] ?? [] as $paragraph): ?><p><?= $escape($paragraph) ?></p><?php endforeach; ?><?php if (!empty($section['list'])): ?><ul><?php foreach ($section['list'] as $item): ?><li><?= $escape($item) ?></li><?php endforeach; ?></ul><?php endif; ?><?php if (!empty($section['link'])): ?><a href="<?= $escape($section['link'][1]) ?>" target="_blank" rel="noopener noreferrer"><?= $escape($section['link'][0]) ?> &rarr;</a><?php endif; ?></section>
          <?php endif; ?>
        <?php endforeach; ?>
      </section>
    </div>
  </main>
  <?php include __DIR__ . '/../../includes/footer.php'; ?>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
