<?php

declare(strict_types=1);

const CASANECT_PASSWORD_PREFIX = '{CASANECT-ARGON2ID}';
const CASANECT_DUMMY_PASSWORD_HASH = '$argon2id$v=19$m=65536,t=4,p=1$U045RkVFbzJaYnlSRldrdA$o4ix5yunRh/+hazDDHj9R1hTw40sHSKhGES/Y1MdWsA';

function secure_account_password(string $password): string
{
    if (!in_array('argon2id', password_algos(), true)) throw new RuntimeException('Secure password hashing is unavailable.');
    $hash = password_hash($password, PASSWORD_ARGON2ID);
    if (!is_string($hash)) throw new RuntimeException('Could not secure the password.');
    return CASANECT_PASSWORD_PREFIX . $hash;
}

function account_password_matches(string $password, string $stored): bool
{
    if (str_starts_with($stored, CASANECT_PASSWORD_PREFIX)) {
        $hash = substr($stored, strlen(CASANECT_PASSWORD_PREFIX));
        return password_verify($password, $hash);
    }
    return hash_equals($stored, $password);
}

function authenticate_account(PDO $db, string $role, string $identifier, string $password): array|false
{
    if (!in_array($role, ['guest', 'staff', 'manager', 'owner', 'super_admin'], true)) throw new InvalidArgumentException('Invalid database role');
    $db->exec('RESET ROLE');
    $stmt = $db->prepare('SELECT password FROM casanect.users WHERE lower(email) = lower(btrim(CAST(? AS text))) OR phone = btrim(CAST(? AS text)) LIMIT 1 FOR UPDATE');
    $stmt->execute([$identifier, $identifier]);
    $stored = $stmt->fetchColumn();
    $db->exec('SET LOCAL ROLE casanect_' . $role);
    if (!is_string($stored)) {
        password_verify($password, CASANECT_DUMMY_PASSWORD_HASH);
        return false;
    }
    if (!account_password_matches($password, $stored)) return false;
    $stmt = $db->prepare('SELECT * FROM casanect.fn_authenticate(?, ?)');
    $stmt->execute([$identifier, $stored]);
    return $stmt->fetch(PDO::FETCH_ASSOC);
}
