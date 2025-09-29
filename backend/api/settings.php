<?php
require_once 'init.php';

switch($method) {
    case 'GET':
        // Get all settings
        getAllSettings($pdo);
        break;
    case 'PUT':
        // Update settings
        updateSettings($pdo, $input);
        break;
    default:
        http_response_code(405);
        echo json_encode(['message' => 'Method not allowed']);
        break;
}

function getAllSettings($pdo) {
    try {
        $stmt = $pdo->query("SELECT setting_key, setting_value, description FROM settings");
        $settings = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Convert to key-value pairs
        $result = [];
        foreach ($settings as $setting) {
            $result[$setting['setting_key']] = [
                'value' => $setting['setting_value'],
                'description' => $setting['description']
            ];
        }
        
        http_response_code(200);
        echo json_encode($result);
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Error retrieving settings: ' . $e->getMessage()]);
    }
}

function updateSettings($pdo, $input) {
    try {
        $updated = [];
        
        foreach ($input as $key => $value) {
            // Check if setting exists
            $stmt = $pdo->prepare("SELECT id FROM settings WHERE setting_key = ?");
            $stmt->execute([$key]);
            
            if ($stmt->fetch()) {
                // Update existing setting
                $stmt = $pdo->prepare("UPDATE settings SET setting_value = ? WHERE setting_key = ?");
                $stmt->execute([$value, $key]);
                $updated[] = $key;
            }
        }
        
        http_response_code(200);
        echo json_encode(['message' => 'Settings updated successfully', 'updated' => $updated]);
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Error updating settings: ' . $e->getMessage()]);
    }
}
?>