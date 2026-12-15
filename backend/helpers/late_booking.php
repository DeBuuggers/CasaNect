<?php

declare(strict_types=1);

function create_late_pay_at_hotel_booking(PDO $db, int $actorId, array $data, string $payment, array $quote): array
{
    if (!in_array($payment, ['cash', 'card_debit'], true)) throw new InvalidArgumentException('Choose cash or card at the hotel.');

    $db->exec('RESET ROLE');
    $stmt = $db->prepare('SELECT casanect.int_require_any(CAST(? AS bigint)) AS role, casanect.int_actor_guest_id(CAST(? AS bigint)) AS guest_id');
    $stmt->execute([$actorId, $actorId]);
    $actor = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$actor || $actor['role'] !== 'guest' || !$actor['guest_id']) throw new DomainException('Guest account unavailable.');
    $stmt = $db->prepare('SELECT 1 FROM casanect.guest_profiles WHERE guest_id = CAST(? AS bigint) AND user_id = CAST(? AS bigint) AND NOT is_archived');
    $stmt->execute([$actor['guest_id'], $actorId]);
    if (!$stmt->fetchColumn()) throw new DomainException('Guest account unavailable.');

    $stmt = $db->prepare('SELECT casanect.int_set_actor(CAST(? AS bigint))');
    $stmt->execute([$actorId]);
    $db->query('SELECT casanect.int_expire_holds(NULL::bigint)');
    $stmt = $db->prepare('SELECT w.package_id,w.package_name,w.starts_at,w.ends_at,first_stay.ends_at AS first_checkout,r.room_number FROM casanect.fn_stay_window(CAST(? AS text),CAST(? AS date),CAST(? AS integer)) w CROSS JOIN LATERAL casanect.fn_stay_window(CAST(? AS text),CAST(? AS date),1) first_stay JOIN casanect.rooms r ON r.room_id=CAST(? AS integer)');
    $stmt->execute([$data['package'], $data['date'], $data['nights'], $data['package'], $data['date'], $data['room']]);
    $stay = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$stay || new DateTimeImmutable($stay['first_checkout']) <= new DateTimeImmutable('now')) throw new DomainException('The selected stay has already ended. Please choose another date or package.');

    $stmt = $db->prepare("INSERT INTO casanect.reservations (guest_id,package_id,status,source,payment_option,nights,adults,scheduled_start,scheduled_end,hold_expires_at,hold_warning_at,checkin_reminder_at,created_by) VALUES (CAST(? AS bigint),CAST(? AS integer),'Pending','online',CAST(? AS text),CAST(? AS integer),CAST(? AS integer),CAST(? AS timestamptz),CAST(? AS timestamptz),CAST(? AS timestamptz),NULL,NULL,CAST(? AS bigint)) RETURNING reservation_id AS p_reservation_id,booking_reference AS p_booking_reference");
    $stmt->execute([$actor['guest_id'], $stay['package_id'], $payment, $data['nights'], $data['adults'], $stay['starts_at'], $stay['ends_at'], $stay['first_checkout'], $actorId]);
    $reservation = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$reservation || empty($reservation['p_reservation_id'])) throw new RuntimeException('Reservation result missing.');
    $id = $reservation['p_reservation_id'];

    $stmt = $db->prepare('INSERT INTO casanect.reservation_children (reservation_id,child_age) SELECT CAST(? AS bigint),age::smallint FROM unnest(CAST(? AS integer[])) AS age');
    $stmt->execute([$id, $data['ages']]);
    $stmt = $db->prepare('INSERT INTO casanect.reservation_room_assignments (reservation_id,room_id,starts_at,ends_at,rate_snapshot,is_blocking,assigned_by) VALUES (CAST(? AS bigint),CAST(? AS integer),CAST(? AS timestamptz),CAST(? AS timestamptz),CAST(? AS numeric),true,CAST(? AS bigint))');
    $stmt->execute([$id, $data['room'], $stay['starts_at'], $stay['ends_at'], $quote['unit_rate'], $actorId]);
    $stmt = $db->prepare('INSERT INTO casanect.folios (reservation_id) VALUES (CAST(? AS bigint)) RETURNING folio_id');
    $stmt->execute([$id]);
    $folio = $stmt->fetchColumn();
    if (!$folio) throw new RuntimeException('Could not prepare the booking bill.');
    $multiplier = $data['package'] === 'OVERNIGHT' ? $data['nights'] : 1;
    $stmt = $db->prepare("INSERT INTO casanect.folio_items (folio_id,item_type,description,quantity,unit_price,created_by) VALUES (CAST(? AS bigint),'room_charge',CAST(? AS text),CAST(? AS integer),CAST(? AS numeric),CAST(? AS bigint))");
    $stmt->execute([$folio, sprintf('%s - Room %s (%s)', $stay['package_name'], $stay['room_number'], $data['date']), $multiplier, $quote['unit_rate'], $actorId]);
    if ((int) $quote['extra_persons'] > 0) {
        $stmt = $db->prepare("INSERT INTO casanect.folio_items (folio_id,item_type,description,add_on_id,quantity,unit_price,created_by) VALUES (CAST(? AS bigint),'extra_guest',CAST(? AS text),(SELECT add_on_id FROM casanect.add_ons WHERE add_on_code='EXTRA_GUEST'),CAST(? AS integer),casanect.int_lookup_fee('EXTRA_GUEST'),CAST(? AS bigint))");
        $stmt->execute([$folio, sprintf('Extra guest surcharge (%s extra person(s))', $quote['extra_persons']), (int) $quote['extra_persons'] * $multiplier, $actorId]);
    }

    $stmt = $db->prepare("SELECT casanect.int_notify_roles(ARRAY['staff','manager']::text[],'new_reservation','New booking received',CAST(? AS text),CAST(? AS bigint),'reservation',CAST(? AS bigint),NULL::text,NULL::bigint)");
    $stmt->execute([sprintf('Booking %s for Room %s (%s) was created (%s).', $reservation['p_booking_reference'], $stay['room_number'], $stay['package_name'], strtoupper($payment)), $id, $id]);
    $stmt = $db->prepare("SELECT casanect.int_notify_guest(CAST(? AS bigint),'pay_at_hotel_received','Booking received - please pay at the hotel',CAST(? AS text),CAST(? AS bigint),'reservation',CAST(? AS bigint),NULL::text)");
    $stmt->execute([$actor['guest_id'], sprintf('Your booking %s for Room %s is pending. Please settle payment at the front desk on arrival. The package checkout time remains fixed.', $reservation['p_booking_reference'], $stay['room_number']), $id, $id]);
    $db->exec('SET LOCAL ROLE casanect_guest');
    return $reservation;
}
