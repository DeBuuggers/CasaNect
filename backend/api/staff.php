<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/api.php';
require_once __DIR__ . '/../helpers/account_validation.php';
require_once __DIR__ . '/../helpers/password_security.php';
api_start();
$actor = api_actor(['super_admin']);
try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $staff = with_database_role('super_admin', function (PDO $db) use ($actor) {
            $stmt = $db->prepare('SELECT * FROM casanect.fn_get_staff_accounts(CAST(? AS bigint))');
            $stmt->execute([$actor['user_id']]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        });
        api_response(200, ['staff' => $staff, 'actor_id' => $actor['user_id']]);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') api_response(405, ['message' => 'Method not allowed.']);
    api_csrf();
    $action = $_POST['action'] ?? '';
    if ($action === 'create') {
        $data = account_details($_POST);
        validate_new_password($_POST['password'] ?? null, $_POST['confirm_password'] ?? null);
        $role = $_POST['role'] ?? '';
        if (!in_array($role, ['staff', 'manager', 'owner', 'super_admin'], true)) throw new InvalidArgumentException('Choose a valid staff role.');
        $passwordHash = secure_account_password($_POST['password']);
        $created = with_database_role('super_admin', function (PDO $db) use ($actor, $data, $role, $passwordHash) {
            $stmt = $db->prepare('CALL casanect.sp_create_staff_account(CAST(? AS bigint), CAST(? AS text), CAST(? AS text), CAST(? AS text), CAST(? AS text), CAST(? AS text), CAST(? AS text), NULL::bigint)');
            $stmt->execute([$actor['user_id'], $role, $data['first_name'], $data['last_name'], $data['email'], $data['phone'], $passwordHash]);
            return $stmt->fetch(PDO::FETCH_ASSOC);
        });
        api_response(201, ['message' => 'Staff account created.', 'user_id' => $created['p_user_id']]);
    }
    if ($action === 'role') {
        $target = api_id($_POST['user_id'] ?? null);
        $role = $_POST['role'] ?? '';
        if (!in_array($role, ['staff', 'manager', 'owner', 'super_admin'], true)) throw new InvalidArgumentException('Choose a valid staff role.');
        with_database_role('super_admin', function (PDO $db) use ($actor, $target, $role): void {
            $stmt = $db->prepare('CALL casanect.sp_update_user_role(CAST(? AS bigint), CAST(? AS bigint), CAST(? AS text))');
            $stmt->execute([$actor['user_id'], $target, $role]);
        });
        api_response(200, ['message' => 'Staff role updated.']);
    }
    if ($action === 'status') {
        $target = api_id($_POST['user_id'] ?? null);
        $active = api_bool($_POST['is_active'] ?? null);
        with_database_role('super_admin', function (PDO $db) use ($actor, $target, $active): void {
            $stmt = $db->prepare('SELECT role_name FROM casanect.fn_get_user_profile(CAST(? AS bigint), CAST(? AS bigint))');
            $stmt->execute([$actor['user_id'], $target]);
            $role = $stmt->fetchColumn();
            if (!$role || $role === 'guest') throw new InvalidArgumentException('Select a staff account.');
            $stmt = $db->prepare('CALL casanect.sp_deactivate_user(CAST(? AS bigint), CAST(? AS bigint), CAST(? AS boolean))');
            $stmt->execute([$actor['user_id'], $target, $active ? 'true' : 'false']);
        });
        api_response(200, ['message' => $active ? 'Staff account activated.' : 'Staff account deactivated.']);
    }
    api_response(400, ['message' => 'Invalid request.']);
} catch (Throwable $error) {
    api_error($error);
}
