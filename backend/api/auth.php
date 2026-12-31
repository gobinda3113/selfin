<?php
require_once __DIR__ . '/../config/bootstrap.php';

switch ($_SERVER['REQUEST_METHOD']) {
  case 'POST':
    $b = json_body();
    $action = $b['action'] ?? ($_GET['action'] ?? '');

    if ($action === 'register') {
      $name = trim($b['name'] ?? '');
      $email = strtolower(trim($b['email'] ?? ''));
      $password = $b['password'] ?? '';
      if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 6) {
        json_out(['success' => false, 'message' => 'Valid name, email and 6+ character password required'], 422);
      }
      $pdo = db();
      $stmt = $pdo->prepare('SELECT id FROM users WHERE email = ?');
      $stmt->execute([$email]);
      if ($stmt->fetch()) {
        json_out(['success' => false, 'message' => 'Email already registered'], 409);
      }
      $stmt = $pdo->prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)');
      $stmt->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT)]);
      $uid = (int)$pdo->lastInsertId();
      seed_user_data($uid);
      if (session_status() === PHP_SESSION_ACTIVE) {
        session_regenerate_id(true);
      }
      $_SESSION['uid'] = $uid;
      json_out(['success' => true, 'user' => [
        'id' => $uid,
        'name' => $name,
        'email' => $email,
        'office_name' => '',
        'has_fixed_income' => 1,
        'fixed_income' => 0.0,
        'age' => null,
        'onboarding_completed' => 0,
      ]]);
    }

    if ($action === 'login') {
      $email = strtolower(trim($b['email'] ?? ''));
      $password = $b['password'] ?? '';
      ensure_user_schema_migrations(db());
      $stmt = db()->prepare('SELECT id, name, email, password_hash, office_name, COALESCE(has_fixed_income, 1) AS has_fixed_income, COALESCE(fixed_income, 0.00) AS fixed_income, age, COALESCE(onboarding_completed, 0) AS onboarding_completed FROM users WHERE email = ?');
      $stmt->execute([$email]);
      $user = $stmt->fetch();
      if (!$user || !password_verify($password, $user['password_hash'])) {
        json_out(['success' => false, 'message' => 'Invalid email or password'], 401);
      }
      if (session_status() === PHP_SESSION_ACTIVE) {
        session_regenerate_id(true);
      }
      $_SESSION['uid'] = (int)$user['id'];
      unset($user['password_hash']);
      $user['id'] = (int)$user['id'];
      $user['has_fixed_income'] = (int)$user['has_fixed_income'];
      $user['fixed_income'] = (float)$user['fixed_income'];
      $user['office_name'] = $user['office_name'] ?? '';
      $user['age'] = $user['age'] !== null ? (int)$user['age'] : null;
      $user['onboarding_completed'] = (int)($user['onboarding_completed'] ?? 0);
      json_out(['success' => true, 'user' => $user]);
    }

    json_out(['success' => false, 'message' => 'Unknown action'], 400);

  case 'GET':
    $act = $_GET['action'] ?? '';
    if ($act !== 'me') {
      json_out(['success' => false, 'message' => 'Unknown action'], 400);
    }
    if (empty($_SESSION['uid'])) {
      json_out(['success' => true, 'user' => null]);
    }
    ensure_user_schema_migrations(db());
    $stmt = db()->prepare('SELECT id, name, email, office_name, COALESCE(has_fixed_income, 1) AS has_fixed_income, COALESCE(fixed_income, 0.00) AS fixed_income, age, COALESCE(onboarding_completed, 0) AS onboarding_completed FROM users WHERE id = ?');
    $stmt->execute([$_SESSION['uid']]);
    $user = $stmt->fetch();
    if ($user) {
      $user['id'] = (int)$user['id'];
      $user['has_fixed_income'] = (int)$user['has_fixed_income'];
      $user['fixed_income'] = (float)$user['fixed_income'];
      $user['office_name'] = $user['office_name'] ?? '';
      $user['age'] = $user['age'] !== null ? (int)$user['age'] : null;
      $user['onboarding_completed'] = (int)($user['onboarding_completed'] ?? 0);
    } else {
      $_SESSION = [];
    }
    json_out(['success' => true, 'user' => $user ?: null]);

  case 'DELETE':
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
      setcookie(session_name(), '', time() - 42000, '/');
    }
    session_destroy();
    json_out(['success' => true]);
}
