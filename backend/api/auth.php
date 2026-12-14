<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/session.php';
require_once __DIR__ . '/../config/connect.php';
require_once __DIR__ . '/../helpers/account_validation.php';
require_once __DIR__ . '/../helpers/password_security.php';
start_app_session();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(405, ['message' => 'Method not allowed.']);
$token = $_POST['csrf'] ?? '';
if (!is_string($token) || !isset($_SESSION['csrf']) || !hash_equals($_SESSION['csrf'], $token)) {
    respond(403, ['message' => 'Your session expired. Refresh the page and try again.']);
}
$action = $_POST['action'] ?? '';
if ($action === 'logout') {
    $user = $_SESSION['user'] ?? null;
    $recorded = true;
    if (is_array($user)) {
        try {
            with_database_role($user['role_name'], function (PDO $db) use ($user): void {
                $stmt = $db->prepare('CALL casanect.sp_record_session_event(CAST(? AS bigint), ?)');
                $stmt->execute([$user['user_id'], 'logout']);
            });
        } catch (Throwable $e) {
            error_log('Logout event failed: ' . $e->getMessage());
            $recorded = false;
        }
    }
    clear_app_session();
    respond(200, ['redirect' => is_array($user) && $user['role_name'] !== 'guest' ? 'admin' : 'client', 'recorded' => $recorded]);
}
if ($action === 'register') {
    if (isset($_SESSION['user'])) respond(409, ['message' => 'Please log out before creating an account.']);
    try {
        $details = account_details($_POST);
        foreach (['first_name', 'last_name'] as $nameField) {
            if (preg_match('/(?:^|[\s\-\x{2019}\x{0027}])\p{Ll}/u', $details[$nameField])) {
                respond(422, ['message' => 'Start each name with a capital letter.', 'field' => $nameField]);
            }
        }
        $municipality = $_POST['municipality'] ?? null;
        $barangay = $_POST['barangay'] ?? '';
        if (!is_string($municipality) || trim($municipality) === '' || mb_strlen(trim($municipality)) > 100) {
            throw new InvalidArgumentException('Enter a city or municipality (up to 100 characters).');
        }
        if (!is_string($barangay) || mb_strlen(trim($barangay)) > 100) {
            throw new InvalidArgumentException('Enter a barangay of up to 100 characters.');
        }
        $municipality = trim($municipality);
        $barangay = trim($barangay) === '' ? null : trim($barangay);
        validate_new_password($_POST['password'] ?? null, $_POST['confirm_password'] ?? null);
        $passwordHash = secure_account_password($_POST['password']);
        with_database_role('guest', function (PDO $db) use ($details, $municipality, $barangay, $passwordHash): void {
            $stmt = $db->prepare('CALL casanect.sp_register_guest_with_address(?, ?, ?, ?, ?, ?, ?, NULL, NULL)');
            $stmt->execute([$details['first_name'], $details['last_name'], $details['email'], $details['phone'], $passwordHash, $municipality, $barangay]);
        });
        respond(201, ['message' => 'Account created. You can now log in.']);
    } catch (InvalidArgumentException $e) {
        respond(422, ['message' => $e->getMessage()]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23505') {
            $constraint = $e->errorInfo[2] ?? '';
            if (preg_match('/\b(?:uq_users_phone|users_phone_key)\b/i', $constraint)) respond(409, ['message' => 'This phone number is already registered.', 'field' => 'phone']);
            if (preg_match('/\b(?:uq_users_email_lower|users_email_key)\b/i', $constraint)) respond(409, ['message' => 'This email address is already registered.', 'field' => 'email']);
            respond(409, ['message' => 'This email address or phone number is already registered.']);
        }
        if ($e->getCode() === '23514') respond(422, ['message' => 'Please check the information you entered.']);
        error_log('Registration failed: ' . $e->getMessage());
        respond(503, ['message' => 'Registration is temporarily unavailable. Please try again later.']);
    } catch (Throwable $e) {
        error_log('Registration failed: ' . $e->getMessage());
        respond(503, ['message' => 'Registration is temporarily unavailable. Please try again later.']);
    }
}
if ($action !== 'login') respond(400, ['message' => 'Invalid request.']);
$previousUser = $_SESSION['user'] ?? null;
$identifier = $_POST['identifier'] ?? '';
$password = $_POST['password'] ?? '';
$portal = $_POST['portal'] ?? '';
if (!is_string($identifier) || !is_string($password) || !is_string($portal)) respond(400, ['message' => 'Invalid request.']);
$identifier = trim($identifier);
if (
    !in_array($portal, ['client', 'admin'], true) || strlen($identifier) > 254 || strlen($password) > 1024 ||
    !(preg_match('/^[0-9]{11}$/D', $identifier) || filter_var($identifier, FILTER_VALIDATE_EMAIL)) || $password === ''
) {
    respond(422, ['message' => 'Enter a valid email or 11-digit phone number and your password.']);
}
try {
    $user = with_database_role('guest', function (PDO $db) use ($identifier, $password) {
        return authenticate_account($db, 'guest', $identifier, $password);
    });
    if (
        !$user || !in_array($user['role_name'], ['guest', 'staff', 'manager', 'owner', 'super_admin'], true) ||
        ($portal === 'admin') !== ($user['role_name'] !== 'guest')
    ) {
        respond(401, ['message' => 'Invalid credentials for this portal.']);
    }
    with_database_role($user['role_name'], function (PDO $db) use ($user): void {
        $stmt = $db->prepare('CALL casanect.sp_record_session_event(CAST(? AS bigint), ?)');
        $stmt->execute([$user['user_id'], 'login']);
    });
    if (is_array($previousUser) && isset($previousUser['user_id'], $previousUser['role_name']) && (string) $previousUser['user_id'] !== (string) $user['user_id']) {
        try {
            with_database_role($previousUser['role_name'], function (PDO $db) use ($previousUser): void {
                $stmt = $db->prepare('CALL casanect.sp_record_session_event(CAST(? AS bigint), ?)');
                $stmt->execute([$previousUser['user_id'], 'logout']);
            });
        } catch (Throwable $e) {
            error_log('Previous session logout event failed: ' . $e->getMessage());
        }
    }
    session_regenerate_id(true);
    $_SESSION['user'] = $user;
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    respond(200, ['redirect' => $portal]);
} catch (PDOException $e) {
    if ($e->getCode() === '42501') respond(401, ['message' => 'Invalid credentials for this portal.']);
    error_log('Authentication failed: ' . $e->getMessage());
    respond(503, ['message' => 'Sign-in is temporarily unavailable. Please try again later.']);
} catch (Throwable $e) {
    error_log('Authentication failed: ' . $e->getMessage());
    respond(503, ['message' => 'Sign-in is temporarily unavailable. Please try again later.']);
}
