<?php
require_once 'init.php';

switch($method) {
    case 'POST':
        if (isset($request[0]) && $request[0] == 'login') {
            // User login
            loginUser($pdo, $input);
        } else if (isset($request[0]) && $request[0] == 'register') {
            // User registration
            registerUser($pdo, $input);
        } else if (isset($request[0]) && $request[0] == 'verify') {
            // Verify token
            verifyToken($pdo, $input);
        }
        break;
    default:
        http_response_code(405);
        echo json_encode(['message' => 'Method not allowed']);
        break;
}

function generateToken($user_id) {
    $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
    $payload = json_encode(['user_id' => $user_id, 'exp' => time() + 3600]); // Token expires in 1 hour
    
    $base64UrlHeader = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($header));
    $base64UrlPayload = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($payload));
    
    $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, 'investment_chain_secret', true);
    $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
    
    return $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
}

function verifyToken($pdo, $input) {
    if (!isset($input['token'])) {
        http_response_code(400);
        echo json_encode(['message' => 'Token is required']);
        return;
    }
    
    $token = $input['token'];
    $tokenParts = explode('.', $token);
    
    if (count($tokenParts) != 3) {
        http_response_code(400);
        echo json_encode(['message' => 'Invalid token format']);
        return;
    }
    
    list($header, $payload, $signature) = $tokenParts;
    
    $expectedSignature = hash_hmac('sha256', $header . "." . $payload, 'investment_chain_secret', true);
    $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($expectedSignature));
    
    if ($signature !== $base64UrlSignature) {
        http_response_code(401);
        echo json_encode(['message' => 'Invalid token signature']);
        return;
    }
    
    $payloadData = json_decode(base64_decode(str_replace(['-', '_'], ['+', '/'], $payload)), true);
    
    if (isset($payloadData['exp']) && $payloadData['exp'] < time()) {
        http_response_code(401);
        echo json_encode(['message' => 'Token has expired']);
        return;
    }
    
    // Get user info
    $stmt = $pdo->prepare("SELECT id, ethereum_address, username, email, full_name, is_admin FROM users WHERE id = ?");
    $stmt->execute([$payloadData['user_id']]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$user) {
        http_response_code(404);
        echo json_encode(['message' => 'User not found']);
        return;
    }
    
    http_response_code(200);
    echo json_encode(['valid' => true, 'user' => $user]);
}

function loginUser($pdo, $input) {
    if (!isset($input['username']) || !isset($input['password'])) {
        http_response_code(400);
        echo json_encode(['message' => 'Username and password are required']);
        return;
    }
    
    try {
        // Find user by username or email
        $stmt = $pdo->prepare("SELECT id, ethereum_address, username, email, password_hash, is_admin FROM users WHERE username = ? OR email = ?");
        $stmt->execute([$input['username'], $input['username']]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$user) {
            http_response_code(401);
            echo json_encode(['message' => 'Invalid credentials']);
            return;
        }
        
        // Verify password
        if (!password_verify($input['password'], $user['password_hash'])) {
            http_response_code(401);
            echo json_encode(['message' => 'Invalid credentials']);
            return;
        }
        
        // Generate token
        $token = generateToken($user['id']);
        
        http_response_code(200);
        echo json_encode([
            'message' => 'Login successful',
            'token' => $token,
            'user' => [
                'id' => $user['id'],
                'ethereum_address' => $user['ethereum_address'],
                'username' => $user['username'],
                'email' => $user['email'],
                'is_admin' => $user['is_admin']
            ]
        ]);
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Error during login: ' . $e->getMessage()]);
    }
}

function registerUser($pdo, $input) {
    // Validate input
    if (!isset($input['ethereum_address']) || !isset($input['username']) || !isset($input['email']) || !isset($input['password'])) {
        http_response_code(400);
        echo json_encode(['message' => 'Missing required fields: ethereum_address, username, email, password']);
        return;
    }
    
    // Validate Ethereum address format
    if (!preg_match('/^0x[a-fA-F0-9]{40}$/', $input['ethereum_address'])) {
        http_response_code(400);
        echo json_encode(['message' => 'Invalid Ethereum address format']);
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
        
        $user_id = $pdo->lastInsertId();
        
        // Generate token
        $token = generateToken($user_id);
        
        http_response_code(201);
        echo json_encode([
            'message' => 'User registered successfully',
            'token' => $token,
            'user' => [
                'id' => $user_id,
                'ethereum_address' => $input['ethereum_address'],
                'username' => $input['username'],
                'email' => $input['email'],
                'is_admin' => false
            ]
        ]);
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Error during registration: ' . $e->getMessage()]);
    }
}
?>