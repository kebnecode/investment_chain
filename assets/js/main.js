// Main JavaScript for Investment Chain Web App

// Global variables
let currentUser = null;
let web3 = null;
let contract = null;
let contractAddress = null;

// DOM Elements
const connectWalletBtn = document.getElementById('connectWallet');
const connectWalletHomeBtn = document.getElementById('connectWalletHome');
const walletStatus = document.getElementById('walletStatus');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const investmentForm = document.getElementById('investmentForm');
const logoutBtn = document.getElementById('logoutBtn');

// Initialize the app
document.addEventListener('DOMContentLoaded', async function() {
    // Check if user is already logged in
    const token = localStorage.getItem('token');
    if (token) {
        try {
            const response = await fetch('backend/api/auth.php/verify', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ token: token })
            });
            
            const data = await response.json();
            
            if (data.valid) {
                currentUser = data.user;
                showDashboard();
            } else {
                localStorage.removeItem('token');
            }
        } catch (error) {
            console.error('Error verifying token:', error);
            localStorage.removeItem('token');
        }
    }
    
    // Load contract address
    try {
        const response = await fetch('backend/api/settings.php');
        const settings = await response.json();
        contractAddress = settings.contract_address?.value || '';
    } catch (error) {
        console.error('Error loading settings:', error);
    }
    
    // Initialize event listeners
    initEventListeners();
});

// Initialize event listeners
function initEventListeners() {
    if (connectWalletBtn) {
        connectWalletBtn.addEventListener('click', connectWallet);
    }
    
    if (connectWalletHomeBtn) {
        connectWalletHomeBtn.addEventListener('click', connectWallet);
    }
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    if (investmentForm) {
        investmentForm.addEventListener('submit', handleInvestment);
    }
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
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
    if (walletStatus) {
        walletStatus.innerHTML = `
            <span class="${isConnected ? 'metamask-connected' : 'metamask-disconnected'}">
                <i class="fas fa-circle"></i>
            </span>
            ${isConnected ? `Connected: ${account.substring(0, 6)}...${account.substring(38)}` : 'Not Connected'}
        `;
    }
    
    if (connectWalletBtn) {
        connectWalletBtn.textContent = isConnected ? 'Wallet Connected' : 'Connect Wallet';
        connectWalletBtn.disabled = isConnected;
    }
}

