<?php
function db(): PDO {
  static $pdo = null;
  if ($pdo === null) {
    $host = getenv('DB_HOST') ?: ($_ENV['DB_HOST'] ?? 'localhost');
    $name = getenv('DB_NAME') ?: ($_ENV['DB_NAME'] ?? 'pfms');
    $user = getenv('DB_USER') ?: ($_ENV['DB_USER'] ?? 'root');
    $pass = getenv('DB_PASS') ?: ($_ENV['DB_PASS'] ?? '');
    // fallback to DB_PASSWORD alias
    if ($pass === '') {
      $pass = getenv('DB_PASSWORD') ?: ($_ENV['DB_PASSWORD'] ?? '');
    }
    $pdo = new PDO(
      "mysql:host={$host};dbname={$name};charset=utf8mb4",
      $user,
      $pass,
      [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
      ]
    );
  }
  return $pdo;
}
