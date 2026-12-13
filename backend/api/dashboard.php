<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/api.php';
api_start();
$actor = api_actor(['staff', 'manager', 'owner', 'super_admin']);
try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') api_response(405, ['message' => 'Method not allowed.']);
    $data = with_database_role($actor['role_name'], function (PDO $db) use ($actor) {
        $stmt = $db->prepare('SELECT * FROM casanect.fn_get_occupancy_rate(CAST(? AS bigint),NULL::date)');
        $stmt->execute([$actor['user_id']]);
        $occupancy = $stmt->fetch(PDO::FETCH_ASSOC);
        $stmt = $db->prepare('SELECT * FROM casanect.fn_get_daily_revenue(CAST(? AS bigint),NULL::date)');
        $stmt->execute([$actor['user_id']]);
        $revenue = $stmt->fetch(PDO::FETCH_ASSOC);
        $stmt = $db->prepare('SELECT * FROM casanect.fn_get_reservations(CAST(? AS bigint),NULL::text,NULL::text,NULL::date,NULL::date,10,0)');
        $stmt->execute([$actor['user_id']]);
        $reservations = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $stmt = $db->prepare('SELECT * FROM casanect.fn_get_rooms(CAST(? AS bigint),false)');
        $stmt->execute([$actor['user_id']]);
        $rooms = $stmt->fetchAll(PDO::FETCH_ASSOC);
        return ['occupancy' => $occupancy, 'revenue' => $revenue, 'reservations' => $reservations, 'rooms' => $rooms];
    });
    api_response(200, $data);
} catch (Throwable $error) {
    api_error($error);
}
