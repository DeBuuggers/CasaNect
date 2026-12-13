<?php

declare(strict_types=1);
require_once __DIR__ . '/session.php';
require_once __DIR__ . '/../config/connect.php';

function api_start(): void
{
    start_app_session();
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
}

function api_response(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function api_actor(array $roles): array
{
    $actor = $_SESSION['user'] ?? null;
    if (!is_array($actor) || !isset($actor['user_id'], $actor['role_name'])) api_response(401, ['message' => 'Please log in first.']);
    if (!in_array($actor['role_name'], $roles, true)) api_response(403, ['message' => 'You do not have permission for this action.']);
    return $actor;
}

function api_csrf(): void
{
    $token = $_POST['csrf'] ?? null;
    if (!is_string($token) || !isset($_SESSION['csrf']) || !hash_equals($_SESSION['csrf'], $token)) api_response(403, ['message' => 'Your session expired. Refresh the page and try again.']);
}

function api_id($value): int
{
    $id = filter_var($value, FILTER_VALIDATE_INT);
    if ($id === false || $id < 1) throw new InvalidArgumentException('Select a valid record.');
    return $id;
}

function api_string($value, string $label, int $max, bool $required = true): ?string
{
    if (!is_string($value)) throw new InvalidArgumentException('Enter a valid ' . $label . '.');
    $value = trim($value);
    if (($required && $value === '') || mb_strlen($value) > $max) throw new InvalidArgumentException('Enter a valid ' . $label . '.');
    return $value === '' ? null : $value;
}

function api_nonnegative_int($value, int $max = 1000000000): int
{
    $number = filter_var($value, FILTER_VALIDATE_INT);
    if ($number === false || $number < 0 || $number > $max) throw new InvalidArgumentException('Enter a valid non-negative whole number.');
    return $number;
}

function api_money($value): string
{
    if (!is_string($value) || !preg_match('/^\d{1,9}(?:\.\d{1,2})?$/D', $value)) throw new InvalidArgumentException('Enter a valid monetary amount.');
    return $value;
}

function api_date($value): string
{
    if (!is_string($value) || !preg_match('/^\d{4}-\d{2}-\d{2}$/D', $value)) throw new InvalidArgumentException('Enter a valid date.');
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
    if (!$date || $date->format('Y-m-d') !== $value) throw new InvalidArgumentException('Enter a valid date.');
    return $value;
}

function api_bool($value): bool
{
    if ($value === 'true' || $value === '1' || $value === true) return true;
    if ($value === 'false' || $value === '0' || $value === false) return false;
    throw new InvalidArgumentException('Choose a valid option.');
}

function api_text_array(array $values): string
{
    $quoted = [];
    foreach ($values as $value) {
        if (!is_string($value) || str_contains($value, "\0")) throw new InvalidArgumentException('Enter valid text values.');
        $quoted[] = '"' . str_replace(['\\', '"'], ['\\\\', '\\"'], $value) . '"';
    }
    return '{' . implode(',', $quoted) . '}';
}

function api_error(Throwable $error): void
{
    if ($error instanceof InvalidArgumentException || $error instanceof DomainException) api_response(422, ['message' => $error->getMessage()]);
    if ($error instanceof PDOException) {
        $code = $error->getCode();
        if ($code === '42501') api_response(403, ['message' => 'You do not have permission for this action.']);
        if ($code === '23505') api_response(409, ['message' => 'A record with these details already exists.']);
        if ($code === '23503') api_response(409, ['message' => 'This record has related history or linked records; deactivate it instead.']);
        if ($code === '23P01') api_response(409, ['message' => 'The room is no longer available for those dates.']);
        if (in_array($code, ['23514', 'P0001'], true)) {
            $detail = $error->errorInfo[2] ?? '';
            $message = preg_match('/ERROR:\s*([^\r\n]+)/', $detail, $match) ? trim($match[1]) : 'Please check the supplied details.';
            api_response(422, ['message' => $message]);
        }
    }
    error_log('API request failed: ' . $error->getMessage());
    api_response(503, ['message' => 'The service is temporarily unavailable.']);
}
