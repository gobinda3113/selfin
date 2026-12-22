<?php
// Load .env if present (simple parser, no external dependency)
$envFile = __DIR__ . '/../../.env';
if (is_file($envFile)) {
  foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
    $line = trim($line);
    if ($line === '' || $line[0] === '#') continue;
    if (strpos($line, '=') === false) continue;
    [$k, $v] = explode('=', $line, 2);
    $k = trim($k); $v = trim(trim($v), "\"'");
    if (getenv($k) === false) putenv("$k=$v");
    if (!isset($_ENV[$k])) $_ENV[$k] = $v;
    if (!isset($_SERVER[$k])) $_SERVER[$k] = $v;
  }
}
define('GOOGLE_CLIENT_ID', getenv('GOOGLE_CLIENT_ID') ?: '');
define('GOOGLE_CLIENT_SECRET', getenv('GOOGLE_CLIENT_SECRET') ?: '');
