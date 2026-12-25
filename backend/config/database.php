<?php
function db(): PDO {
  static $pdo = null;
  if ($pdo === null) {
    $host = getenv('DB_HOST') ?: ($_ENV['DB_HOST'] ?? 'localhost');
    $port = getenv('DB_PORT') ?: ($_ENV['DB_PORT'] ?? '');
    $name = getenv('DB_NAME') ?: ($_ENV['DB_NAME'] ?? 'pfms');
    $user = getenv('DB_USER') ?: ($_ENV['DB_USER'] ?? 'root');
    $pass = getenv('DB_PASS') ?: ($_ENV['DB_PASS'] ?? '');
    // fallback to DB_PASSWORD alias
    if ($pass === '') {
      $pass = getenv('DB_PASSWORD') ?: ($_ENV['DB_PASSWORD'] ?? '');
    }
    $sslCa = getenv('DB_SSL_CA') ?: ($_ENV['DB_SSL_CA'] ?? '');
    $dsn = "mysql:host={$host}" . ($port !== '' ? ";port={$port}" : '') . ";dbname={$name};charset=utf8mb4";
    $options = [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ];
    if ($sslCa !== '' && is_file($sslCa)) {
      $options[PDO::MYSQL_ATTR_SSL_CA] = $sslCa;
    }
    $pdo = new PDO(
      $dsn,
      $user,
      $pass,
      $options
    );
  }
  return $pdo;
}
