# 🌍 Decentralized Welfare Distribution System

Welcome to a transparent, blockchain-based solution for automating welfare distributions! This project leverages the Stacks blockchain and Clarity smart contracts to ensure fair, efficient, and auditable welfare payments based on eligibility criteria.

## ✨ Features
- **🔍 Transparent Eligibility Checks**: Automate verification of beneficiary eligibility using predefined criteria (e.g., income, age, residency).
- **💸 Secure Fund Distribution**: Distribute welfare funds directly to verified beneficiaries via STX or tokenized assets.
- **📜 Immutable Audit Trail**: Record all eligibility checks and payments on the blockchain for transparency.
- **🛡️ Fraud Prevention**: Prevent duplicate claims or unauthorized access through unique identifiers and cryptographic checks.
- **🔄 Flexible Updates**: Allow administrators to update eligibility criteria or funding pools securely.
- **✅ Decentralized Verification**: Enable third-party auditors to verify the integrity Lunaof the distribution process.

## 🛠 How It Works

### For Beneficiaries
1. **Register**: Submit personal details (hashed for privacy) and eligibility data (e.g., income level, age) to the `BeneficiaryRegistry` contract.
2. **Eligibility Check**: The `EligibilityChecker` contract verifies eligibility against predefined criteria.
3. **Claim Funds**: If eligible, call the `DistributionManager` contract to receive welfare funds.
4. **Track Payments**: Use the `PaymentHistory` contract to view past distributions.

### For Administrators
1. **Set Criteria**: Use the `CriteriaManager` contract to define or update eligibility rules (e.g., max income, min age).
2. **Fund Pool**: Deposit funds into the `FundingPool` contract to support distributions.
3. **Monitor**: Audit distributions via the `AuditLog` contract for transparency.

### For Auditors
1. **Verify**: Use the `AuditLog` and `VerificationOracle` contracts to confirm eligibility checks and payments.
2. **Report**: Access immutable records to ensure compliance and fairness.

## 📋 Smart Contracts
The system consists of 8 Clarity smart contracts, each handling a specific function:

1. **BeneficiaryRegistry**: Stores beneficiary details (hashed ID, eligibility data) and prevents duplicates.
2. **EligibilityChecker**: Evaluates beneficiary eligibility based on criteria (e.g., income < 20,000 STX/year).
3. **CriteriaManager**: Allows admins to set and update eligibility rules securely.
4. **FundingPool**: Manages the pool of welfare funds and tracks deposits/withdrawals.
5. **DistributionManager**: Handles automated fund distribution to eligible beneficiaries.
6. **PaymentHistory**: Records all payments for transparency and auditing.
7. **AuditLog**: Logs all actions (registrations, checks, payments) for immutable record-keeping.
8. **VerificationOracle**: Provides external data (e.g., income verification) and allows auditors to validate processes.

## 🚀 Getting Started

### Prerequisites
- Stacks blockchain node
- Clarity development environment (e.g., Clarinet)
- STX tokens for testing (use testnet)

### Installation
1. Clone this repository:
   ```bash
   git clone https://github.com/your-repo/welfare-distribution.git
   ```
2. Navigate to the project directory:
   ```bash
   cd welfare-distribution
   ```
3. Install dependencies and deploy contracts using Clarinet:
   ```bash
   clarinet deploy
   ```

### Usage
1. **Register a Beneficiary**:
   - Call `BeneficiaryRegistry::register-beneficiary` with hashed ID and eligibility data (e.g., `(register-beneficiary "hash123" { income: 15000, age: 25 })`).
2. **Check Eligibility**:
   - Use `EligibilityChecker::check-eligibility` to verify against criteria.
3. **Distribute Funds**:
   - Call `DistributionManager::distribute-funds` to send STX to eligible beneficiaries.
4. **Audit**:
   - Query `AuditLog::get-action-log` to review all transactions.

## 🛠 Smart Contract Details

### 1. BeneficiaryRegistry
- **Purpose**: Stores beneficiary data and ensures unique registrations.
- **Functions**:
  - `register-beneficiary (id: string, data: { income: uint, age: uint, residency: bool })`: Registers a new beneficiary.
  - `get-beneficiary-details (id: string)`: Retrieves beneficiary data.
  - **Private**: Checks for duplicate IDs.

### 2. EligibilityChecker
- **Purpose**: Verifies if a beneficiary meets criteria.
- **Functions**:
  - `check-eligibility (id: string)`: Returns `true` if eligible, `false` otherwise.
  - **Private**: Compares data against `CriteriaManager` rules.

### 3. CriteriaManager
- **Purpose**: Manages eligibility rules (admin-only).
- **Functions**:
  - `set-criteria (rules: { max-income: uint, min-age: uint, residency-required: bool })`: Updates criteria.
  - `get-criteria ()`: Retrieves current rules.
  - **Private**: Restricts access to admin principal.

### 4. FundingPool
- **Purpose**: Holds and manages welfare funds.
- **Functions**:
  - `deposit-funds (amount: uint)`: Adds STX to the pool (admin-only).
  - `get-balance ()`: Returns current pool balance.
  - **Private**: Ensures only `DistributionManager` can withdraw.

### 5. DistributionManager
- **Purpose**: Distributes funds to eligible beneficiaries.
- **Functions**:
  - `distribute-funds (id: string, amount: uint)`: Sends STX to a beneficiary if eligible.
  - **Private**: Calls `EligibilityChecker` and `FundingPool`.

### 6. PaymentHistory
- **Purpose**: Tracks all payments for transparency.
- **Functions**:
  - `record-payment (id: string, amount: uint, timestamp: uint)`: Logs a payment.
  - `get-payment-history (id: string)`: Retrieves payment records.

### 7. AuditLog
- **Purpose**: Records all system actions for auditing.
- **Functions**:
  - `log-action (action: string, details: string)`: Logs an action (e.g., registration, payment).
  - `get-action-log ()`: Retrieves full audit trail.

### 8. VerificationOracle
- **Purpose**: Integrates external data and supports auditing.
- **Functions**:
  - `submit-verification (id: string, data: { income: uint, verified: bool })`: Adds external verification data.
  - `get-verification (id: string)`: Retrieves verification status.

## 🌟 Benefits
- **Transparency**: All actions are logged on the blockchain.
- **Efficiency**: Automated eligibility checks reduce manual overhead.
- **Security**: Cryptographic hashing and smart contracts prevent fraud.
- **Scalability**: Supports millions of beneficiaries with modular contracts.

## 📜 License
MIT License 