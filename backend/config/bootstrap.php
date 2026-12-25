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
    try { $pdo->exec("ALTER TABLE users MODIFY COLUMN avatar TEXT NULL"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE users MODIFY COLUMN google_avatar TEXT NULL"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE users ADD COLUMN provider ENUM('local','google') DEFAULT 'local'"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE users ADD COLUMN office_name VARCHAR(150) NULL"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE users ADD COLUMN has_fixed_income TINYINT(1) DEFAULT 1"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE users ADD COLUMN fixed_income DECIMAL(12, 2) NULL DEFAULT 0.00"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE users ADD COLUMN age INT NULL"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE users ADD COLUMN onboarding_completed TINYINT(1) DEFAULT 0"); } catch (Exception $e) {}

    // Budgets table migrations for periodic commitments and extended must-pay
    try { $pdo->exec("ALTER TABLE budgets ADD COLUMN is_must_pay TINYINT(1) DEFAULT 0"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE budgets ADD COLUMN periodic_cycle VARCHAR(50) NULL"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE budgets MODIFY COLUMN periodic_cycle VARCHAR(50) NULL"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE budgets ADD COLUMN periodic_amount DECIMAL(12,2) NULL"); } catch (Exception $e) {}
    try { $pdo->exec("ALTER TABLE budgets ADD COLUMN notes VARCHAR(255) NULL"); } catch (Exception $e) {}

    // Liabilities / loans table for real debt tracking
    try {
      $pdo->exec("CREATE TABLE IF NOT EXISTS liabilities (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        name VARCHAR(120) NOT NULL,
        total_amount DECIMAL(12,2) NOT NULL,
        remaining_amount DECIMAL(12,2) NOT NULL,
        interest_rate DECIMAL(5,2) DEFAULT 0.00,
        monthly_emi DECIMAL(12,2) DEFAULT 0.00,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )");
    } catch (Exception $e) {}
  }
}

if (!function_exists('seed_user_data')) {
  function seed_user_data(int $userId): void {
    $pdo = db();
    $stmt = $pdo->prepare('INSERT INTO accounts (user_id, name, type, opening_balance) VALUES (?, ?, ?, ?)');
    $stmt->execute([$userId, 'Cash Wallet', 'cash', 0]);
    $stmt->execute([$userId, 'Bank Account', 'bank', 0]);

    $expense = [
      ['Food & Dining', '#ef4444'], ['Groceries', '#f97316'], ['Transport', '#eab308'],
      ['Shopping', '#ec4899'], ['Bills & Utilities', '#06b6d4'], ['Entertainment', '#8b5cf6'],
      ['Health', '#10b981'], ['Education', '#3b82f6'], ['Rent', '#64748b'], ['Other', '#94a3b8'],
    ];
    $income = [
      ['Salary', '#22c55e'], ['Freelance', '#14b8a6'], ['Business', '#a855f7'], ['Other Income', '#84cc16'],
    ];
    $stmt = $pdo->prepare('INSERT INTO categories (user_id, name, type, color) VALUES (?, ?, ?, ?)');
    foreach ($expense as [$name, $color]) {
      $stmt->execute([$userId, $name, 'expense', $color]);
    }
    foreach ($income as [$name, $color]) {
      $stmt->execute([$userId, $name, 'income', $color]);
    }
  }
}

if (!function_exists('get_user_current_month_salary')) {
  function get_user_current_month_salary(PDO $pdo, int $uid): array {
    try {
      $stmt = $pdo->prepare('SELECT fixed_income, has_fixed_income, office_name FROM users WHERE id = ?');
      $stmt->execute([$uid]);
      $u = $stmt->fetch(PDO::FETCH_ASSOC);
      if (!$u || (int)($u['has_fixed_income'] ?? 1) === 0 || (float)($u['fixed_income'] ?? 0) <= 0) {
        return ['salary' => 0.0, 'base_salary' => 0.0, 'has_manual_salary' => false, 'office_name' => ''];
      }
      $salary = (float)$u['fixed_income'];
      $office = trim($u['office_name'] ?? '');

      // Check if user manually entered a salary transaction for the current month
      $currentYm = date('Y-m');
      $chk = $pdo->prepare(
        "SELECT t.id
         FROM transactions t
         LEFT JOIN categories c ON c.id = t.category_id
         WHERE t.user_id = ? AND t.type = 'income' AND t.transaction_date LIKE ?
           AND (LOWER(COALESCE(t.description, '')) LIKE '%salary%'
                OR LOWER(COALESCE(c.name, '')) LIKE '%salary%'
                OR LOWER(COALESCE(t.description, '')) LIKE ?)
         LIMIT 1"
      );
      $officePattern = '%' . strtolower(!empty($office) ? $office : 'Salary') . '%';
      $chk->execute([$uid, $currentYm . '%', $officePattern]);
      $hasManual = (bool)$chk->fetchColumn();

      return [
        'salary' => $hasManual ? 0.0 : $salary,
        'base_salary' => $salary,
        'has_manual_salary' => $hasManual,
        'office_name' => $office,
      ];
    } catch (Exception $e) {
      return ['salary' => 0.0, 'base_salary' => 0.0, 'has_manual_salary' => false, 'office_name' => ''];
    }
  }
}

if (!function_exists('get_user_profile_data')) {
  function get_user_profile_data(PDO $pdo, int $uid) {
    ensure_user_schema_migrations($pdo);
    $stmt = $pdo->prepare('SELECT id, name, email, avatar, provider, google_avatar, office_name, COALESCE(has_fixed_income, 1) AS has_fixed_income, COALESCE(fixed_income, 0.00) AS fixed_income, age, COALESCE(onboarding_completed, 0) AS onboarding_completed, created_at FROM users WHERE id = ?');
    $stmt->execute([$uid]);
    $user = $stmt->fetch();
    if ($user) {
      $user['id'] = (int)$user['id'];
      $user['has_fixed_income'] = (int)$user['has_fixed_income'];
      $user['fixed_income'] = (float)$user['fixed_income'];
      $user['office_name'] = $user['office_name'] ?? '';
      $user['age'] = $user['age'] !== null ? (int)$user['age'] : null;
      $user['onboarding_completed'] = (int)($user['onboarding_completed'] ?? 0);

      if (($user['provider'] ?? '') === 'google' && !empty($user['google_avatar'])) {
        if (empty($user['avatar']) || strpos($user['avatar'], '/uploads/avatars/') !== false) {
          $pdo->prepare('UPDATE users SET avatar = ? WHERE id = ?')->execute([$user['google_avatar'], $user['id']]);
          $user['avatar'] = $user['google_avatar'];
        }
      }
    }
    return $user;
  }
}



