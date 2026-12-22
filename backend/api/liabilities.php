<?php
require_once __DIR__ . '/../config/bootstrap.php';
$uid = require_login();
$pdo = db();
ensure_user_schema_migrations($pdo);

switch ($_SERVER['REQUEST_METHOD']) {
  case 'GET':
    $stmt = $pdo->prepare(
      'SELECT id, name, total_amount, remaining_amount, interest_rate, monthly_emi, created_at
       FROM liabilities WHERE user_id = ? ORDER BY interest_rate DESC, id DESC'
    );
    $stmt->execute([$uid]);
    $rows = [];
    $totalRemaining = 0.0;
    $totalOriginal = 0.0;
    $totalEmi = 0.0;
    $annualInterest = 0.0;

    foreach ($stmt->fetchAll() as $r) {
      $rem = round((float)$r['remaining_amount'], 2);
      $tot = round((float)$r['total_amount'], 2);
      $rate = round((float)$r['interest_rate'], 2);
      $emi = round((float)$r['monthly_emi'], 2);

      $totalRemaining += $rem;
      $totalOriginal += $tot;
      $totalEmi += $emi;
      $annualInterest += ($rem * $rate) / 100.0;

      $rows[] = [
        'id' => (int)$r['id'],
        'name' => $r['name'],
        'total_amount' => $tot,
        'remaining_amount' => $rem,
        'interest_rate' => $rate,
        'monthly_emi' => $emi,
        'created_at' => $r['created_at'],
      ];
    }

    json_out([
      'success' => true,
      'liabilities' => $rows,
      'summary' => [
        'total_liabilities' => round($totalRemaining, 2),
        'total_original' => round($totalOriginal, 2),
        'total_emi' => round($totalEmi, 2),
        'annual_interest' => round($annualInterest, 2),
      ],
    ]);

  case 'POST':
    $b = json_body();
    $name = trim($b['name'] ?? '');
    $total = is_numeric($b['total_amount'] ?? null) ? round((float)$b['total_amount'], 2) : 0.0;
    $remaining = ($b['remaining_amount'] ?? '') !== '' && is_numeric($b['remaining_amount'])
      ? round((float)$b['remaining_amount'], 2)
      : $total;
    $rate = is_numeric($b['interest_rate'] ?? null) ? max(0.0, min(100.0, round((float)$b['interest_rate'], 2))) : 0.0;
    $emi = is_numeric($b['monthly_emi'] ?? null) ? max(0.0, round((float)$b['monthly_emi'], 2)) : 0.0;

    if ($name === '' || $total <= 0 || $remaining < 0) {
      json_out(['success' => false, 'message' => 'Valid liability name and amount greater than zero required'], 422);
    }
    if ($remaining > $total) {
      $remaining = $total;
    }

    $stmt = $pdo->prepare(
      'INSERT INTO liabilities (user_id, name, total_amount, remaining_amount, interest_rate, monthly_emi)
       VALUES (?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([$uid, $name, $total, $remaining, $rate, $emi]);
    json_out(['success' => true, 'id' => (int)$pdo->lastInsertId()]);

  case 'PUT':
    $b = json_body();
    $id = (int)($_GET['id'] ?? ($b['id'] ?? 0));
    if ($id <= 0) {
      json_out(['success' => false, 'message' => 'Liability ID required'], 422);
    }

    $chk = $pdo->prepare('SELECT id, name, remaining_amount FROM liabilities WHERE id = ? AND user_id = ?');
    $chk->execute([$id, $uid]);
    $existing = $chk->fetch();
    if (!$existing) {
      json_out(['success' => false, 'message' => 'Liability not found'], 404);
    }

    if (($b['action'] ?? '') === 'pay') {
      $payAmt = is_numeric($b['pay_amount'] ?? null) ? round((float)$b['pay_amount'], 2) : 0.0;
      if ($payAmt <= 0) {
        json_out(['success' => false, 'message' => 'Payment amount must be greater than zero'], 422);
      }
      $remainingBefore = round((float)$existing['remaining_amount'], 2);
      if ($remainingBefore <= 0) {
        json_out(['success' => false, 'message' => 'This liability is already paid off'], 422);
      }
      $effectivePay = min($payAmt, $remainingBefore);

      $pdo->prepare('UPDATE liabilities SET remaining_amount = GREATEST(0, remaining_amount - ?) WHERE id = ? AND user_id = ?')
        ->execute([$effectivePay, $id, $uid]);

      $accountId = (int)($b['account_id'] ?? 0);
      if ($accountId > 0) {
        $accChk = $pdo->prepare('SELECT COUNT(*) FROM accounts WHERE id = ? AND user_id = ?');
        $accChk->execute([$accountId, $uid]);
        if ($accChk->fetchColumn()) {
          $catStmt = $pdo->prepare("SELECT id FROM categories WHERE user_id = ? AND type = 'expense' AND LOWER(name) REGEXP 'debt|loan|emi|other' ORDER BY (LOWER(name) REGEXP 'debt|loan|emi') DESC LIMIT 1");
          $catStmt->execute([$uid]);
          $catId = $catStmt->fetchColumn() ?: null;
          $pdo->prepare(
            'INSERT INTO transactions (user_id, account_id, category_id, type, amount, description, transaction_date)
             VALUES (?, ?, ?, \'expense\', ?, ?, ?)'
          )->execute([$uid, $accountId, $catId, $effectivePay, 'Loan / Liability payment: ' . $existing['name'], date('Y-m-d')]);
        }
      }

      json_out(['success' => true, 'paid_amount' => $effectivePay]);
    }

    $name = trim($b['name'] ?? '');
    $total = is_numeric($b['total_amount'] ?? null) ? round((float)$b['total_amount'], 2) : 0.0;
    $remaining = is_numeric($b['remaining_amount'] ?? null) ? max(0.0, round((float)$b['remaining_amount'], 2)) : 0.0;
    $rate = is_numeric($b['interest_rate'] ?? null) ? max(0.0, min(100.0, round((float)$b['interest_rate'], 2))) : 0.0;
    $emi = is_numeric($b['monthly_emi'] ?? null) ? max(0.0, round((float)$b['monthly_emi'], 2)) : 0.0;

    if ($name === '' || $total <= 0) {
      json_out(['success' => false, 'message' => 'Valid name and total amount required'], 422);
    }
    if ($remaining > $total) {
      $remaining = $total;
    }

    $pdo->prepare(
      'UPDATE liabilities SET name = ?, total_amount = ?, remaining_amount = ?, interest_rate = ?, monthly_emi = ?
       WHERE id = ? AND user_id = ?'
    )->execute([$name, $total, $remaining, $rate, $emi, $id, $uid]);
    json_out(['success' => true]);

  case 'DELETE':
    $id = (int)($_GET['id'] ?? 0);
    $pdo->prepare('DELETE FROM liabilities WHERE id = ? AND user_id = ?')->execute([$id, $uid]);
    json_out(['success' => true]);

  default:
    json_out(['success' => false, 'message' => 'Method not allowed'], 405);
}
