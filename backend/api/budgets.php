<?php
require_once __DIR__ . '/../config/bootstrap.php';
$uid = require_login();
$pdo = db();
ensure_user_schema_migrations($pdo);
ensure_default_categories($pdo, $uid);

switch ($_SERVER['REQUEST_METHOD']) {
  case 'GET':
    $period = ($_GET['period'] ?? '') ?: date('Y-m');
    if (!preg_match('/^\d{4}-\d{2}$/', $period)) {
      json_out(['success' => false, 'message' => 'Invalid period'], 422);
    }

    $startDate = $_GET['start_date'] ?? null;
    $endDate = $_GET['end_date'] ?? null;
    $hasCustomRange = false;
    if ($startDate && $endDate && preg_match('/^\d{4}-\d{2}-\d{2}$/', $startDate) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $endDate)) {
      $hasCustomRange = true;
    }

    // Calculate monthly income for this period (including salary)
    $today = date('Y-m-d');
    $salaryInfo = get_user_current_month_salary($pdo, $uid);
    if ($hasCustomRange) {
      $isCurrentWindow = ($today >= $startDate && $today <= $endDate);
      $autoSalary = $isCurrentWindow ? (float)$salaryInfo['salary'] : 0.0;
      $incStmt = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE user_id = ? AND type = 'income' AND transaction_date BETWEEN ? AND ?");
      $incStmt->execute([$uid, $startDate, $endDate]);
    } else {
      $isCurrentMonth = ($period === date('Y-m'));
      $autoSalary = $isCurrentMonth ? (float)$salaryInfo['salary'] : 0.0;
      $incStmt = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE user_id = ? AND type = 'income' AND DATE_FORMAT(transaction_date, '%Y-%m') = ?");
      $incStmt->execute([$uid, $period]);
    }
    $periodTxnIncome = (float)$incStmt->fetchColumn();

    $monthlyIncome = round($periodTxnIncome + $autoSalary, 2);
    if ($monthlyIncome <= 0 && !empty($salaryInfo['base_salary'])) {
      $monthlyIncome = (float)$salaryInfo['base_salary'];
    }

    $spentCondition = $hasCustomRange ? "transaction_date BETWEEN ? AND ?" : "DATE_FORMAT(transaction_date, '%Y-%m') = ?";
    $sql = "SELECT c.id AS category_id, c.name AS category_name, c.color,
              b.id AS budget_id,
              b.amount AS custom_budget_amount,
              b.notes AS notes,
              COALESCE(spent.total, 0) AS spent
       FROM categories c
       LEFT JOIN budgets b 
              ON b.category_id = c.id 
             AND b.user_id = ? 
             AND b.period = ?
       LEFT JOIN (
         SELECT category_id, SUM(amount) AS total
         FROM transactions
         WHERE user_id = ? AND type = 'expense' AND $spentCondition
         GROUP BY category_id
       ) spent ON spent.category_id = c.id
       WHERE c.user_id = ? AND c.type = 'expense'
       ORDER BY (b.amount IS NOT NULL) DESC, spent DESC, c.name ASC";

    $stmt = $pdo->prepare($sql);
    $execParams = $hasCustomRange 
      ? [$uid, $period, $uid, $startDate, $endDate, $uid]
      : [$uid, $period, $uid, $period, $uid];
    $stmt->execute($execParams);
    $rows = array_map(function ($r) {
      return [
        'id' => null,
        'category_id' => (int)$r['category_id'],
        'category_name' => $r['category_name'],
        'color' => $r['color'],
        'custom_budget_amount' => null,
        'budget_amount' => null,
        'has_custom_budget' => false,
        'notes' => '',
        'spent' => round((float)$r['spent'], 2),
      ];
    }, $stmt->fetchAll());
    json_out([
      'success' => true,
      'budgets' => $rows,
      'monthly_income' => $monthlyIncome,
      'base_salary' => (float)$salaryInfo['base_salary'],
      'start_date' => $hasCustomRange ? $startDate : null,
      'end_date' => $hasCustomRange ? $endDate : null,
    ]);

  case 'POST':
  case 'DELETE':
    json_out(['success' => false, 'message' => 'Custom budget limits are disabled. Budgets use automatic recommended limits.'], 403);
}
