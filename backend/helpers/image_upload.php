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
