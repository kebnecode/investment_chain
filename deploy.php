<?php
// Deployment script for Investment Chain Web App

echo "Investment Chain Deployment Script\n";
echo "==================================\n\n";

// Check if running from command line
if (php_sapi_name() !== 'cli') {
    die("This script must be run from the command line.\n");
}

// Database configuration
$config = [
    'host' => 'localhost',
    'user' => 'root',
    'pass' => '',
    'name' => 'investment_chain'
];

echo "Connecting to database...\n";

try {
    $pdo = new PDO("mysql:host={$config['host']}", $config['user'], $config['pass']);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "Connected successfully.\n";
    
    // Create database
    echo "Creating database...\n";
    $pdo->exec("CREATE DATABASE IF NOT EXISTS {$config['name']}");
    echo "Database created successfully.\n";
    
    // Use database
    $pdo->exec("USE {$config['name']}");
    
    // Read schema file
    $schemaFile = __DIR__ . '/backend/database/schema.sql';
    
    if (!file_exists($schemaFile)) {
        die("Schema file not found: $schemaFile\n");
    }
    
    echo "Reading schema file...\n";
    $sql = file_get_contents($schemaFile);
    
    if (empty($sql)) {
        die("Schema file is empty.\n");
    }
    
    echo "Executing schema...\n";
    $pdo->exec($sql);
    echo "Schema executed successfully.\n";
    
    // Create admin user
    echo "Creating default admin user...\n";
    
    $adminAddress = '0x0000000000000000000000000000000000000000';
    $adminUsername = 'admin';
    $adminEmail = 'admin@investmentchain.com';
    $adminPassword = password_hash('admin123', PASSWORD_DEFAULT);
    
    $stmt = $pdo->prepare("INSERT IGNORE INTO users (ethereum_address, username, email, password_hash, is_admin) VALUES (?, ?, ?, ?, ?)");
    $stmt->execute([$adminAddress, $adminUsername, $adminEmail, $adminPassword, true]);
    
    echo "Default admin user created:\n";
    echo "  Username: admin\n";
    echo "  Password: admin123\n";
    echo "  IMPORTANT: Change this password after first login!\n\n";
    
    echo "Deployment completed successfully!\n";
    echo "===============================\n";
    echo "Next steps:\n";
    echo "1. Configure your web server to point to this directory\n";
    echo "2. Update the database configuration in backend/config/database.php if needed\n";
    echo "3. Deploy the smart contract to Ethereum network\n";
    echo "4. Update the contract address in the settings table\n";
    echo "5. Login to the admin panel with the default credentials\n";
    
} catch(PDOException $e) {
    die("Database error: " . $e->getMessage() . "\n");
} catch(Exception $e) {
    die("Error: " . $e->getMessage() . "\n");
}
?>