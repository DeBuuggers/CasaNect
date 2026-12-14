<?php

declare(strict_types=1);

$localConfigPath = dirname(__DIR__, 2) . '/.env';
$localConfig = is_file($localConfigPath) ? parse_ini_file($localConfigPath, false, INI_SCANNER_RAW) : false;
if (!is_array($localConfig)) {
	throw new RuntimeException('Database configuration is missing or invalid. Copy .env.example to .env and fill in the local settings.');
}
$dbhost = $localConfig['DB_HOSTS'] ?? 'localhost';
$dbport = $localConfig['DB_PORT'] ?? '5432';
$dbuser = $localConfig['DB_USER'] ?? '';
$dbpass = $localConfig['DB_PASSWORD'] ?? '';
$db = $localConfig['DB_NAME'] ?? '';
if ($dbuser === '' || $dbpass === '' || $db === '') {
	throw new RuntimeException('Database configuration is incomplete.');
}

function database(): PDO
{
	global $dbhost, $dbport, $dbuser, $dbpass, $db;
	static $conn = null;

	if ($conn === null) {
		$conn = new PDO("pgsql:host=$dbhost;port=$dbport;dbname=$db;target_session_attrs=read-write;connect_timeout=3", $dbuser, $dbpass, [
			PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
			PDO::ATTR_EMULATE_PREPARES => false,
		]);
	}

	return $conn;
}

function with_database_role(string $role, callable $operation)
{
	$roles = ['guest', 'staff', 'manager', 'owner', 'super_admin', 'scheduler'];
	if (!in_array($role, $roles, true)) {
		throw new InvalidArgumentException('Invalid database role');
	}

	$conn = database();
	$conn->beginTransaction();
	try {
		$conn->exec('SET LOCAL ROLE casanect_' . $role);
		$result = $operation($conn);
		$conn->commit();
		return $result;
	} catch (Throwable $error) {
		if ($conn->inTransaction()) {
			$conn->rollBack();
		}
		throw $error;
	}
}
