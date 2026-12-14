<?php

declare(strict_types=1);

function image_upload_extension($file): string
{
    if (!is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !isset($file['size'], $file['tmp_name']) || $file['size'] < 1 || $file['size'] > 5 * 1024 * 1024 || !is_uploaded_file($file['tmp_name'])) {
        throw new InvalidArgumentException('Upload an image up to 5 MB.');
    }
    $types = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $dimensions = @getimagesize($file['tmp_name']);
    if (!isset($types[$mime]) || !$dimensions || $dimensions[0] * $dimensions[1] > 50000000) throw new InvalidArgumentException('Use a valid JPEG, PNG or WebP image.');
    return $types[$mime];
}

function image_upload_store(array $file, string $directory, string $extension, string $prefix = ''): array
{
    if (
        !in_array($directory, ['qrph', 'expenses'], true) || !in_array($extension, ['jpg', 'png', 'webp'], true)
        || ($prefix !== '' && !preg_match('/^[A-Za-z0-9_-]+-$/D', $prefix))
    ) {
        throw new InvalidArgumentException('Invalid image storage destination.');
    }
    $filename = $prefix . bin2hex(random_bytes(16)) . '.' . $extension;
    $path = __DIR__ . '/../uploads/' . $directory . '/' . $filename;
    if (!move_uploaded_file($file['tmp_name'], $path)) throw new RuntimeException('Could not save the uploaded image.');
    return ['filename' => $filename, 'path' => $path];
}

function image_upload_store_room(array $file, string $extension): array
{
    if (!in_array($extension, ['jpg', 'png', 'webp'], true)) throw new InvalidArgumentException('Invalid room image.');
    $directory = dirname(__DIR__, 2) . '/frontend/assets/img/rooms/uploads';
    if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) throw new RuntimeException('Could not prepare room image storage.');
    $filename = bin2hex(random_bytes(16)) . '.' . $extension;
    $path = $directory . '/' . $filename;
    if (!move_uploaded_file($file['tmp_name'], $path)) throw new RuntimeException('Could not save the room image.');
    return ['path' => $path, 'url' => '../../assets/img/rooms/uploads/' . $filename];
}
