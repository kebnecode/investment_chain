<?php
require_once 'init.php';

switch($method) {
    case 'GET':
        if (isset($request[0]) && is_numeric($request[0])) {
            // Get specific user
            getUser($pdo, $request[0]);
        } else {
            // Get all users
            getAllUsers($pdo);
        }
        break;
    case 'POST':
        // Create new user
        createUser($pdo, $input);
        break;
    case 'PUT':
        if (isset($request[0]) && is_numeric($request[0])) {
            // Update user
            updateUser($pdo, $request[0], $input);
        }
        break;
    case 'DELETE':
        if (isset($request[0]) && is_numeric($request[0])) {
            // Delete user
            deleteUser($pdo, $request[0]);
        }
        break;
    default:
        http_response_code(405);
        echo json_encode(['message' => 'Method not allowed']);
        break;
}

function getAllUsers($pdo) {
    try {
        $stmt = $pdo->query("SELECT id, ethereum_address, username, email, full_name, phone, created_at, is_admin, is_verified FROM users");
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        http_response_code(200);
        echo json_encode($users);
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Error retrieving users: ' . $e->getMessage()]);
    }
}

function getUser($pdo, $id) {
    try {
        $stmt = $pdo->prepare("SELECT id, ethereum_address, username, email, full_name, phone, created_at, is_admin, is_verified FROM users WHERE id = ?");
        $stmt->execute([$id]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($user) {
            http_response_code(200);
            echo json_encode($user);
        } else {
            http_response_code(404);
            echo json_encode(['message' => 'User not found']);
        }
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Error retrieving user: ' . $e->getMessage()]);
    }
}

function createUser($pdo, $input) {
    // Validate input
    if (!isset($input['ethereum_address']) || !isset($input['username']) || !isset($input['email']) || !isset($input['password'])) {
        http_response_code(400);
        echo json_encode(['message' => 'Missing required fields']);
        return;
    }
    
    try {
        // Check if user already exists
        $stmt = $pdo->prepare("SELECT id FROM users WHERE ethereum_address = ? OR username = ? OR email = ?");
        $stmt->execute([$input['ethereum_address'], $input['username'], $input['email']]);
        
        if ($stmt->fetch()) {
            http_response_code(409);
            echo json_encode(['message' => 'User already exists with this Ethereum address, username, or email']);
            return;
        }
        
        // Hash password
        $password_hash = password_hash($input['password'], PASSWORD_DEFAULT);
        
        // Insert new user
        $stmt = $pdo->prepare("INSERT INTO users (ethereum_address, username, email, password_hash, full_name, phone) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $input['ethereum_address'],
            $input['username'],
            $input['email'],
            $password_hash,
            isset($input['full_name']) ? $input['full_name'] : '',
            isset($input['phone']) ? $input['phone'] : ''
        ]);
        
        http_response_code(201);
        echo json_encode(['message' => 'User created successfully', 'id' => $pdo->lastInsertId()]);
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Error creating user: ' . $e->getMessage()]);
    }
}

function updateUser($pdo, $id, $input) {
    try {
        // Check if user exists
        $stmt = $pdo->prepare("SELECT id FROM users WHERE id = ?");
        $stmt->execute([$id]);
        
        if (!$stmt->fetch()) {
            http_response_code(404);
            echo json_encode(['message' => 'User not found']);
            return;
        }
        
        // Prepare update query
        $fields = [];
        $values = [];
        
        if (isset($input['ethereum_address'])) {
            $fields[] = "ethereum_address = ?";
            $values[] = $input['ethereum_address'];
        }
        
        if (isset($input['username'])) {
            $fields[] = "username = ?";
            $values[] = $input['username'];
        }
        
        if (isset($input['email'])) {
            $fields[] = "email = ?";
            $values[] = $input['email'];
        }
        
        if (isset($input['full_name'])) {
            $fields[] = "full_name = ?";
            $values[] = $input['full_name'];
        }
        
        if (isset($input['phone'])) {
            $fields[] = "phone = ?";
            $values[] = $input['phone'];
        }
        
        if (isset($input['is_admin'])) {
            $fields[] = "is_admin = ?";
            $values[] = $input['is_admin'] ? 1 : 0;
        }
        
        if (isset($input['is_verified'])) {
            $fields[] = "is_verified = ?";
            $values[] = $input['is_verified'] ? 1 : 0;
        }
        
        if (empty($fields)) {
            http_response_code(400);
            echo json_encode(['message' => 'No fields to update']);
            return;
        }
        
        $values[] = $id;
        
        $sql = "UPDATE users SET " . implode(", ", $fields) . " WHERE id = ?";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($values);
        
        http_response_code(200);
        echo json_encode(['message' => 'User updated successfully']);
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Error updating user: ' . $e->getMessage()]);
    }
}

function deleteUser($pdo, $id) {
    try {
        $stmt = $pdo->prepare("DELETE FROM users WHERE id = ?");
        $stmt->execute([$id]);
        
        if ($stmt->rowCount() > 0) {
            http_response_code(200);
            echo json_encode(['message' => 'User deleted successfully']);
        } else {
            http_response_code(404);
            echo json_encode(['message' => 'User not found']);
        }
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Error deleting user: ' . $e->getMessage()]);
    }
}
?>