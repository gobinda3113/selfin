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
        'avatar' => null,
        'provider' => 'local',
        'google_avatar' => null,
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
      $stmt = db()->prepare('SELECT id, name, email, password_hash, avatar, provider, google_avatar, office_name, COALESCE(has_fixed_income, 1) AS has_fixed_income, COALESCE(fixed_income, 0.00) AS fixed_income, age, COALESCE(onboarding_completed, 0) AS onboarding_completed FROM users WHERE email = ?');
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

    if ($action === 'google_login') {
      $credential = trim($b['credential'] ?? '');
      $accessToken = trim($b['access_token'] ?? '');
      $configuredClientId = getenv('GOOGLE_CLIENT_ID') ?: (defined('GOOGLE_CLIENT_ID') ? GOOGLE_CLIENT_ID : '');
      $email = '';
      $name = '';
      $avatar = '';

      // 1. Verify via Google ID Token (Google Identity Services / One Tap)
      if ($credential !== '') {
        $verifyUrl = 'https://oauth2.googleapis.com/tokeninfo?id_token=' . urlencode($credential);
        $ch = curl_init($verifyUrl);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 8);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);
        curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, 2);
        $raw = curl_exec($ch);
        $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($status === 200 && !empty($raw)) {
          $tokenInfo = json_decode($raw, true);
          $emailVerified = ($tokenInfo['email_verified'] ?? false) === true || ($tokenInfo['email_verified'] ?? '') === 'true';
          $audOk = $configuredClientId === '' || ($tokenInfo['aud'] ?? '') === $configuredClientId;
          if (is_array($tokenInfo) && $emailVerified && $audOk && !empty($tokenInfo['email'])) {
            $email = strtolower(trim($tokenInfo['email']));
            $name = trim($tokenInfo['name'] ?? $tokenInfo['given_name'] ?? '');
            $avatar = trim($tokenInfo['picture'] ?? '');
          }
        }
      }

      // 2. Verify via Google OAuth2 Access Token (Google popup OAuth2 flow)
      if ($email === '' && $accessToken !== '') {
        $tokenAudienceOk = true;
        if ($configuredClientId !== '') {
          $tCh = curl_init('https://oauth2.googleapis.com/tokeninfo?access_token=' . urlencode($accessToken));
          curl_setopt($tCh, CURLOPT_RETURNTRANSFER, true);
          curl_setopt($tCh, CURLOPT_TIMEOUT, 8);
          curl_setopt($tCh, CURLOPT_SSL_VERIFYPEER, true);
          curl_setopt($tCh, CURLOPT_SSL_VERIFYHOST, 2);
          $tRaw = curl_exec($tCh);
          $tStatus = curl_getinfo($tCh, CURLINFO_HTTP_CODE);
          curl_close($tCh);
          $tInfo = $tStatus === 200 ? json_decode($tRaw, true) : null;
          $tokenAudienceOk = is_array($tInfo) && (($tInfo['aud'] ?? '') === $configuredClientId || ($tInfo['azp'] ?? '') === $configuredClientId);
        }

        if ($tokenAudienceOk) {
          $userinfoUrl = 'https://www.googleapis.com/oauth2/v3/userinfo';
          $ch = curl_init($userinfoUrl);
          curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
          curl_setopt($ch, CURLOPT_TIMEOUT, 8);
          curl_setopt($ch, CURLOPT_HTTPHEADER, ['Authorization: Bearer ' . $accessToken]);
          curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);
          curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, 2);
          $raw = curl_exec($ch);
          $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
          curl_close($ch);

          if ($status === 200 && !empty($raw)) {
            $userInfo = json_decode($raw, true);
            $emailVerified = ($userInfo['email_verified'] ?? false) === true || ($userInfo['email_verified'] ?? '') === 'true';
            if (is_array($userInfo) && $emailVerified && !empty($userInfo['email'])) {
              $email = strtolower(trim($userInfo['email']));
              $name = trim($userInfo['name'] ?? '');
              $avatar = trim($userInfo['picture'] ?? '');
            }
          }
        }
      }

      if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        json_out(['success' => false, 'message' => 'Verified Google OAuth token is required.'], 401);
      }
      if ($name === '') {
        $name = explode('@', $email)[0];
      }

      ensure_user_schema_migrations(db());
      $pdo = db();
      $stmt = $pdo->prepare('SELECT id, name, email, avatar, provider, google_avatar, office_name, COALESCE(has_fixed_income, 1) AS has_fixed_income, COALESCE(fixed_income, 0.00) AS fixed_income, age, COALESCE(onboarding_completed, 0) AS onboarding_completed FROM users WHERE email = ?');
      $stmt->execute([$email]);
      $user = $stmt->fetch();

      if ($user) {
        $uid = (int)$user['id'];
        $updateFields = [];
        $params = [];
        if (!empty($avatar)) {
          $updateFields[] = 'google_avatar = ?';
          $params[] = $avatar;
          $user['google_avatar'] = $avatar;

          // Always set avatar to the fresh Google photo if provider is google, or if current avatar is empty/from google
          if (empty($user['avatar']) || empty($user['provider']) || $user['provider'] === 'google' || strpos($user['avatar'], 'googleusercontent.com') !== false || strpos($user['avatar'], '/uploads/avatars/') !== false) {
            $updateFields[] = 'avatar = ?';
            $params[] = $avatar;
            $user['avatar'] = $avatar;
          }
        }
        if ($user['provider'] !== 'google') {
          $updateFields[] = "provider = 'google'";
          $user['provider'] = 'google';
        }
        if (!empty($updateFields)) {
          $params[] = $uid;
          $pdo->prepare('UPDATE users SET ' . implode(', ', $updateFields) . ' WHERE id = ?')->execute($params);
        }
      } else {
        $randomPass = password_hash(bin2hex(random_bytes(16)), PASSWORD_DEFAULT);
        $userAvatar = !empty($avatar) ? $avatar : null;
        $stmt = $pdo->prepare('INSERT INTO users (name, email, password_hash, provider, google_avatar, avatar, onboarding_completed) VALUES (?, ?, ?, ?, ?, ?, 0)');
        $stmt->execute([$name, $email, $randomPass, 'google', $userAvatar, $userAvatar]);
        $uid = (int)$pdo->lastInsertId();
        seed_user_data($uid);

        $user = [
          'id' => $uid,
          'name' => $name,
          'email' => $email,
          'avatar' => $userAvatar,
          'provider' => 'google',
          'google_avatar' => $avatar,
          'office_name' => '',
          'has_fixed_income' => 1,
          'fixed_income' => 0.0,
          'age' => null,
          'onboarding_completed' => 0,
        ];
      }

      if (session_status() === PHP_SESSION_ACTIVE) {
        session_regenerate_id(true);
      }
      $_SESSION['uid'] = $uid;
      $user['id'] = $uid;
      $user['has_fixed_income'] = (int)($user['has_fixed_income'] ?? 1);
      $user['fixed_income'] = (float)($user['fixed_income'] ?? 0);
      $user['office_name'] = $user['office_name'] ?? '';
      $user['age'] = $user['age'] !== null ? (int)$user['age'] : null;
      $user['onboarding_completed'] = (int)($user['onboarding_completed'] ?? 0);

      json_out(['success' => true, 'user' => $user]);
    }

    json_out(['success' => false, 'message' => 'Unknown action'], 400);

  case 'GET':
    $act = $_GET['action'] ?? '';
    if ($act === 'google_client_id') {
      $clientId = getenv('GOOGLE_CLIENT_ID') ?: (defined('GOOGLE_CLIENT_ID') ? GOOGLE_CLIENT_ID : '');
      json_out(['success' => true, 'client_id' => $clientId]);
    }
    if ($act !== 'me') {
      json_out(['success' => false, 'message' => 'Unknown action'], 400);
    }
    if (empty($_SESSION['uid'])) {
      json_out(['success' => true, 'user' => null]);
    }
    ensure_user_schema_migrations(db());
    $stmt = db()->prepare('SELECT id, name, email, avatar, provider, google_avatar, office_name, COALESCE(has_fixed_income, 1) AS has_fixed_income, COALESCE(fixed_income, 0.00) AS fixed_income, age, COALESCE(onboarding_completed, 0) AS onboarding_completed FROM users WHERE id = ?');
    $stmt->execute([$_SESSION['uid']]);
    $user = $stmt->fetch();
    if ($user) {
      $user['id'] = (int)$user['id'];
      $user['has_fixed_income'] = (int)$user['has_fixed_income'];
      $user['fixed_income'] = (float)$user['fixed_income'];
      $user['office_name'] = $user['office_name'] ?? '';
      $user['age'] = $user['age'] !== null ? (int)$user['age'] : null;
      $user['onboarding_completed'] = (int)($user['onboarding_completed'] ?? 0);

      // Auto-sync Google photo URL for Google users if avatar is empty or local
      if (($user['provider'] ?? '') === 'google' && !empty($user['google_avatar'])) {
        if (empty($user['avatar']) || strpos($user['avatar'], '/uploads/avatars/') !== false) {
          db()->prepare('UPDATE users SET avatar = ? WHERE id = ?')->execute([$user['google_avatar'], $user['id']]);
          $user['avatar'] = $user['google_avatar'];
        }
      }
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