// Handle user login
async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const response = await fetch('backend/api/auth.php/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Save token to localStorage
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            
            // Show success message
            Swal.fire({
                icon: 'success',
                title: 'Login Successful',
                text: 'You have been successfully logged in!',
                confirmButtonText: 'Continue'
            }).then(() => {
                showDashboard();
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

// Handle user registration
async function handleRegister(e) {
    e.preventDefault();
    
    const ethereumAddress = document.getElementById('registerEthereum').value;
    const username = document.getElementById('registerUsername').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const fullName = document.getElementById('registerFullName').value;
    const phone = document.getElementById('registerPhone').value;
    
    try {
        const response = await fetch('backend/api/auth.php/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                ethereum_address: ethereumAddress,
                username,
                email,
                password,
                full_name: fullName,
                phone
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Save token to localStorage
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            
            // Show success message
            Swal.fire({
                icon: 'success',
                title: 'Registration Successful',
                text: 'Your account has been created successfully!',
                confirmButtonText: 'Continue'
            }).then(() => {
                showDashboard();
            });
        } else {
            Swal.fire({
                icon: 'error',
                title: 'Registration Failed',
                text: data.message || 'Registration failed. Please try again.',
                confirmButtonText: 'OK'
            });
        }
    } catch (error) {
        console.error('Registration error:', error);
        Swal.fire({
            icon: 'error',
            title: 'Registration Error',
            text: 'An error occurred during registration. Please try again.',
            confirmButtonText: 'OK'
        });
    }
}

// Handle investment submission
async function handleInvestment(e) {
    e.preventDefault();
    
    if (!web3) {
        Swal.fire({
            icon: 'error',
            title: 'Wallet Not Connected',
            text: 'Please connect your Metamask wallet first.',
            confirmButtonText: 'OK'
        });
        return;
    }
    
    const amount = document.getElementById('investmentAmount').value;
    
    if (!amount || amount <= 0) {
        Swal.fire({
            icon: 'error',
            title: 'Invalid Amount',
            text: 'Please enter a valid investment amount.',
            confirmButtonText: 'OK'
        });
        return;
    }
    
    try {
        // Show confirmation dialog
        const result = await Swal.fire({
            title: 'Confirm Investment',
            text: `Are you sure you want to invest ${amount} ETH?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, Invest',
            cancelButtonText: 'Cancel'
        });
        
        if (!result.isConfirmed) return;
        
        // Send investment to smart contract
        const accounts = await web3.eth.getAccounts();
        const investor = accounts[0];
        
        // Create investment record in database
        const response = await fetch('backend/api/investments.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                user_id: currentUser.id,
                amount: amount
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            Swal.fire({
                icon: 'success',
                title: 'Investment Submitted',
                text: 'Your investment has been submitted successfully!',
                confirmButtonText: 'OK'
            }).then(() => {
                document.getElementById('investmentModal').style.display = 'none';
                loadInvestments();
            });
        } else {
            throw new Error(data.message || 'Failed to create investment record');
        }
    } catch (error) {
        console.error('Investment error:', error);
        Swal.fire({
            icon: 'error',
            title: 'Investment Failed',
            text: error.message || 'An error occurred during investment. Please try again.',
            confirmButtonText: 'OK'
        });
    }
}

// Handle user logout
function handleLogout() {
    Swal.fire({
        title: 'Confirm Logout',
        text: 'Are you sure you want to logout?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, Logout',
        cancelButtonText: 'Cancel'
    }).then((result) => {
        if (result.isConfirmed) {
            // Clear user data
            localStorage.removeItem('token');
            currentUser = null;
            web3 = null;
            
            // Update UI
            showHomepage();
            
            Swal.fire({
                icon: 'success',
                title: 'Logged Out',
                text: 'You have been successfully logged out.',
                confirmButtonText: 'OK'
            });
        }
    });
}

// Show dashboard
function showDashboard() {
    document.getElementById('homepage').style.display = 'none';
    document.getElementById('dashboard').style.display = 'block';
    
    // Load user data
    loadUserData();
    loadInvestments();
    loadInvestmentStats();
}

// Show homepage
function showHomepage() {
    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('homepage').style.display = 'block';
}

// Load user data
function loadUserData() {
    if (currentUser) {
        document.getElementById('userWelcome').textContent = `Welcome, ${currentUser.username}!`;
        document.getElementById('userEmail').textContent = currentUser.email;
        document.getElementById('userAddress').textContent = currentUser.ethereum_address;
    }
}

// Load investments
async function loadInvestments() {
    try {
        const response = await fetch(`backend/api/investments.php?user_id=${currentUser.id}`);
        const investments = await response.json();
        
        const investmentsContainer = document.getElementById('investmentsList');
        investmentsContainer.innerHTML = '';
        
        if (investments.length === 0) {
            investmentsContainer.innerHTML = '<p>No investments found.</p>';
            return;
        }
        
        investments.forEach(investment => {
            const investmentElement = document.createElement('div');
            investmentElement.className = 'card';
            investmentElement.innerHTML = `
                <div class="card-header">
                    <h3>Investment #${investment.id}</h3>
                </div>
                <div class="card-body">
                    <p><strong>Amount:</strong> ${investment.amount} ETH</p>
                    <p><strong>Status:</strong> <span class="status-${investment.status}">${investment.status}</span></p>
                    <p><strong>Date:</strong> ${new Date(investment.investment_date).toLocaleDateString()}</p>
                    <p><strong>Expected Return:</strong> ${investment.expected_return} ETH</p>
                </div>
            `;
            investmentsContainer.appendChild(investmentElement);
        });
    } catch (error) {
        console.error('Error loading investments:', error);
    }
}

// Load investment stats
async function loadInvestmentStats() {
    try {
        const response = await fetch(`backend/api/investments.php?user_id=${currentUser.id}`);
        const investments = await response.json();
        
        const totalInvested = investments.reduce((sum, inv) => sum + parseFloat(inv.amount), 0);
        const totalExpected = investments.reduce((sum, inv) => sum + parseFloat(inv.expected_return), 0);
        const activeInvestments = investments.filter(inv => inv.status !== 'completed').length;
        
        document.getElementById('totalInvested').textContent = totalInvested.toFixed(4);
        document.getElementById('totalExpected').textContent = totalExpected.toFixed(4);
        document.getElementById('activeInvestments').textContent = activeInvestments;
    } catch (error) {
        console.error('Error loading investment stats:', error);
    }
}

// Open investment modal
function openInvestmentModal() {
    document.getElementById('investmentModal').style.display = 'flex';
}

// Format ETH amount
function formatEthAmount(amount) {
    return parseFloat(amount).toFixed(4) + ' ETH';
}