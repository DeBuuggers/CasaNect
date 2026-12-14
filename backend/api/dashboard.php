<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/api.php';
require_once __DIR__ . '/../helpers/reservation-list.php';
api_start();
$actor = api_actor(['staff', 'manager', 'owner', 'super_admin']);
try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') api_response(405, ['message' => 'Method not allowed.']);
    if (($_GET['action'] ?? '') === 'rooms') {
        $rooms = with_database_role($actor['role_name'], function (PDO $db) use ($actor) {
            $stmt = $db->prepare('SELECT * FROM casanect.fn_get_rooms(CAST(? AS bigint),false)');
            $stmt->execute([$actor['user_id']]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        });
        api_response(200, ['rooms' => $rooms]);
    }
    $data = with_database_role($actor['role_name'], function (PDO $db) use ($actor) {
        $stmt = $db->prepare('SELECT * FROM casanect.fn_get_occupancy_rate(CAST(? AS bigint),NULL::date)');
        $stmt->execute([$actor['user_id']]);
        $occupancy = $stmt->fetch(PDO::FETCH_ASSOC);
        $stmt = $db->prepare('SELECT * FROM casanect.fn_get_daily_revenue(CAST(? AS bigint),NULL::date)');
        $stmt->execute([$actor['user_id']]);
        $revenue = $stmt->fetch(PDO::FETCH_ASSOC);
        $allReservations = visible_staff_reservations($db, (int) $actor['user_id']);
        $reservations = array_slice($allReservations, 0, 200);
        $stmt = $db->prepare('SELECT * FROM casanect.fn_get_rooms(CAST(? AS bigint),false)');
        $stmt->execute([$actor['user_id']]);
        $rooms = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $roomTypes = [];
        foreach ($rooms as $room) $roomTypes[(string) $room['room_number']] = $room['type_name'];
        $categories = [];
        foreach ($allReservations as $reservation) {
            $type = $roomTypes[(string) $reservation['room_number']] ?? 'Other';
            $categories[$type] = ($categories[$type] ?? 0) + 1;
        }
        $stmt = $db->prepare("SELECT r.*,f.refunds FROM generate_series(casanect.fn_business_date() - 29, casanect.fn_business_date(), interval '1 day') AS d(day) CROSS JOIN LATERAL casanect.fn_get_daily_revenue(CAST(? AS bigint), d.day::date) r CROSS JOIN LATERAL (SELECT COALESCE(sum(e.amount),0) AS refunds FROM casanect.fn_get_payment_events(CAST(? AS bigint),d.day::date,d.day::date) e WHERE e.event_type='refund') f ORDER BY d.day");
        $stmt->execute([$actor['user_id'], $actor['user_id']]);
        return ['occupancy' => $occupancy, 'revenue' => $revenue, 'revenue_history' => $stmt->fetchAll(PDO::FETCH_ASSOC), 'reservations' => $reservations, 'rooms' => $rooms, 'room_type_counts' => $categories];
    });
    api_response(200, $data);
} catch (Throwable $error) {
    api_error($error);
}
