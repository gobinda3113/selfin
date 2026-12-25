<?php
// Load .env if present (simple parser, no external dependency)
foreach ([__DIR__ . '/../../.env', __DIR__ . '/../../../.env'] as $envFile) {
  if (!is_file($envFile)) continue;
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
  break;
}
define('GOOGLE_CLIENT_ID', getenv('GOOGLE_CLIENT_ID') ?: '');
define('GOOGLE_CLIENT_SECRET', getenv('GOOGLE_CLIENT_SECRET') ?: '');
