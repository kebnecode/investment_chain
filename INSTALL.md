# Investment Chain Installation Guide

## Prerequisites

1. PHP 7.4 or higher
2. MySQL 5.7 or higher
3. Web server (Apache, Nginx, etc.)
4. Composer (for PHP dependencies)
5. Node.js and npm (for frontend dependencies)
6. Metamask browser extension

## Installation Steps

### 1. Clone or Download the Repository

```bash
git clone <repository-url>
# or download and extract the ZIP file
```

### 2. Configure the Database

1. Create a MySQL database:
   ```sql
   CREATE DATABASE investment_chain;
   ```

2. Update the database configuration in `backend/config/database.php` if needed:
   ```php
   define('DB_HOST', 'localhost');
   define('DB_USER', 'your_username');
   define('DB_PASS', 'your_password');
   define('DB_NAME', 'investment_chain');
   ```

### 3. Run the Deployment Script

From the command line, run:
```bash
php deploy.php
```

This will:
- Create the database tables
- Create a default admin user (username: admin, password: admin123)

### 4. Deploy the Smart Contract

1. Install Truffle globally:
   ```bash
   npm install -g truffle
   ```

2. Navigate to the contracts directory:
   ```bash
   cd contracts
   ```

3. Compile the smart contract:
   ```bash
   truffle compile
   ```

4. Deploy to your preferred Ethereum network (requires configuration in truffle-config.js):
   ```bash
   truffle migrate --network development
   ```

5. Update the contract address in the admin panel settings after deployment.

### 5. Configure Web Server

Set your web server document root to the project directory.

Example Apache virtual host:
```apache
<VirtualHost *:80>
    DocumentRoot "C:/xampp/htdocs/investment_chain"
    ServerName investmentchain.local
</VirtualHost>
```

### 6. Install Frontend Dependencies

The project uses CDN-hosted libraries, so no additional installation is required.

### 7. Access the Application

1. Open your browser and navigate to your configured domain
2. For admin access, go to `/admin/`
3. Login with the default admin credentials:
   - Username: admin
   - Password: admin123
   - **IMPORTANT**: Change this password immediately after first login!

## Configuration

### Environment Variables

The application uses the following configuration files:
- `backend/config/database.php` - Database configuration
- Admin panel settings - Configurable through the admin interface

### Smart Contract Configuration

After deploying the smart contract:
1. Copy the contract address
2. Login to the admin panel
3. Go to Settings
4. Update the "Smart Contract Address" field
5. Save the settings

## Troubleshooting

### Database Connection Issues

1. Verify database credentials in `backend/config/database.php`
2. Ensure MySQL is running
3. Check that the database `investment_chain` exists

### Smart Contract Issues

1. Ensure you have configured your Ethereum network in `truffle-config.js`
2. Verify you have sufficient ETH for deployment
3. Check that your Ethereum node is running and accessible

### Frontend Issues

1. Ensure all paths in HTML files are correct
2. Check browser console for JavaScript errors
3. Verify Metamask is installed and unlocked

## Security Considerations

1. Change the default admin password immediately
2. Use HTTPS in production
3. Regularly update dependencies
4. Implement proper input validation
5. Use environment variables for sensitive configuration
6. Regularly backup the database

## Support

For issues and questions, please contact the development team.