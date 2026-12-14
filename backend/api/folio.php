<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/api.php';
api_start();
$actor = api_actor(['staff', 'manager', 'owner', 'super_admin']);
function eligible_folio_discount(array $discount): bool
{
    return in_array($discount['discount_code'] ?? '', ['SC_PWD_20', 'SENIOR_20', 'PWD_20'], true)
        && (float) ($discount['discount_percent'] ?? 0) === 20.0
        && (float) ($discount['discount_fixed'] ?? 0) === 0.0
        && in_array($discount['is_active'] ?? false, [true, 1, '1', 't', 'true'], true);
}
try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $data = with_database_role($actor['role_name'], function (PDO $db) use ($actor) {
            $stmt = $db->prepare("SELECT a.add_on_id,a.add_on_name,a.add_on_code,a.amount,a.linked_inventory_item_id,a.inventory_qty_per_unit,i.current_stock FROM casanect.fn_get_add_ons(CAST(? AS bigint),false) a LEFT JOIN casanect.fn_get_inventory_items(CAST(? AS bigint),false) i ON i.item_id=a.linked_inventory_item_id WHERE (a.kind='add_on' AND NOT a.is_system) OR a.add_on_code='PHYSICAL_RECEIPT_FEE' ORDER BY a.add_on_name");
            $stmt->execute([$actor['user_id'], $actor['user_id']]);
            $items = [];
            $receiptFee = null;
            foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $item) {
                if ($item['add_on_code'] === 'PHYSICAL_RECEIPT_FEE') {
                    $receiptFee = $item['amount'];
                } else {
                    unset($item['add_on_code']);
                    $items[] = $item;
                }
            }
            $stmt = $db->prepare('SELECT * FROM casanect.fn_get_discount_types(CAST(? AS bigint),CAST(? AS boolean))');
            $canManage = in_array($actor['role_name'], ['manager', 'owner', 'super_admin'], true);
            $stmt->execute([$actor['user_id'], $canManage ? 'true' : 'false']);
            $discounts = array_values(array_filter($stmt->fetchAll(PDO::FETCH_ASSOC), 'eligible_folio_discount'));
            return ['add_ons' => $items, 'discounts' => $discounts, 'physical_receipt_fee_percent' => $receiptFee, 'can_manage' => $canManage];
        });
        api_response(200, $data);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') api_response(405, ['message' => 'Method not allowed.']);
    api_csrf();
    $action = $_POST['action'] ?? '';
    if ($action === 'discount_catalog') {
        if (!in_array($actor['role_name'], ['manager', 'owner', 'super_admin'], true)) api_response(403, ['message' => 'Manager access is required.']);
        $id = ($_POST['discount_id'] ?? '') === '' ? null : api_id($_POST['discount_id']);
        $code = api_string($_POST['code'] ?? '', 'discount code', 50);
        $name = api_string($_POST['name'] ?? '', 'discount name', 100);
        if (!preg_match('/^[A-Za-z0-9_-]+$/D', $code)) throw new InvalidArgumentException('Discount code may contain letters, numbers, underscores and hyphens.');
        $percent = $_POST['percent'] ?? '';
        $fixed = $_POST['fixed'] ?? '';
        foreach ([$percent, $fixed] as $value) if (!is_string($value) || !preg_match('/^\d{1,9}(?:\.\d{1,2})?$/D', $value)) throw new InvalidArgumentException('Enter valid discount amounts.');
        if (!in_array($code, ['SC_PWD_20', 'SENIOR_20', 'PWD_20'], true) || (float) $percent !== 20.0 || (float) $fixed !== 0.0) throw new InvalidArgumentException('Only the 20% PWD or Senior Citizen discount is available.');
        $active = api_bool($_POST['is_active'] ?? null);
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $id, $code, $name, $percent, $fixed, $active): void {
            if ($id !== null) {
                $lookup = $db->prepare('SELECT * FROM casanect.fn_get_discount_types(CAST(? AS bigint),true)');
                $lookup->execute([$actor['user_id']]);
                $existing = array_filter($lookup->fetchAll(PDO::FETCH_ASSOC), static fn(array $row): bool => (string) $row['discount_type_id'] === (string) $id && in_array($row['discount_code'], ['SC_PWD_20', 'SENIOR_20', 'PWD_20'], true));
                if (!$existing) throw new InvalidArgumentException('Only PWD or Senior Citizen discount types can be changed.');
            }
            $stmt = $db->prepare('CALL casanect.sp_upsert_discount_type(CAST(? AS bigint),CAST(? AS integer),CAST(? AS text),CAST(? AS text),CAST(? AS numeric),CAST(? AS numeric),CAST(? AS boolean),NULL::integer)');
            $stmt->execute([$actor['user_id'], $id, $code, $name, $percent, $fixed, $active ? 'true' : 'false']);
        });
        api_response(200, ['message' => 'Discount catalog saved.']);
    }
    $reservation = api_id($_POST['reservation_id'] ?? null);
    if ($action === 'discount' || $action === 'receipt') {
        $value = $action === 'discount' ? api_id($_POST['discount_id'] ?? null) : ($_POST['receipt_type'] ?? '');
        if ($action === 'receipt' && !in_array($value, ['digital', 'physical'], true)) throw new InvalidArgumentException('Choose digital or physical receipt.');
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $action, $reservation, $value): void {
            if ($action === 'discount') {
                $lookup = $db->prepare('SELECT * FROM casanect.fn_get_discount_types(CAST(? AS bigint),false)');
                $lookup->execute([$actor['user_id']]);
                $eligible = array_filter($lookup->fetchAll(PDO::FETCH_ASSOC), static fn(array $row): bool => (string) $row['discount_type_id'] === (string) $value && eligible_folio_discount($row));
                if (!$eligible) throw new InvalidArgumentException('Only an active 20% PWD or Senior Citizen discount can be applied.');
            }
            $sql = $action === 'discount' ? 'CALL casanect.sp_apply_discount_checked(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS integer))' : 'CALL casanect.sp_update_folio_options_checked(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS text))';
            $stmt = $db->prepare($sql);
            $stmt->execute([$actor['user_id'], $reservation, $value]);
        });
        api_response(200, ['message' => 'Bill options updated.']);
    }
    if ($action === 'add') {
        $addon = api_id($_POST['add_on_id'] ?? null);
        $quantity = api_id($_POST['quantity'] ?? null);
        if ($quantity > 100) throw new InvalidArgumentException('Enter a quantity from 1 to 100.');
        $key = api_string($_POST['operation_key'] ?? '', 'operation key', 128);
        if (!preg_match('/^[A-Za-z0-9_-]{16,128}$/D', $key)) throw new InvalidArgumentException('Invalid operation key.');
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $reservation, $addon, $quantity, $key): void {
            $stmt = $db->prepare('CALL casanect.sp_add_folio_item_checked(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS bigint),CAST(? AS integer),CAST(? AS text),NULL::bigint)');
            $stmt->execute([$actor['user_id'], $reservation, $addon, $quantity, $key]);
        });
        api_response(200, ['message' => 'Add-on added to the bill.']);
    }
    if ($action === 'void') {
        $line = api_id($_POST['folio_item_id'] ?? null);
        $reason = api_string($_POST['reason'] ?? '', 'void reason', 500);
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $reservation, $line, $reason): void {
            $stmt = $db->prepare('CALL casanect.sp_void_folio_item_checked(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS bigint),CAST(? AS text))');
            $stmt->execute([$actor['user_id'], $reservation, $line, $reason]);
        });
        api_response(200, ['message' => 'Bill line voided. Record any physical stock return separately.']);
    }
    api_response(400, ['message' => 'Invalid request.']);
} catch (Throwable $error) {
    api_error($error);
}
