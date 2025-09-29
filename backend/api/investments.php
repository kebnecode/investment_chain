<?php
require_once 'init.php';

switch($method) {
    case 'GET':
        if (isset($request[0]) && is_numeric($request[0])) {
            // Get specific investment
            getInvestment($pdo, $request[0]);
        } else {
            // Get all investments or filter by user
            getAllInvestments($pdo);
        }
        break;
    case 'POST':
        // Create new investment
        createInvestment($pdo, $input);
        break;
    case 'PUT':
        if (isset($request[0]) && is_numeric($request[0])) {
            // Update investment
            updateInvestment($pdo, $request[0], $input);
        }
        break;
    case 'DELETE':
        if (isset($request[0]) && is_numeric($request[0])) {
            // Delete investment
            deleteInvestment($pdo, $request[0]);
        }
        break;
    default:
        http_response_code(405);
        echo json_encode(['message' => 'Method not allowed']);
        break;
}

function getAllInvestments($pdo) {
    try {
        $where = "";
        $params = [];
        
        // Check if filtering by user_id
        if (isset($_GET['user_id']) && is_numeric($_GET['user_id'])) {
            $where = " WHERE i.user_id = ?";
            $params[] = $_GET['user_id'];
        }
        
        $sql = "SELECT i.*, u.username, u.ethereum_address as user_ethereum_address 
                FROM investments i 
                JOIN users u ON i.user_id = u.id" . $where . " 
                ORDER BY i.investment_date DESC";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $investments = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        http_response_code(200);
        echo json_encode($investments);
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Error retrieving investments: ' . $e->getMessage()]);
    }
}

function getInvestment($pdo, $id) {
    try {
        $stmt = $pdo->prepare("SELECT i.*, u.username, u.ethereum_address as user_ethereum_address 
                              FROM investments i 
                              JOIN users u ON i.user_id = u.id 
                              WHERE i.id = ?");
        $stmt->execute([$id]);
        $investment = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($investment) {
            http_response_code(200);
            echo json_encode($investment);
        } else {
            http_response_code(404);
            echo json_encode(['message' => 'Investment not found']);
        }
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Error retrieving investment: ' . $e->getMessage()]);
    }
}

function createInvestment($pdo, $input) {
    // Validate input
    if (!isset($input['user_id']) || !isset($input['amount'])) {
        http_response_code(400);
        echo json_encode(['message' => 'Missing required fields: user_id, amount']);
        return;
    }
    
    try {
        // Get user info
        $stmt = $pdo->prepare("SELECT ethereum_address FROM users WHERE id = ?");
        $stmt->execute([$input['user_id']]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$user) {
            http_response_code(404);
            echo json_encode(['message' => 'User not found']);
            return;
        }
        
        // Get settings for calculation
        $stmt = $pdo->query("SELECT setting_key, setting_value FROM settings WHERE setting_key IN ('interest_rate', 'investment_duration')");
        $settings = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);
        
        $interest_rate = isset($settings['interest_rate']) ? $settings['interest_rate'] : 5;
        $duration_days = isset($settings['investment_duration']) ? $settings['investment_duration'] : 365;
        
        // Calculate expected return
        $expected_return = $input['amount'] * (1 + ($interest_rate / 100));
        
        // Insert new investment
        $stmt = $pdo->prepare("INSERT INTO investments (user_id, ethereum_address, amount, transaction_hash, status, interest_rate, duration_days, expected_return) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $input['user_id'],
            $user['ethereum_address'],
            $input['amount'],
            isset($input['transaction_hash']) ? $input['transaction_hash'] : null,
            isset($input['status']) ? $input['status'] : 'pending',
            $interest_rate,
            $duration_days,
            $expected_return
        ]);
        
        http_response_code(201);
        echo json_encode(['message' => 'Investment created successfully', 'id' => $pdo->lastInsertId()]);
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Error creating investment: ' . $e->getMessage()]);
    }
}

function updateInvestment($pdo, $id, $input) {
    try {
        // Check if investment exists
        $stmt = $pdo->prepare("SELECT id FROM investments WHERE id = ?");
        $stmt->execute([$id]);
        
        if (!$stmt->fetch()) {
            http_response_code(404);
            echo json_encode(['message' => 'Investment not found']);
            return;
        }
        
        // Prepare update query
        $fields = [];
        $values = [];
        
        if (isset($input['transaction_hash'])) {
            $fields[] = "transaction_hash = ?";
            $values[] = $input['transaction_hash'];
        }
        
        if (isset($input['status'])) {
            $fields[] = "status = ?";
            $values[] = $input['status'];
        }
        
        if (isset($input['completion_date'])) {
            $fields[] = "completion_date = ?";
            $values[] = $input['completion_date'];
        }
        
        if (empty($fields)) {
            http_response_code(400);
            echo json_encode(['message' => 'No fields to update']);
            return;
        }
        
        $values[] = $id;
        
        $sql = "UPDATE investments SET " . implode(", ", $fields) . " WHERE id = ?";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($values);
        
        http_response_code(200);
        echo json_encode(['message' => 'Investment updated successfully']);
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Error updating investment: ' . $e->getMessage()]);
    }
}

function deleteInvestment($pdo, $id) {
    try {
        $stmt = $pdo->prepare("DELETE FROM investments WHERE id = ?");
        $stmt->execute([$id]);
        
        if ($stmt->rowCount() > 0) {
            http_response_code(200);
            echo json_encode(['message' => 'Investment deleted successfully']);
        } else {
            http_response_code(404);
            echo json_encode(['message' => 'Investment not found']);
        }
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Error deleting investment: ' . $e->getMessage()]);
    }
}
?>