<?php
require_once __DIR__ . '/../config/bootstrap.php';
$uid = require_login();
$pdo = db();

$balanceSql = 'a.opening_balance + COALESCE(SUM(CASE WHEN t.type = \'income\' THEN t.amount ELSE -t.amount END), 0)';

switch ($_SERVER['REQUEST_METHOD']) {
  case 'GET':
    $stmt = $pdo->prepare(
      "SELECT a.id, a.name, a.type, a.opening_balance, $balanceSql AS balance
       FROM accounts a LEFT JOIN transactions t ON t.account_id = a.id
       WHERE a.user_id = ? GROUP BY a.id ORDER BY a.id"
    );
    $stmt->execute([$uid]);
    $salaryInfo = get_user_current_month_salary($pdo, $uid);
    $autoSalary = (float)$salaryInfo['salary'];

    $rows = array_map(function ($r) {
      $r['id'] = (int)$r['id'];
      $r['opening_balance'] = (float)$r['opening_balance'];
      $r['balance'] = round((float)$r['balance'], 2);
      return $r;
    }, $stmt->fetchAll());

    if ($autoSalary > 0 && count($rows) > 0) {
      $bankIdx = -1;
      foreach ($rows as $idx => $acc) {
        if ($acc['type'] === 'bank') { $bankIdx = $idx; break; }
      }
      $targetIdx = $bankIdx >= 0 ? $bankIdx : 0;
      $rows[$targetIdx]['balance'] = round($rows[$targetIdx]['balance'] + $autoSalary, 2);
    }

    json_out(['success' => true, 'accounts' => $rows]);

  case 'POST':
    $b = json_body();
    $name = trim($b['name'] ?? '');
    $type = in_array($b['type'] ?? '', ['cash', 'bank', 'wallet', 'card'], true) ? $b['type'] : 'cash';
    $opening = is_numeric($b['opening_balance'] ?? null) ? (float)$b['opening_balance'] : 0;
    if ($name === '') {
      json_out(['success' => false, 'message' => 'Account name required'], 422);
    }
    $stmt = $pdo->prepare('INSERT INTO accounts (user_id, name, type, opening_balance) VALUES (?, ?, ?, ?)');
    $stmt->execute([$uid, $name, $type, $opening]);
    json_out(['success' => true, 'id' => (int)$pdo->lastInsertId()]);

  case 'PUT':
    $b = json_body();
    $id = (int)($_GET['id'] ?? 0);
    if ($id <= 0) json_out(['success' => false, 'message' => 'Account id required'], 422);
    $name = trim($b['name'] ?? '');
    $type = in_array($b['type'] ?? '', ['cash', 'bank', 'wallet', 'card'], true) ? $b['type'] : 'cash';
    $opening = is_numeric($b['opening_balance'] ?? null) ? (float)$b['opening_balance'] : 0;
    if ($name === '') json_out(['success' => false, 'message' => 'Account name required'], 422);
    $chk = $pdo->prepare('SELECT id FROM accounts WHERE id = ? AND user_id = ?');
    $chk->execute([$id, $uid]);
    if (!$chk->fetch()) json_out(['success' => false, 'message' => 'Account not found'], 404);
    $stmt = $pdo->prepare('UPDATE accounts SET name = ?, type = ?, opening_balance = ? WHERE id = ? AND user_id = ?');
    $stmt->execute([$name, $type, $opening, $id, $uid]);
    json_out(['success' => true]);

  case 'DELETE':
    $id = (int)($_GET['id'] ?? 0);
    $stmt = $pdo->prepare('DELETE FROM accounts WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, $uid]);
    json_out(['success' => true]);
}
