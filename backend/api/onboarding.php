<?php
require_once __DIR__ . '/../config/bootstrap.php';
$uid = require_login();
$pdo = db();
ensure_user_schema_migrations($pdo);

switch ($_SERVER['REQUEST_METHOD']) {
  case 'POST':
    $b = json_body();
    $action = $b['action'] ?? 'complete';

    if ($action === 'skip') {
      $pdo->prepare('UPDATE users SET onboarding_completed = 1 WHERE id = ?')->execute([$uid]);
      $user = get_user_profile_data($pdo, $uid);
      json_out(['success' => true, 'user' => $user, 'message' => 'Onboarding skipped']);
    }

    // Parse input fields
    $rawAge = $b['age'] ?? null;
    $age = ($rawAge !== null && $rawAge !== '' && is_numeric($rawAge)) ? max(10, min(120, (int)$rawAge)) : null;

    $rawCapital = $b['capital'] ?? 0;
    $capital = is_numeric($rawCapital) ? max(0, (float)$rawCapital) : 0.0;

    $hasFixedIncome = !empty($b['has_fixed_income']) ? 1 : 0;
    $rawSalary = $b['fixed_income'] ?? 0;
    $salary = ($hasFixedIncome && is_numeric($rawSalary)) ? max(0, (float)$rawSalary) : 0.0;

    // 1. Update user profile
    $stmt = $pdo->prepare('UPDATE users SET age = ?, has_fixed_income = ?, fixed_income = ?, onboarding_completed = 1 WHERE id = ?');
    $stmt->execute([$age, $hasFixedIncome, $salary, $uid]);

    // 2. Set starting capital on user's primary Bank Account opening balance
    if ($capital > 0) {
      $bankStmt = $pdo->prepare("SELECT id FROM accounts WHERE user_id = ? AND type = 'bank' ORDER BY id ASC LIMIT 1");
      $bankStmt->execute([$uid]);
      $bankId = $bankStmt->fetchColumn();

      if ($bankId) {
        $pdo->prepare("UPDATE accounts SET opening_balance = ? WHERE id = ?")->execute([$capital, $bankId]);
      } else {
        $pdo->prepare("INSERT INTO accounts (user_id, name, type, opening_balance) VALUES (?, 'Bank Account', 'bank', ?)")->execute([$uid, $capital]);
      }
    }

    $user = get_user_profile_data($pdo, $uid);
    json_out([
      'success' => true,
      'user' => $user,
      'capital' => $capital,
      'message' => 'Onboarding completed successfully'
    ]);

  default:
    json_out(['success' => false, 'message' => 'Method not allowed'], 405);
}
