<?php

declare(strict_types=1);
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit;
}
require_once __DIR__ . '/../config/connect.php';
try {
    with_database_role('scheduler', function (PDO $db): void {
        $db->exec('CALL casanect.sp_expire_booking_holds()');
        $db->exec('CALL casanect.sp_run_scheduled_alerts()');
    });
    echo "Scheduled booking tasks completed.\n";
} catch (Throwable $error) {
    error_log('Scheduled booking tasks failed: ' . $error->getMessage());
    exit(1);
}
