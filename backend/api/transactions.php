<?php
require_once __DIR__ . '/../config/bootstrap.php';
$uid = require_login();
$pdo = db();


function csv_safe_cell($value): string {
  $str = (string)$value;
  if ($str !== '' && preg_match('/^[=+\-@\t\r]/', $str)) {
    return "'" . $str;
  }
  return $str;
}

switch ($_SERVER['REQUEST_METHOD']) {
  case 'GET':
    if (($_GET['action'] ?? '') === 'export') {
      $where = ['t.user_id = ?'];
      $params = [$uid];
      if (!empty($_GET['from']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $_GET['from'])) { $where[] = 't.transaction_date >= ?'; $params[] = $_GET['from']; }
      if (!empty($_GET['to']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $_GET['to'])) { $where[] = 't.transaction_date <= ?'; $params[] = $_GET['to']; }
      $filterType = !empty($_GET['type']) && in_array($_GET['type'], ['income', 'expense'], true) ? $_GET['type'] : '';
      if ($filterType !== '') { $where[] = 't.type = ?'; $params[] = $filterType; }
      $filterCat = !empty($_GET['category_id']) ? (int)$_GET['category_id'] : 0;
      if ($filterCat > 0) { $where[] = 't.category_id = ?'; $params[] = $filterCat; }
      $filterAcc = !empty($_GET['account_id']) ? (int)$_GET['account_id'] : 0;
      if ($filterAcc > 0) { $where[] = 't.account_id = ?'; $params[] = $filterAcc; }
      $filterSearch = trim($_GET['search'] ?? '');
      if ($filterSearch !== '') {
        $where[] = '(t.description LIKE ? OR c.name LIKE ?)';
        $s = '%' . $filterSearch . '%';
        array_push($params, $s, $s);
      }
      $stmt = $pdo->prepare(
        "SELECT t.transaction_date, t.type, c.name AS category, a.name AS account,
                t.amount, t.description
         FROM transactions t
         LEFT JOIN categories c ON c.id = t.category_id
         LEFT JOIN accounts a ON a.id = t.account_id
         WHERE " . implode(' AND ', $where) .
        " ORDER BY t.transaction_date DESC, t.id DESC"
      );
      $stmt->execute($params);
      header('Content-Type: text/csv; charset=utf-8');
      header('Content-Disposition: attachment; filename="selffin-transactions-' . date('Y-m-d') . '.csv"');
      header('Cache-Control: no-store');
      echo "\xEF\xBB\xBF";
      $out = fopen('php://output', 'w');
      fputcsv($out, ['Date', 'Type', 'Category', 'Account', 'Amount (Rs)', 'Description']);
      $salaryInfo = get_user_current_month_salary($pdo, $uid);
      if ($salaryInfo['salary'] > 0 && ($filterType === '' || $filterType === 'income') && $filterCat === 0 && $filterAcc === 0) {
        $from = $_GET['from'] ?? '';
        $to = $_GET['to'] ?? '';
        $currentMonthStart = date('Y-m-01');
        $today = date('Y-m-d');
        if ((!$from || $from <= $today) && (!$to || $to >= $currentMonthStart)) {
          $desc = !empty($salaryInfo['office_name']) ? trim($salaryInfo['office_name']) . ' Salary' : 'Monthly Salary';
          if ($filterSearch === '' || stripos($desc, $filterSearch) !== false || stripos('Salary', $filterSearch) !== false) {
            fputcsv($out, [$currentMonthStart, 'income', 'Salary', 'Cash / Bank', $salaryInfo['salary'], csv_safe_cell($desc)]);
          }
        }
      }
      foreach ($stmt->fetchAll() as $row) {
        $row['category'] = csv_safe_cell($row['category'] ?? '');
        $row['account'] = csv_safe_cell($row['account'] ?? '');
        $row['description'] = csv_safe_cell($row['description'] ?? '');
        fputcsv($out, $row);
      }
      fclose($out);
      exit;
    }

    $where = ['t.user_id = ?'];
    $params = [$uid];
    if (!empty($_GET['from'])) { $where[] = 't.transaction_date >= ?'; $params[] = $_GET['from']; }
    if (!empty($_GET['to'])) { $where[] = 't.transaction_date <= ?'; $params[] = $_GET['to']; }
    if (!empty($_GET['type']) && in_array($_GET['type'], ['income', 'expense'], true)) {
      $where[] = 't.type = ?';
      $params[] = $_GET['type'];
    }
    if (!empty($_GET['category_id'])) { $where[] = 't.category_id = ?'; $params[] = (int)$_GET['category_id']; }
    if (!empty($_GET['account_id'])) { $where[] = 't.account_id = ?'; $params[] = (int)$_GET['account_id']; }
    if (!empty($_GET['search'])) {
      $where[] = '(t.description LIKE ? OR c.name LIKE ?)';
      $s = '%' . $_GET['search'] . '%';
      array_push($params, $s, $s);
    }
    $stmt = $pdo->prepare(
      "SELECT t.id, t.type, t.amount, t.description, t.transaction_date,
              t.category_id, t.account_id, c.name AS category_name, c.color AS category_color,
              a.name AS account_name
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN accounts a ON a.id = t.account_id
       WHERE " . implode(' AND ', $where) .
      " ORDER BY t.transaction_date DESC, t.id DESC LIMIT 500"
    );
    $stmt->execute($params);
    $rows = array_map(function ($r) {
      $r['id'] = (int)$r['id'];
      $r['amount'] = (float)$r['amount'];
      $r['category_id'] = $r['category_id'] !== null ? (int)$r['category_id'] : null;
      $r['account_id'] = (int)$r['account_id'];
      return $r;
    }, $stmt->fetchAll());
    json_out(['success' => true, 'transactions' => $rows]);

  case 'POST':
  case 'PUT':
    $b = json_body();
    $id = (int)($_GET['id'] ?? 0);
    $type = in_array($b['type'] ?? '', ['income', 'expense'], true) ? $b['type'] : null;
    $amount = is_numeric($b['amount'] ?? null) ? round((float)$b['amount'], 2) : null;
    $accountId = (int)($b['account_id'] ?? 0);
    $categoryId = isset($b['category_id']) && $b['category_id'] !== null && $b['category_id'] !== '' ? (int)$b['category_id'] : null;
    $description = trim($b['description'] ?? '');
    $date = $b['transaction_date'] ?? '';
    if (!$type || $amount === null || $amount <= 0 || !$accountId || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
      json_out(['success' => false, 'message' => 'Valid type, amount, account and date required'], 422);
    }

    $check = $pdo->prepare('SELECT COUNT(*) FROM accounts WHERE id = ? AND user_id = ?');
    $check->execute([$accountId, $uid]);
    if (!$check->fetchColumn()) {
      json_out(['success' => false, 'message' => 'Invalid account'], 422);
    }
    if ($categoryId !== null) {
      $check = $pdo->prepare('SELECT COUNT(*) FROM categories WHERE id = ? AND user_id = ?');
      $check->execute([$categoryId, $uid]);
      if (!$check->fetchColumn()) {
        $categoryId = null;
      }
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
      $stmt = $pdo->prepare(
        'INSERT INTO transactions (user_id, account_id, category_id, type, amount, description, transaction_date)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
      );
      $stmt->execute([$uid, $accountId, $categoryId, $type, $amount, $description, $date]);
      json_out(['success' => true, 'id' => (int)$pdo->lastInsertId()]);
    } else {
      if ($id <= 0) {
        json_out(['success' => false, 'message' => 'Transaction ID required'], 422);
      }
      $ownChk = $pdo->prepare('SELECT id FROM transactions WHERE id = ? AND user_id = ?');
      $ownChk->execute([$id, $uid]);
      if (!$ownChk->fetch()) {
        json_out(['success' => false, 'message' => 'Transaction not found'], 404);
      }
      $stmt = $pdo->prepare(
        'UPDATE transactions SET account_id = ?, category_id = ?, type = ?, amount = ?, description = ?, transaction_date = ?
         WHERE id = ? AND user_id = ?'
      );
      $stmt->execute([$accountId, $categoryId, $type, $amount, $description, $date, $id, $uid]);
      json_out(['success' => true]);
    }

  case 'DELETE':
    $id = (int)($_GET['id'] ?? 0);
    $stmt = $pdo->prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, $uid]);
    json_out(['success' => true]);
}
