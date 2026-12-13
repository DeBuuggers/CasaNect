<?php

declare(strict_types=1);
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit;
}
require_once __DIR__ . '/../config/connect.php';

$jobs = [
    'booking hold expiry' => 'CALL casanect.sp_expire_booking_holds()',
    'scheduled reminders' => 'CALL casanect.sp_run_scheduled_alerts()',
];
$failed = false;
foreach ($jobs as $name => $sql) {
    try {
        with_database_role('scheduler', static function (PDO $db) use ($sql): void {
            $db->exec($sql);
        });
    } catch (Throwable $error) {
        $failed = true;
        error_log('Scheduled ' . $name . ' failed: ' . $error->getMessage());
    }
}
if ($failed) exit(1);
echo "Scheduled booking tasks completed.\n";
