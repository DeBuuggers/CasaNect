<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/session.php';
require_once __DIR__ . '/../helpers/account_validation.php';
require_once __DIR__ . '/../config/connect.php';

start_app_session();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function account_response(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') account_response(405, ['message' => 'Method not allowed.']);
if (!isset($_POST['csrf'], $_SESSION['csrf']) || !is_string($_POST['csrf']) || !hash_equals($_SESSION['csrf'], $_POST['csrf'])) {
    account_response(403, ['message' => 'Your session expired. Refresh the page and try again.']);
}
$user = $_SESSION['user'] ?? null;
if (!is_array($user) || !isset($user['user_id'], $user['role_name'])) {
    account_response(401, ['message' => 'Please log in again.']);
}
$action = $_POST['action'] ?? '';
try {
    if ($action === 'profile') {
        $profile = with_database_role($user['role_name'], function (PDO $db) use ($user) {
            $stmt = $db->prepare('SELECT first_name, last_name, email, phone FROM casanect.fn_get_user_profile(CAST(? AS bigint), NULL)');
            $stmt->execute([$user['user_id']]);
            return $stmt->fetch(PDO::FETCH_ASSOC);
        });
        if (!$profile) account_response(401, ['message' => 'Please log in again.']);
        account_response(200, ['profile' => $profile]);
    }
    if ($action === 'update_profile') {
        $details = account_details($_POST);
        with_database_role($user['role_name'], function (PDO $db) use ($user, $details): void {
            $stmt = $db->prepare('CALL casanect.sp_update_user_profile(CAST(? AS bigint), CAST(? AS text), CAST(? AS text), CAST(? AS text), CAST(? AS text), NULL::text, NULL::bigint, NULL::bigint)');
            $stmt->execute([$user['user_id'], $details['first_name'], $details['last_name'], $details['email'], $details['phone']]);
        });
        $_SESSION['user']['first_name'] = $details['first_name'];
        $_SESSION['user']['last_name'] = $details['last_name'];
        account_response(200, ['message' => 'Your profile has been saved.']);
    }
    if ($action === 'change_password') {
        $current = $_POST['current_password'] ?? null;
        if (!is_string($current) || $current === '' || strlen($current) > 1024) {
            throw new InvalidArgumentException('Enter your current password.');
        }
        $newPassword = $_POST['new_password'] ?? null;
        validate_new_password($newPassword, $_POST['confirm_password'] ?? null);
        $verified = with_database_role($user['role_name'], function (PDO $db) use ($user, $current, $newPassword): bool {
            $stmt = $db->prepare('SELECT first_name, last_name, email, phone FROM casanect.fn_get_user_profile(CAST(? AS bigint), NULL)');
            $stmt->execute([$user['user_id']]);
            $profile = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$profile) return false;
            $stmt = $db->prepare('SELECT user_id FROM casanect.fn_authenticate(?, ?)');
            $stmt->execute([$profile['phone'], $current]);
            if ((string) $stmt->fetchColumn() !== (string) $user['user_id']) return false;
            $stmt = $db->prepare('CALL casanect.sp_update_user_profile(CAST(? AS bigint), CAST(? AS text), CAST(? AS text), CAST(? AS text), CAST(? AS text), CAST(? AS text), NULL::bigint, NULL::bigint)');
            $stmt->execute([$user['user_id'], $profile['first_name'], $profile['last_name'], $profile['email'], $profile['phone'], $newPassword]);
            return true;
        });
        if (!$verified) account_response(422, ['message' => 'Current password is incorrect.']);
        account_response(200, ['message' => 'Your password has been changed.']);
    }
    account_response(400, ['message' => 'Invalid request.']);
} catch (InvalidArgumentException $e) {
    account_response(422, ['message' => $e->getMessage()]);
} catch (PDOException $e) {
    if ($e->getCode() === '23505') account_response(409, ['message' => 'This email address or phone number is already registered.']);
    if ($e->getCode() === '23514') account_response(422, ['message' => 'Please check the information you entered.']);
    if ($e->getCode() === '42501') {
        clear_app_session();
        account_response(401, ['message' => 'Your account is no longer active. Please log in again.']);
    }
    error_log('Account request failed: ' . $e->getMessage());
    account_response(503, ['message' => 'Account service is temporarily unavailable.']);
} catch (Throwable $e) {
    error_log('Account request failed: ' . $e->getMessage());
    account_response(503, ['message' => 'Account service is temporarily unavailable.']);
}
