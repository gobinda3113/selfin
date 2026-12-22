<?php
require_once __DIR__ . '/../config/bootstrap.php';
$uid = require_login();
$pdo = db();

switch ($_SERVER['REQUEST_METHOD']) {
  case 'GET':
    $user = get_user_profile_data($pdo, $uid);
    json_out(['success' => true, 'user' => $user]);

  case 'POST':
  case 'PUT':
    $b = json_body();
    $name = trim($b['name'] ?? '');
    $avatar = trim($b['avatar'] ?? '');
    $useGoogle = !empty($b['use_google_avatar']);

    // Validate name if provided
    if ($name !== '' && mb_strlen($name) < 2) {
      json_out(['success' => false, 'message' => 'Name needs at least 2 characters'], 422);
    }
    // Validate avatar is safe HTTP(S) URL, local upload path, or empty
    $avatarScheme = strtolower(parse_url($avatar, PHP_URL_SCHEME) ?? '');
    $isHttpUrl = filter_var($avatar, FILTER_VALIDATE_URL) && in_array($avatarScheme, ['http', 'https'], true);
    $isLocalUpload = strpos($avatar, '/uploads/') === 0 && strpos($avatar, '..') === false;
    $isValidAvatar = empty($avatar) || $isHttpUrl || $isLocalUpload;
    if (!$isValidAvatar) {
      json_out(['success' => false, 'message' => 'Avatar must be a valid HTTP(S) URL or upload path'], 422);
    }

    $fields = [];
    $params = [];

    // If user provided a fresh google_avatar to sync
    if (!empty($b['google_avatar'])) {
      $ga = trim($b['google_avatar']);
      $fields[] = 'google_avatar = ?';
      $params[] = $ga;
      if ($useGoogle || !array_key_exists('avatar', $b) || $b['avatar'] === $ga) {
        $fields[] = 'avatar = ?';
        $params[] = $ga;
      }
    } elseif ($useGoogle) {
      $stmt = $pdo->prepare('SELECT google_avatar FROM users WHERE id = ?');
      $stmt->execute([$uid]);
      $ga = $stmt->fetchColumn();
      if (!$ga) {
        json_out(['success' => false, 'message' => 'No Google photo linked. Login with Google first or choose an avatar.'], 422);
      }
      $fields[] = 'avatar = google_avatar';
    } elseif (array_key_exists('avatar', $b)) {
      $fields[] = 'avatar = ?';
      $params[] = $avatar !== '' ? $avatar : null;
    }

    if ($name !== '') {
      $fields[] = 'name = ?';
      $params[] = $name;
    }

    if (array_key_exists('office_name', $b)) {
      $fields[] = 'office_name = ?';
      $params[] = trim($b['office_name'] ?? '');
    }

    if (array_key_exists('age', $b)) {
      $ageVal = ($b['age'] !== null && $b['age'] !== '') ? max(1, min(120, (int)$b['age'])) : null;
      $fields[] = 'age = ?';
      $params[] = $ageVal;
    }

    if (array_key_exists('has_fixed_income', $b)) {
      $hasFixed = !empty($b['has_fixed_income']) ? 1 : 0;
      $fields[] = 'has_fixed_income = ?';
      $params[] = $hasFixed;

      if ($hasFixed === 0) {
        $fields[] = 'fixed_income = 0.00';
      } elseif (array_key_exists('fixed_income', $b)) {
        $fields[] = 'fixed_income = ?';
        $params[] = max(0, (float)$b['fixed_income']);
      }
    } elseif (array_key_exists('fixed_income', $b)) {
      $fields[] = 'fixed_income = ?';
      $params[] = max(0, (float)$b['fixed_income']);
    }

    if (!empty($fields)) {
      $params[] = $uid;
      $stmt = $pdo->prepare('UPDATE users SET ' . implode(', ', $fields) . ' WHERE id = ?');
      $stmt->execute($params);
    }

    $user = get_user_profile_data($pdo, $uid);
    json_out(['success' => true, 'user' => $user]);

  default:
    json_out(['success' => false, 'message' => 'Method not allowed'], 405);
}
