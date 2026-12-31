<?php
require_once __DIR__ . '/../config/bootstrap.php';
$uid = require_login();
$pdo = db();
ensure_user_schema_migrations($pdo);

function is_valid_iso_date(string $d): bool {
  if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $d)) return false;
  [$y, $m, $day] = array_map('intval', explode('-', $d));
  return checkdate($m, $day, $y);
}

$period = ($_GET['period'] ?? '') ?: date('Y-m');
if (!preg_match('/^\d{4}-\d{2}$/', $period)) {
  json_out(['success' => false, 'message' => 'Invalid period'], 422);
}

$startDate = $_GET['start_date'] ?? null;
$endDate = $_GET['end_date'] ?? null;
if ($startDate !== null || $endDate !== null) {
  if (
    !is_string($startDate) || !is_string($endDate) ||
    !is_valid_iso_date($startDate) || !is_valid_iso_date($endDate) ||
    $startDate > $endDate
  ) {
    json_out(['success' => false, 'message' => 'Invalid date range'], 422);
  }
  $monthStart = $startDate;
  $monthEnd = $endDate;
} else {
  $monthStart = date('Y-m-01');
  $monthEnd = date('Y-m-t');
}
$sixMonthsAgo = date('Y-m-d', strtotime('-5 months', strtotime(substr($monthStart, 0, 7) . '-01')));

$out = ['total_balance' => 0.0, 'month_income' => 0.0, 'month_expense' => 0.0];

$stmt = $pdo->prepare("SELECT COALESCE(SUM(opening_balance),0) FROM accounts WHERE user_id = ?");
$stmt->execute([$uid]);
$openingSum = (float)$stmt->fetchColumn();
$stmt = $pdo->prepare("SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE -amount END),0) FROM transactions WHERE user_id = ?");
$stmt->execute([$uid]);
$txnSum = (float)$stmt->fetchColumn();
$out['total_balance'] = round($openingSum + $txnSum, 2);

$stmt = $pdo->prepare(
  "SELECT type, COALESCE(SUM(amount), 0) AS total FROM transactions
   WHERE user_id = ? AND transaction_date BETWEEN ? AND ? GROUP BY type"
);
$stmt->execute([$uid, $monthStart, $monthEnd]);
foreach ($stmt->fetchAll() as $row) {
  if ($row['type'] === 'income') {
    $out['month_income'] = round((float)$row['total'], 2);
  } else {
    $out['month_expense'] = round((float)$row['total'], 2);
  }
}
$out['month_income'] = round((float)$out['month_income'], 2);

$byCategory = $pdo->prepare(
  "SELECT c.name, c.color, SUM(t.amount) AS total
   FROM transactions t JOIN categories c ON c.id = t.category_id
   WHERE t.user_id = ? AND t.type = 'expense' AND t.transaction_date BETWEEN ? AND ?
   GROUP BY c.id ORDER BY total DESC LIMIT 8"
);
$byCategory->execute([$uid, $monthStart, $monthEnd]);
$out['expense_by_category'] = array_map(function ($r) {
  return ['name' => $r['name'], 'color' => $r['color'], 'value' => round((float)$r['total'], 2)];
}, $byCategory->fetchAll());

$trendStmt = $pdo->prepare(
  "SELECT DATE_FORMAT(transaction_date, '%Y-%m') AS ym, type, SUM(amount) AS total
   FROM transactions WHERE user_id = ? AND transaction_date >= ? GROUP BY ym, type"
);
$trendStmt->execute([$uid, $sixMonthsAgo]);
$trendRaw = [];
foreach ($trendStmt->fetchAll() as $row) {
  $trendRaw[$row['ym']][$row['type']] = (float)$row['total'];
}
$trend = [];
for ($i = 5; $i >= 0; $i--) {
  $ts = strtotime("-$i months", strtotime($monthStart));
  $ym = date('Y-m', $ts);
  $label = date('M', $ts);
  $inc = round($trendRaw[$ym]['income'] ?? 0, 2);
  $trend[] = [
    'ym' => $ym,
    'month' => $label,
    'income' => $inc,
    'expense' => round($trendRaw[$ym]['expense'] ?? 0, 2),
  ];
}
$out['monthly_trend'] = $trend;

$recent = $pdo->prepare(
  "SELECT t.id, t.type, t.amount, t.description, t.transaction_date, c.name AS category_name, c.color
   FROM transactions t LEFT JOIN categories c ON c.id = t.category_id
   WHERE t.user_id = ? ORDER BY t.transaction_date DESC, t.id DESC LIMIT 6"
);
$recent->execute([$uid]);
$out['recent'] = array_map(function ($r) {
  $r['id'] = (int)$r['id'];
  $r['amount'] = (float)$r['amount'];
  return $r;
}, $recent->fetchAll());

$alerts = $pdo->prepare(
  "SELECT c.name, b.amount, COALESCE(s.total, 0) AS spent
   FROM budgets b
   JOIN categories c ON c.id = b.category_id
   LEFT JOIN (
     SELECT category_id, SUM(amount) AS total FROM transactions
     WHERE user_id = ? AND type = 'expense' AND transaction_date BETWEEN ? AND ?
     GROUP BY category_id
   ) s ON s.category_id = b.category_id
   WHERE b.user_id = ? AND b.period = ? AND s.total >= b.amount * 0.8"
);
$alerts->execute([$uid, $monthStart, $monthEnd, $uid, $period]);
$out['budget_alerts'] = array_map(function ($r) {
  return [
    'name' => $r['name'],
    'budget' => (float)$r['amount'],
    'spent' => round((float)$r['spent'], 2),
  ];
}, $alerts->fetchAll());

json_out(array_merge(['success' => true], $out));
