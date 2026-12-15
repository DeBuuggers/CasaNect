<?php

declare(strict_types=1);
require_once __DIR__ . '/../config/connect.php';

function public_room_catalog(PDO $db): array
{
    $stmt = $db->query('SELECT r.*, array_to_json(r.photos) AS photos, array_to_json(r.amenities) AS amenities FROM casanect.fn_get_rooms(NULL::bigint, false) r');
    $rooms = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($rooms as &$room) {
        $room['photos'] = public_room_photos($room, json_decode($room['photos'], true) ?: []);
        $room['amenities'] = json_decode($room['amenities'], true) ?: [];
    }
    unset($room);
    return $rooms;
}

function public_featured_rooms(array $catalog): array
{
    $preferred = [];
    $remaining = [];
    foreach ($catalog as $room) {
        if (in_array($room['is_featured'], [true, 1, '1', 't'], true)) {
            $preferred[] = $room;
        } else {
            $remaining[] = $room;
        }
    }
    return array_slice(array_merge($preferred, $remaining), 0, 5);
}

function public_room_escape($value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

function public_room_fallback(array $room): string
{
    $images = [
        '101' => 'Room101.JPG', '102' => 'Room102.JPG', '103' => 'Room103.JPG',
        '104' => 'Room104.JPG', '108' => 'Room108.jpg', '201' => 'Room201.JPG',
        '202' => 'Room202.JPG', '203' => 'Room203.JPG',
    ];
    return '../../assets/img/' . ($images[(string) ($room['room_number'] ?? '')] ?? 'Exterior.JPG');
}

function public_room_photos(array $room, array $photos): array
{
    $legacy = ['imgImageStandardQueen.png', 'imgImageDeluxeTwin.png', 'imgImageEskenitaSuite.png', 'imgImageFamilyRoom.png'];
    $photos = array_values(array_filter($photos, static function ($photo) use ($legacy): bool {
        if (!is_string($photo) || $photo === '') return false;
        $path = parse_url($photo, PHP_URL_PATH) ?: '';
        return !in_array(basename($path), $legacy, true) && !preg_match('~^/assets/rooms/[0-9]+\.(?:jpe?g|png|webp)$~iD', $path);
    }));
    return $photos ?: [public_room_fallback($room)];
}

function public_room_photo(array $room): string
{
    return $room['photos'][0] ?? public_room_fallback($room);
}

function public_room_price($amount): string
{
    $amount = (float) $amount;
    return number_format($amount, floor($amount) === $amount ? 0 : 2);
}
