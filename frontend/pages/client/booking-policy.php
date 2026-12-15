<?php
$supportPage = [
  'key' => 'booking',
  'eyebrow' => 'GUEST SUPPORT',
  'title' => 'Booking',
  'accent' => 'Policy',
  'intro' => 'Everything you need to know about reserving a room and planning your stay with us.',
  'section' => 'Your reservation,',
  'section_accent' => 'explained',
  'description' => 'Please review these details before completing your reservation at Casa Eskenita.',
  'sections' => [
    ['title' => 'Reservations and Availability', 'paragraphs' => ['Select your room, package, dates, guest details, and payment method through CasaNect. Room availability is checked for the selected stay, and a reservation may remain pending until the hotel confirms it.', 'Please review your reservation details before submitting. A payment or payment screenshot does not by itself confirm a room.']],
    ['title' => 'Stay Packages and Check-Out', 'paragraphs' => ['The check-out time is fixed for the package you select, even if you arrive late.'], 'list' => ['Overnight: check-in from 2:00 PM; check-out at 12:00 NN on the selected check-out date.', '10-Hour Day Promo: 7:00 AM to 5:00 PM on the same day.', '10-Hour Night Promo: 7:00 PM to 5:00 AM the following day.']],
    ['title' => 'Payments and Verification', 'paragraphs' => ['Cash and debit or credit card payments can be settled at the hotel. Guests paying by card are asked to arrive 45 minutes before their scheduled check-in to allow time for payment.', 'For Maya or GCash QR payments, follow the payment instructions and submit the required screenshot within the displayed 15-minute payment window. Staff review the payment before verification. If the payment window expires after you have paid, contact the hotel for assistance.']],
    ['title' => 'Discounts and Add-Ons', 'paragraphs' => ['Present one valid PWD or Senior Citizen card at check-in for staff verification of the 20% discount. The amount displayed during booking remains at the regular rate until a discount is confirmed; any eligible difference already paid will be returned.', 'Selected add-ons are subject to availability and applicable charges. Contact the front desk if you need an additional item after booking.']],
    ['title' => 'Refund Process', 'paragraphs' => ['Refund requests are assessed using the situations below. Contact the front desk with your booking reference and, if applicable, proof of payment so the hotel can review the request.'], 'list' => ['Duplicate reservations: If two accounts book the same room and duplicate pending reservations appear, the room goes to the reservation confirmed first, regardless of payment method. If the other guest has already paid through Maya, GCash, or QR payment but the room was not confirmed for that guest, the payment will be returned.', 'Confirmed and paid reservations: Once the room is confirmed and payment has been made, the booking is non-refundable, regardless of payment method, except in the room-unavailability situation below or as otherwise required by applicable law.', 'Room unavailable: If the room is out of service or inactive and this affects the guest’s check-in date, any payment already made for the affected reservation will be refunded.']],
    ['title' => 'Questions About Your Booking', 'paragraphs' => ['For changes, payment concerns, or refund assistance, contact the Casa Eskenita front desk at +63 995 170 1271 or eskenitacasa@gmail.com. Staff can explain the next steps for your specific reservation.']],
  ],
];
require __DIR__ . '/faqs.php';
