<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/api.php';
api_start();
$actor = api_actor(['staff', 'manager', 'owner', 'super_admin']);
try {
    $action = $_GET['action'] ?? $_POST['action'] ?? 'list';
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'list') {
        $manage = in_array($actor['role_name'], ['manager', 'owner', 'super_admin'], true);
        $result = with_database_role($actor['role_name'], function (PDO $db) use ($actor, $manage) {
            $data = [];
            foreach (['items' => 'fn_get_inventory_items', 'add_ons' => 'fn_get_add_ons'] as $key => $function) {
                $stmt = $db->prepare("SELECT * FROM casanect.$function(CAST(? AS bigint),CAST(? AS boolean))");
                $stmt->execute([$actor['user_id'], $manage ? 'true' : 'false']);
                $data[$key] = $stmt->fetchAll(PDO::FETCH_ASSOC);
            }
            $stmt = $db->prepare('SELECT * FROM casanect.fn_get_low_stock_items(CAST(? AS bigint))');
            $stmt->execute([$actor['user_id']]);
            $data['low_stock'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
            return $data;
        });
        $result['can_manage'] = $manage;
        api_response(200, $result);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'movements') {
        $item = ($_GET['item_id'] ?? '') === '' ? null : api_id($_GET['item_id']);
        $before = ($_GET['before_id'] ?? '') === '' ? null : api_id($_GET['before_id']);
        $type = $_GET['movement_type'] ?? '';
        if (!in_array($type, ['', 'restock', 'issue', 'return'], true)) throw new InvalidArgumentException('Choose a valid movement type.');
        $dates = [];
        foreach (['from', 'to'] as $field) {
            $date = $_GET[$field] ?? '';
            if (!is_string($date)) throw new InvalidArgumentException('Enter valid dates.');
            if ($date !== '' && (!preg_match('/^\d{4}-\d{2}-\d{2}$/D', $date) || !($d = DateTimeImmutable::createFromFormat('!Y-m-d', $date)) || $d->format('Y-m-d') !== $date)) throw new InvalidArgumentException('Enter valid dates.');
            $dates[] = $date ?: null;
        }
        if ($dates[0] && $dates[1] && $dates[0] > $dates[1]) throw new InvalidArgumentException('The end date must follow the start date.');
        $limit = isset($_GET['limit']) ? api_id($_GET['limit']) : 25;
        if ($limit > 100) throw new InvalidArgumentException('Page size is too large.');
        $rows = with_database_role($actor['role_name'], function (PDO $db) use ($actor, $item, $type, $dates, $before, $limit) {
            $stmt = $db->prepare('SELECT * FROM casanect.fn_get_inventory_movements(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS text),CAST(? AS date),CAST(? AS date),CAST(? AS bigint),CAST(? AS integer))');
            $stmt->execute([$actor['user_id'], $item, $type ?: null, ...$dates, $before, $limit]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        });
        api_response(200, ['movements' => $rows, 'next_before_id' => count($rows) === $limit ? end($rows)['movement_id'] : null]);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') api_response(405, ['message' => 'Method not allowed.']);
    api_csrf();
    if (in_array($action, ['restock', 'issue', 'return'], true)) {
        $item = api_id($_POST['item_id'] ?? null);
        $qty = api_id($_POST['quantity'] ?? null);
        if ($qty > 1000000) throw new InvalidArgumentException('Quantity is too large.');
        $key = api_string($_POST['operation_key'] ?? '', 'operation key', 128);
        if (!preg_match('/^[A-Za-z0-9_-]{16,128}$/D', $key)) throw new InvalidArgumentException('Invalid operation key.');
        $reason = api_string($_POST['reason'] ?? '', 'reason', 500, $action !== 'restock');
        $supplier = $action === 'restock' ? api_string($_POST['supplier'] ?? '', 'supplier name', 150) : null;
        $reservation = ($_POST['reservation_id'] ?? '') === '' ? null : api_id($_POST['reservation_id']);
        $id = with_database_role($actor['role_name'], function (PDO $db) use ($actor, $action, $item, $qty, $key, $reason, $supplier, $reservation) {
            if ($action === 'restock') {
                $sql = 'CALL casanect.sp_restock_inventory(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS integer),CAST(? AS text),CAST(? AS text),CAST(? AS text),NULL::bigint)';
                $args = [$actor['user_id'], $item, $qty, $supplier, $key, $reason];
            } else {
                $function = $action === 'issue' ? 'sp_issue_inventory' : 'sp_return_inventory';
                $sql = "CALL casanect.$function(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS integer),CAST(? AS text),CAST(? AS text),CAST(? AS bigint),NULL::bigint)";
                $args = [$actor['user_id'], $item, $qty, $reason, $key, $reservation];
            }
            $stmt = $db->prepare($sql);
            $stmt->execute($args);
            return $stmt->fetch(PDO::FETCH_ASSOC)['p_movement_id'];
        });
        api_response(200, ['message' => 'Stock movement recorded.', 'movement_id' => $id]);
    }
    if (!in_array($actor['role_name'], ['manager', 'owner', 'super_admin'], true)) api_response(403, ['message' => 'Manager access is required.']);
    if ($action === 'item') {
        $id = ($_POST['item_id'] ?? '') === '' ? null : api_id($_POST['item_id']);
        $code = api_string($_POST['code'] ?? '', 'item code', 50);
        $name = api_string($_POST['name'] ?? '', 'item name', 150);
        $unit = api_string($_POST['unit'] ?? '', 'unit', 30);
        if (!preg_match('/^[A-Za-z0-9_-]+$/D', $code)) throw new InvalidArgumentException('Enter a valid item code.');
        $category = $_POST['category'] ?? '';
        if (!in_array($category, ['linen', 'toiletry', 'amenity', 'consumable', 'equipment', 'cleaning'], true)) throw new InvalidArgumentException('Choose a valid category.');
        $reorder = api_nonnegative_int($_POST['reorder_level'] ?? null);
        $complimentary = api_nonnegative_int($_POST['complimentary_qty'] ?? null);
        $cost = api_money($_POST['unit_cost'] ?? null);
        $active = api_bool($_POST['is_active'] ?? null);
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $id, $code, $name, $category, $unit, $reorder, $complimentary, $cost, $active): void {
            $stmt = $db->prepare('CALL casanect.sp_update_inventory_item(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS text),CAST(? AS text),CAST(? AS text),CAST(? AS text),CAST(? AS integer),CAST(? AS integer),CAST(? AS numeric),CAST(? AS boolean),NULL::bigint)');
            $stmt->execute([$actor['user_id'], $id, $code, $name, $category, $unit, $reorder, $complimentary, $cost, $active ? 'true' : 'false']);
        });
        api_response(200, ['message' => 'Inventory item saved.']);
    }
    if ($action === 'addon') {
        $id = ($_POST['add_on_id'] ?? '') === '' ? null : api_id($_POST['add_on_id']);
        $code = api_string($_POST['code'] ?? '', 'add-on code', 50);
        $name = api_string($_POST['name'] ?? '', 'add-on name', 150);
        if (!preg_match('/^[A-Za-z0-9_-]+$/D', $code)) throw new InvalidArgumentException('Enter a valid add-on code.');
        $amount = api_money($_POST['amount'] ?? null);
        $linked = ($_POST['linked_item_id'] ?? '') === '' ? null : api_id($_POST['linked_item_id']);
        $qty = api_id($_POST['inventory_qty'] ?? null);
        $active = api_bool($_POST['is_active'] ?? null);
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $id, $code, $name, $amount, $linked, $qty, $active): void {
            $stmt = $db->prepare("CALL casanect.sp_upsert_add_on(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS text),CAST(? AS text),'add_on',CAST(? AS numeric),'fixed',CAST(? AS bigint),CAST(? AS integer),CAST(? AS boolean),NULL::bigint)");
            $stmt->execute([$actor['user_id'], $id, $code, $name, $amount, $linked, $qty, $active ? 'true' : 'false']);
        });
        api_response(200, ['message' => 'Add-on saved.']);
    }
    if (in_array($action, ['delete_item', 'delete_addon'], true)) {
        $id = api_id($_POST['id'] ?? null);
        $function = $action === 'delete_item' ? 'sp_delete_inventory_item' : 'sp_delete_add_on';
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $id, $function): void {
            $stmt = $db->prepare("CALL casanect.$function(CAST(? AS bigint),CAST(? AS bigint))");
            $stmt->execute([$actor['user_id'], $id]);
        });
        api_response(200, ['message' => 'Record deleted.']);
    }
    api_response(400, ['message' => 'Invalid request.']);
} catch (Throwable $error) {
    api_error($error);
}
