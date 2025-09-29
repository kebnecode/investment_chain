// Admin Panel JavaScript for Investment Chain Web App

// Global variables
let adminUser = null;
let users = [];
let investments = [];
let web3 = null;

// DOM Elements
const adminLoginForm = document.getElementById('adminLoginForm');
const adminLogoutBtn = document.getElementById('adminLogoutBtn');
const connectWalletAdminBtn = document.getElementById('connectWalletAdmin');

// Initialize the admin panel
document.addEventListener('DOMContentLoaded', async function() {
    // Check if admin is already logged in
    const token = localStorage.getItem('token');
    if (token) {
        try {
            const response = await fetch('../backend/api/auth.php/verify', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',

                },
                body: JSON.stringify({ token: token })
            });
            
            const data = await response.json();
            
            if (data.valid && data.user.is_admin) {
                adminUser = data.user;
                showAdminDashboard();
                loadAdminData();
            } else {
                localStorage.removeItem('token');
                showAdminLogin();
            }
        } catch (error) {
            console.error('Error verifying token:', error);
            localStorage.removeItem('token');
            showAdminLogin();
        }
    } else {
        showAdminLogin();
    }
    
    // Initialize event listeners
    initAdminEventListeners();
});

// Initialize event listeners
function initAdminEventListeners() {
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', handleAdminLogin);
    }
    
    if (adminLogoutBtn) {
        adminLogoutBtn.addEventListener('click', handleAdminLogout);
    }
    
    if (connectWalletAdminBtn) {
        connectWalletAdminBtn.addEventListener('click', connectWallet);
    }
    
    // Settings form
    const settingsForm = document.getElementById('settingsForm');
    if (settingsForm) {
        settingsForm.addEventListener('submit', handleSettingsUpdate);
    }
    
    // Modal close buttons
    const closeButtons = document.querySelectorAll('.close');
    closeButtons.forEach(button => {
        button.addEventListener('click', function() {
            this.closest('.modal').style.display = 'none';
        });
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            event.target.style.display = 'none';
        }
    });
}

// Handle admin login
async function handleAdminLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('adminUsername').value;
    const password = document.getElementById('adminPassword').value;
    
    try {
        const response = await fetch('../backend/api/auth.php/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok && data.user.is_admin) {
            // Save token to localStorage
            localStorage.setItem('token', data.token);
            adminUser = data.user;
            
            // Show success message
            Swal.fire({
                icon: 'success',
                title: 'Login Successful',
                text: 'Welcome to the admin panel!',
                confirmButtonText: 'Continue'
            }).then(() => {
                showAdminDashboard();
                loadAdminData();
            });
        } else if (response.ok && !data.user.is_admin) {
            Swal.fire({
                icon: 'error',
                title: 'Access Denied',
                text: 'You do not have admin privileges.',
                confirmButtonText: 'OK'
            });
        } else {
            Swal.fire({
                icon: 'error',
                title: 'Login Failed',
                text: data.message || 'Invalid username or password',
                confirmButtonText: 'OK'
            });
        }
    } catch (error) {
        console.error('Login error:', error);
        Swal.fire({
            icon: 'error',
            title: 'Login Error',
            text: 'An error occurred during login. Please try again.',
            confirmButtonText: 'OK'
        });
    }
}

// Handle admin logout
function handleAdminLogout() {
    Swal.fire({
        title: 'Confirm Logout',
        text: 'Are you sure you want to logout from the admin panel?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, Logout',
        cancelButtonText: 'Cancel'
    }).then((result) => {
        if (result.isConfirmed) {
            // Clear user data
            localStorage.removeItem('token');
            adminUser = null;
            
            // Update UI
            showAdminLogin();
            
            Swal.fire({
                icon: 'success',
                title: 'Logged Out',
                text: 'You have been successfully logged out.',
                confirmButtonText: 'OK'
            });
        }
    });
}

// Show admin dashboard
function showAdminDashboard() {
    document.getElementById('adminLogin').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'block';
}

// Show admin login
function showAdminLogin() {
    document.getElementById('adminDashboard').style.display = 'none';
    document.getElementById('adminLogin').style.display = 'block';
}

// Load admin data
async function loadAdminData() {
    await loadUsers();
    await loadInvestments();
    await loadSettings();
}

