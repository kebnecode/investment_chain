<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

require_once '../config/database.php';

try {
    // Test database connection
    $stmt = $pdo->query("SELECT 1");
    $dbStatus = $stmt->execute() ? "OK" : "ERROR";
    
    // Get PHP version
    $phpVersion = phpversion();
    
    // Get database version
    $dbVersion = $pdo->getAttribute(PDO::ATTR_SERVER_VERSION);
    
    // Response
    http_response_code(200);
    echo json_encode([
        "status" => "healthy",
        "timestamp" => date('Y-m-d H:i:s'),
        "services" => [
            "database" => $dbStatus,
            "php_version" => $phpVersion,
            "database_version" => $dbVersion
        ]
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "status" => "unhealthy",
        "timestamp" => date('Y-m-d H:i:s'),
        "error" => $e->getMessage()
    ]);
}
?>