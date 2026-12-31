<?php
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/database.php';

if (session_status() === PHP_SESSION_NONE) {
  $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
  session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'httponly' => true,
    'samesite' => 'Lax',
    'secure' => $isHttps,
  ]);
  session_start();
}

if (!function_exists('json_out')) {
  function json_out($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data);
    exit;
  }
}

if (PHP_SAPI !== 'cli') {
  set_exception_handler(function (Throwable $e): void {
    error_log('[SelfFin] ' . $e->getMessage());
    if (!headers_sent()) {
      http_response_code(500);
      header('Content-Type: application/json; charset=utf-8');
    }
    $msg = ($e instanceof PDOException)
      ? 'Database connection or query failed. Check server .env and database tables.'
      : 'Server error. Please try again.';
    echo json_encode(['success' => false, 'message' => $msg]);
    exit;
  });
}

if (!function_exists('json_body')) {
  function json_body(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
  }
}

if (!function_exists('require_login')) {
  function require_login(): int {
    if (empty($_SESSION['uid'])) {
      json_out(['success' => false, 'message' => 'Not authenticated'], 401);
    }
    return (int)$_SESSION['uid'];
  }
}

if (!function_exists('ensure_user_schema_migrations')) {
  function ensure_user_schema_migrations(PDO $pdo): void {
    static $migrated = false;
    if ($migrated) return;
    $migrated = true;
    try { $pdo->exec("ALTER TABLE users ADD COLUMN office_name VARCHAR(150) NULL"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE users ADD COLUMN has_fixed_income TINYINT(1) DEFAULT 1"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE users ADD COLUMN fixed_income DECIMAL(12, 2) NULL DEFAULT 0.00"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE users ADD COLUMN age INT NULL"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE users ADD COLUMN onboarding_completed TINYINT(1) DEFAULT 0"); } catch (Exception $e) {}
  }
}

if (!function_exists('get_builtin_categories')) {
  function get_builtin_categories(): array {
    return [
      ['Food & Dining', 'expense', '#ef4444'],
      ['Groceries', 'expense', '#f97316'],
      ['Transport', 'expense', '#eab308'],
      ['Shopping', 'expense', '#ec4899'],
      ['Bills & Utilities', 'expense', '#06b6d4'],
      ['Entertainment', 'expense', '#8b5cf6'],
      ['Health', 'expense', '#10b981'],
      ['Education', 'expense', '#3b82f6'],
      ['Rent', 'expense', '#64748b'],
      ['Debt & EMI', 'expense', '#dc2626'],
      ['Personal Care', 'expense', '#f472b6'],
      ['Gifts & Charity', 'expense', '#f59e0b'],
      ['Savings & Investments', 'expense', '#059669'],
      ['Other', 'expense', '#94a3b8'],
      ['Salary', 'income', '#22c55e'],
      ['Freelance', 'income', '#14b8a6'],
      ['Business', 'income', '#a855f7'],
      ['Investments', 'income', '#0ea5e9'],
      ['Bonus & Gifts', 'income', '#f59e0b'],
      ['Other Income', 'income', '#84cc16'],
    ];
  }
}

if (!function_exists('ensure_default_categories')) {
  function ensure_default_categories(PDO $pdo, int $userId): void {
    $stmt = $pdo->prepare('SELECT LOWER(name) AS lname, type FROM categories WHERE user_id = ?');
    $stmt->execute([$userId]);
    $existing = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
      $existing[$row['lname'] . '|' . $row['type']] = true;
    }

    $ins = $pdo->prepare('INSERT INTO categories (user_id, name, type, color) VALUES (?, ?, ?, ?)');
    foreach (get_builtin_categories() as [$name, $type, $color]) {
      $key = strtolower($name) . '|' . $type;
      if (!isset($existing[$key])) {
        $ins->execute([$userId, $name, $type, $color]);
        $existing[$key] = true;
      }
    }
  }
}

if (!function_exists('seed_user_data')) {
  function seed_user_data(int $userId): void {
    $pdo = db();
    $stmt = $pdo->prepare('INSERT INTO accounts (user_id, name, type, opening_balance) VALUES (?, ?, ?, ?)');
    $stmt->execute([$userId, 'Cash Wallet', 'cash', 0]);
    $stmt->execute([$userId, 'Bank Account', 'bank', 0]);

    ensure_default_categories($pdo, $userId);
  }
}

if (!function_exists('get_user_base_salary')) {
  function get_user_base_salary(PDO $pdo, int $uid): float {
    try {
      $stmt = $pdo->prepare('SELECT fixed_income, has_fixed_income FROM users WHERE id = ?');
      $stmt->execute([$uid]);
      $u = $stmt->fetch(PDO::FETCH_ASSOC);
      if (!$u || (int)($u['has_fixed_income'] ?? 1) === 0) {
        return 0.0;
      }
      $salary = (float)($u['fixed_income'] ?? 0);
      return $salary > 0 ? $salary : 0.0;
    } catch (Exception $e) {
      return 0.0;
    }
  }
}

if (!function_exists('get_user_profile_data')) {
  function get_user_profile_data(PDO $pdo, int $uid) {
    ensure_user_schema_migrations($pdo);
    $stmt = $pdo->prepare('SELECT id, name, email, office_name, COALESCE(has_fixed_income, 1) AS has_fixed_income, COALESCE(fixed_income, 0.00) AS fixed_income, age, COALESCE(onboarding_completed, 0) AS onboarding_completed, created_at FROM users WHERE id = ?');
    $stmt->execute([$uid]);
    $user = $stmt->fetch();
    if ($user) {
      $user['id'] = (int)$user['id'];
      $user['has_fixed_income'] = (int)$user['has_fixed_income'];
      $user['fixed_income'] = (float)$user['fixed_income'];
      $user['office_name'] = $user['office_name'] ?? '';
      $user['age'] = $user['age'] !== null ? (int)$user['age'] : null;
      $user['onboarding_completed'] = (int)($user['onboarding_completed'] ?? 0);
    }
    return $user;
  }
}



