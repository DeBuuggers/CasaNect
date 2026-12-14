<?php

declare(strict_types=1);

function visible_staff_reservations(PDO $db, int $actor, ?int $limit = null): array
{
    $visible = [];
    $offset = 0;
    do {
        $stmt = $db->prepare("SELECT r.*, CASE WHEN r.payment_option = 'qrph' THEN EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(casanect.fn_get_reservation_detail(CAST(? AS bigint), r.reservation_id)->'payments', '[]'::jsonb)) p WHERE p->>'method' = 'qrph') ELSE true END AS has_visible_payment FROM casanect.fn_get_reservations(CAST(? AS bigint), NULL::text, NULL::text, NULL::date, NULL::date, 200, CAST(? AS integer)) r");
        $stmt->execute([$actor, $actor, $offset]);
        $page = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($page as $row) {
            $show = in_array($row['has_visible_payment'], [true, 1, '1', 't', 'true'], true);
            unset($row['has_visible_payment']);
            if ($show) $visible[] = $row;
            if ($limit !== null && count($visible) >= $limit) break 2;
        }
        $offset += count($page);
    } while (count($page) === 200);
    return $visible;
}
