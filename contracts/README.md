# Investment Chain Smart Contracts

This directory contains the Solidity smart contracts for the Investment Chain platform.

## Contracts

### Investment.sol

The main investment contract that handles:

- User investments in ETH
- Interest calculation (5% annually)
- Investment tracking
- Withdrawal functionality
- Admin management
- Security features

## Deployment

### Prerequisites

1. Node.js and npm
2. Truffle Framework
3. Ethereum client (Ganache, geth, etc.)

### Installation

```bash
npm install -g truffle
```

### Compilation

```bash
truffle compile
```

### Migration

```bash
truffle migrate --network development
```

## Testing

```bash
truffle test
```

## Contract Features

1. **Investment Management**
   - Minimum investment: 0.01 ETH
   - Maximum investment: 100 ETH
   - Annual interest rate: 5%
   - Investment duration: 365 days

2. **User Functions**
   - invest(): Make an investment
   - withdraw(): Withdraw investment plus interest after maturity
   - calculateReturn(): Calculate expected return for an investment
   - getInvestmentDetails(): Get details of a specific investment
   - getUserInvestments(): Get all investments for a user

3. **Admin Functions**
   - addAdmin(): Add an admin address
   - removeAdmin(): Remove an admin address
   - setInterestRate(): Update the interest rate
   - setInvestmentDuration(): Update the investment duration
   - setMinimumInvestment(): Update the minimum investment amount
   - setMaximumInvestment(): Update the maximum investment amount
   - getContractBalance(): Get the contract's ETH balance
   - emergencyWithdraw(): Emergency withdrawal for owner

## Security Features

- Only owner can add/remove admins
- Only admins can modify settings
- Users can only access their own investments
- Investments can only be withdrawn after maturity
- Emergency withdrawal function for owner
- Input validation for all parameters