<?php
declare(strict_types=1);

/**
 * Make a ~640px-wide thumbnail with GD. Returns the thumbnail's web URL,
 * or the original URL when GD is unavailable / the format isn't supported.
 */
function make_thumb(string $absPath, string $srcUrl, int $width = 640): string
{
    $ext = strtolower(pathinfo($absPath, PATHINFO_EXTENSION));
    if (!in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) return $srcUrl; // svg/gif: keep original
    if (!function_exists('imagecreatetruecolor')) return $srcUrl;

    $info = @getimagesize($absPath);
    if (!$info) return $srcUrl;
    [$w, $h] = $info;
    if ($w <= $width) return $srcUrl;

    $useWebp = function_exists('imagewebp');
    $outExt = $useWebp ? 'webp' : 'jpg';
    $key = md5($absPath . '|' . filemtime($absPath) . '|' . filesize($absPath)) . '.' . $outExt;
    $outAbs = thumbs_dir() . '/' . $key;
    $outUrl = CONTENT_URL . '/.cache/thumbs/' . $key;
    if (is_file($outAbs)) return $outUrl;

    // Skip absurdly large images (memory on shared hosting)
    if ($w * $h > 40_000_000) return $srcUrl;

    switch ($ext) {
        case 'png':  $img = @imagecreatefrompng($absPath); break;
        case 'webp': $img = function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($absPath) : false; break;
        default:     $img = @imagecreatefromjpeg($absPath);
    }
    if (!$img) return $srcUrl;

    $nh = (int) round($h * ($width / $w));
    $dst = imagecreatetruecolor($width, $nh);
    if ($useWebp) { imagealphablending($dst, false); imagesavealpha($dst, true); }
    else { imagefill($dst, 0, 0, imagecolorallocate($dst, 255, 255, 255)); }
    imagecopyresampled($dst, $img, 0, 0, 0, 0, $width, $nh, $w, $h);
    $ok = $useWebp ? @imagewebp($dst, $outAbs, 80) : @imagejpeg($dst, $outAbs, 82);
    imagedestroy($img);
    imagedestroy($dst);
    return $ok ? $outUrl : $srcUrl;
}
