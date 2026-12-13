<?php

declare(strict_types=1);

function account_details(array $input, bool $emailRequired = false): array
{
    if (!$emailRequired && !array_key_exists('email', $input)) $input['email'] = '';
    $values = [];
    foreach (['first_name', 'last_name', 'email', 'phone'] as $field) {
        if (!isset($input[$field]) || !is_string($input[$field])) {
            throw new InvalidArgumentException('Complete all required fields.');
        }
        $values[$field] = trim($input[$field]);
    }
    if (
        $values['first_name'] === '' || $values['last_name'] === '' ||
        mb_strlen($values['first_name']) > 100 || mb_strlen($values['last_name']) > 100
    ) {
        throw new InvalidArgumentException('Enter a first and last name (up to 100 characters each).');
    }
    if (($emailRequired || $values['email'] !== '') && (
        strlen($values['email']) > 254 || !filter_var($values['email'], FILTER_VALIDATE_EMAIL) ||
        !preg_match('/^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$/iD', $values['email'])
    )) {
        throw new InvalidArgumentException('Enter a valid email address.');
    }
    if (!$emailRequired && $values['email'] === '') $values['email'] = null;
    if (!preg_match('/^[0-9]{11}$/D', $values['phone'])) {
        throw new InvalidArgumentException('Enter an 11-digit phone number.');
    }
    return $values;
}

function validate_new_password($password, $confirmation): void
{
    if (
        !is_string($password) || !is_string($confirmation) || strlen($password) > 1024 ||
        !preg_match('/^(?=.*[A-Z])(?=.*[^A-Za-z0-9\s]).{8,}$/sD', $password)
    ) {
        throw new InvalidArgumentException('Use at least 8 characters, one uppercase letter, and one special character.');
    }
    if (!hash_equals($password, $confirmation)) {
        throw new InvalidArgumentException('Passwords do not match.');
    }
}

function validate_distinct_password(string $current, string $newPassword): void
{
    if (hash_equals($current, $newPassword)) throw new InvalidArgumentException('Your new password must be different from your current password.');
}