// Load users
async function loadUsers() {
    try {
        const response = await fetch('../backend/api/users.php');
        users = await response.json();
        
        const usersContainer = document.getElementById('usersList');
        usersContainer.innerHTML = '';
        
        if (users.length === 0) {
            usersContainer.innerHTML = '<p>No users found.</p>';
            return;
        }
        
        users.forEach(user => {
            const userElement = document.createElement('tr');
            userElement.innerHTML = `
                <td>${user.id}</td>
                <td>${user.username}</td>
                <td>${user.email}</td>
                <td>${user.ethereum_address}</td>
                <td>${user.full_name || '-'}</td>
                <td>${user.phone || '-'}</td>
                <td>${user.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}</td>
                <td>
                    <span class="status-${user.is_admin ? 'active' : 'inactive'}">
                        ${user.is_admin ? 'Admin' : 'User'}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="editUser(${user.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteUser(${user.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            usersContainer.appendChild(userElement);
        });
    } catch (error) {
        console.error('Error loading users:', error);
        Swal.fire({
            icon: 'error',
            title: 'Load Error',
            text: 'Failed to load users data.',
            confirmButtonText: 'OK'
        });
    }
}

// Load investments
async function loadInvestments() {
    try {
        const response = await fetch('../backend/api/investments.php');
        investments = await response.json();
        
        const investmentsContainer = document.getElementById('investmentsList');
        investmentsContainer.innerHTML = '';
        
        if (investments.length === 0) {
            investmentsContainer.innerHTML = '<p>No investments found.</p>';
            return;
        }
        
        investments.forEach(investment => {
            const investmentElement = document.createElement('tr');
            investmentElement.innerHTML = `
                <td>${investment.id}</td>
                <td>${investment.username}</td>
                <td>${investment.user_ethereum_address}</td>
                <td>${investment.amount} ETH</td>
                <td>${investment.expected_return} ETH</td>
                <td>${investment.interest_rate}%</td>
                <td>${investment.duration_days} days</td>
                <td>${investment.investment_date ? new Date(investment.investment_date).toLocaleDateString() : '-'}</td>
                <td>
                    <span class="status-${investment.status}">
                        ${investment.status}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="editInvestment(${investment.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                </td>
            `;
            investmentsContainer.appendChild(investmentElement);
        });
    } catch (error) {
        console.error('Error loading investments:', error);
        Swal.fire({
            icon: 'error',
            title: 'Load Error',
            text: 'Failed to load investments data.',
            confirmButtonText: 'OK'
        });
    }
}

// Load settings
async function loadSettings() {
    try {
        const response = await fetch('../backend/api/settings.php');
        const settings = await response.json();
        
        // Populate settings form
        document.getElementById('minimumInvestment').value = settings.minimum_investment?.value || '0.01';
        document.getElementById('maximumInvestment').value = settings.maximum_investment?.value || '100';
        document.getElementById('interestRate').value = settings.interest_rate?.value || '5';
        document.getElementById('investmentDuration').value = settings.investment_duration?.value || '365';
        document.getElementById('contractAddress').value = settings.contract_address?.value || '';
        document.getElementById('rpcEndpoint').value = settings.rpc_endpoint?.value || '';
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

// Handle settings update
async function handleSettingsUpdate(e) {
    e.preventDefault();
    
    const settings = {
        minimum_investment: document.getElementById('minimumInvestment').value,
        maximum_investment: document.getElementById('maximumInvestment').value,
        interest_rate: document.getElementById('interestRate').value,
        investment_duration: document.getElementById('investmentDuration').value,
        contract_address: document.getElementById('contractAddress').value,
        rpc_endpoint: document.getElementById('rpcEndpoint').value
    };
    
    try {
        const response = await fetch('../backend/api/settings.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(settings)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            Swal.fire({
                icon: 'success',
                title: 'Settings Updated',
                text: 'Settings have been updated successfully!',
                confirmButtonText: 'OK'
            });
        } else {
            throw new Error(data.message || 'Failed to update settings');
        }
    } catch (error) {
        console.error('Settings update error:', error);
        Swal.fire({
            icon: 'error',
            title: 'Update Failed',
            text: error.message || 'An error occurred while updating settings.',
            confirmButtonText: 'OK'
        });
    }
}

// Edit user function
function editUser(userId) {
    const user = users.find(u => u.id == userId);
    if (!user) return;
    
    // Populate edit user modal
    document.getElementById('editUserId').value = user.id;
    document.getElementById('editUsername').value = user.username;
    document.getElementById('editEmail').value = user.email;
    document.getElementById('editEthereumAddress').value = user.ethereum_address;
    document.getElementById('editFullName').value = user.full_name || '';
    document.getElementById('editPhone').value = user.phone || '';
    document.getElementById('editIsAdmin').checked = user.is_admin;
    document.getElementById('editIsVerified').checked = user.is_verified;
    
    // Show modal
    document.getElementById('editUserModal').style.display = 'flex';
}

// Delete user function
function deleteUser(userId) {
    Swal.fire({
        title: 'Delete User',
        text: 'Are you sure you want to delete this user? This action cannot be undone.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, Delete',
        cancelButtonText: 'Cancel'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const response = await fetch(`../backend/api/users.php/${userId}`, {
                    method: 'DELETE'
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    Swal.fire({
                        icon: 'success',
                        title: 'User Deleted',
                        text: 'User has been deleted successfully!',
                        confirmButtonText: 'OK'
                    }).then(() => {
                        loadUsers();
                    });
                } else {
                    throw new Error(data.message || 'Failed to delete user');
                }
            } catch (error) {
                console.error('Delete user error:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Delete Failed',
                    text: error.message || 'An error occurred while deleting the user.',
                    confirmButtonText: 'OK'
                });
            }
        }
    });
}

// Edit investment function
function editInvestment(investmentId) {
    const investment = investments.find(i => i.id == investmentId);
    if (!investment) return;
    
    // Populate edit investment modal
    document.getElementById('editInvestmentId').value = investment.id;
    document.getElementById('editTransactionHash').value = investment.transaction_hash || '';
    document.getElementById('editInvestmentStatus').value = investment.status;
    
    // Show modal
    document.getElementById('editInvestmentModal').style.display = 'flex';
}

// Save user changes
async function saveUserChanges() {
    const userId = document.getElementById('editUserId').value;
    const userData = {
        username: document.getElementById('editUsername').value,
        email: document.getElementById('editEmail').value,
        ethereum_address: document.getElementById('editEthereumAddress').value,
        full_name: document.getElementById('editFullName').value,
        phone: document.getElementById('editPhone').value,
        is_admin: document.getElementById('editIsAdmin').checked,
        is_verified: document.getElementById('editIsVerified').checked
    };
    
    try {
        const response = await fetch(`../backend/api/users.php/${userId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(userData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            Swal.fire({
                icon: 'success',
                title: 'User Updated',
                text: 'User information has been updated successfully!',
                confirmButtonText: 'OK'
            }).then(() => {
                document.getElementById('editUserModal').style.display = 'none';
                loadUsers();
            });
        } else {
            throw new Error(data.message || 'Failed to update user');
        }
    } catch (error) {
        console.error('Update user error:', error);
        Swal.fire({
            icon: 'error',
            title: 'Update Failed',
            text: error.message || 'An error occurred while updating the user.',
            confirmButtonText: 'OK'
        });
    }
}

// Save investment changes
async function saveInvestmentChanges() {
    const investmentId = document.getElementById('editInvestmentId').value;
    const investmentData = {
        transaction_hash: document.getElementById('editTransactionHash').value,
        status: document.getElementById('editInvestmentStatus').value
    };
    
    try {
        const response = await fetch(`../backend/api/investments.php/${investmentId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(investmentData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            Swal.fire({
                icon: 'success',
                title: 'Investment Updated',
                text: 'Investment information has been updated successfully!',
                confirmButtonText: 'OK'
            }).then(() => {
                document.getElementById('editInvestmentModal').style.display = 'none';
                loadInvestments();
            });
        } else {
            throw new Error(data.message || 'Failed to update investment');
        }
    } catch (error) {
        console.error('Update investment error:', error);
        Swal.fire({
            icon: 'error',
            title: 'Update Failed',
            text: error.message || 'An error occurred while updating the investment.',
            confirmButtonText: 'OK'
        });
    }
}

// Connect to Metamask
async function connectWallet() {
    if (typeof window.ethereum !== 'undefined') {
        try {
            // Request account access
            const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
            const account = accounts[0];
            
            // Initialize Web3
            web3 = new Web3(window.ethereum);
            
            // Update UI
            updateWalletStatus(account, true);
            
            // Show success message
            Swal.fire({
                icon: 'success',
                title: 'Wallet Connected',
                text: 'Your Metamask wallet has been successfully connected!',
                confirmButtonText: 'OK'
            });
        } catch (error) {
            console.error('Error connecting to Metamask:', error);
            Swal.fire({
                icon: 'error',
                title: 'Connection Failed',
                text: 'Failed to connect to Metamask. Please try again.',
                confirmButtonText: 'OK'
            });
        }
    } else {
        Swal.fire({
            icon: 'error',
            title: 'Metamask Not Found',
            text: 'Please install Metamask extension to use this feature.',
            confirmButtonText: 'OK'
        });
    }
}

// Update wallet status UI
function updateWalletStatus(account, isConnected) {
    const walletStatusElements = document.querySelectorAll('.wallet-status');
    walletStatusElements.forEach(element => {
        element.innerHTML = `
            <span class="${isConnected ? 'metamask-connected' : 'metamask-disconnected'}">
                <i class="fas fa-circle"></i>
            </span>
            ${isConnected ? `Connected: ${account.substring(0, 6)}...${account.substring(38)}` : 'Not Connected'}
        `;
    });
    
    const connectButtons = document.querySelectorAll('[id^="connectWallet"]');
    connectButtons.forEach(button => {
        button.textContent = isConnected ? 'Wallet Connected' : 'Connect Wallet';
        button.disabled = isConnected;
    });
}
