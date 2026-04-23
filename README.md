# EduVerifyChain Certificate DApp

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Solidity](https://img.shields.io/badge/Solidity-^0.8.20-blue)](https://soliditylang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-Latest-black)](https://nextjs.org/)
[![Convex](https://img.shields.io/badge/Convex-Backend-blue)](https://www.convex.dev/)

A decentralized certificate management platform combining **off-chain data integrity** with **on-chain verification**, enabling secure, verifiable academic credentials.

## 🎯 Overview

EduVerifyChain provides a complete certificate lifecycle management system:

- **Frontend**: Next.js UI with MetaMask wallet integration
- **Backend**: Convex for certificate records, audit logs, and workflow history
- **Blockchain**: Solidity smart contract for on-chain certificate anchoring
- **Authentication**: Wallet-based session management via MetaMask

## ✨ Features

- ✅ Automatic certificate ID generation (`CERT-YYYY-0001` format with annual reset)
- ✅ Backend SHA-256 hash generation and verification
- ✅ Role-based access control (student, issuer, verifier, admin)
- ✅ Workflow state machine (draft → pending → issued → revoked/expired)
- ✅ Audit logging and state transition history
- ✅ Template-based certificate generation
- ✅ Bulk certificate creation
- ✅ PDF export functionality
- ✅ Email notifications (SMTP)
- ✅ Request validation, sanitization, and rate limiting
- ✅ 80%+ test coverage

## 📋 Implemented Scope

### Data & Storage
- Convex schema definitions for certificates, templates, sequences, history, and audit logs
- Indexed queries for common lookups (certificate ID, student ID, wallet, state)
- Annual sequence reset mechanism

### Blockchain Integration
- MetaMask-backed issuance, revocation, and expiration
- SHA-256 hash anchoring on-chain
- Certificate verification against both Convex and smart contract
- On-chain statuses: `ACTIVE`, `REVOKED`, `EXPIRED`

### API & Backend
- Wallet-based session authentication with signed messages
- Request validation and sanitization
- CORS handling and rate limiting
- Comprehensive API endpoints for templates, certificates, and verification

### Frontend
- Wallet connection and MetaMask sign-in
- Role-aware dashboards
- Certificate draft management
- Blockchain verification interface
- PDF export links

---

## 📁 Repository Structure

```
certificate-dapp/
├── frontend/                 # Next.js app, API routes, UI, tests
│   ├── app/
│   │   ├── api/             # API route handlers
│   │   └── page.tsx         # Main dashboard
│   ├── convex/
│   │   ├── schema.ts        # Database schema
│   │   └── certificates.ts  # Queries & mutations
│   ├── lib/
│   │   ├── certificate-service.ts
│   │   ├── hash.ts
│   │   ├── session.ts
│   │   ├── security.ts
│   │   └── validation.ts
│   └── [config & tests]
└── hardhat/                 # Solidity contract & tests
    ├── contracts/
    │   └── EduVerifyChain.sol
    ├── scripts/
    │   └── deploy.js
    └── test/
        └── EduVerifyChain.js
```

---

## 🏗️ Architecture

### Backend Stack
- **Framework**: Next.js with API routes
- **Database**: Convex (serverless backend)
- **Validation**: Zod schemas
- **Security**: Sanitization, HMAC signing, signed cookies

**Core Modules:**

| Module | Purpose |
|--------|---------|
| `convex/schema.ts` | Certificate data models and indexes |
| `convex/certificates.ts` | Queries & mutations for lifecycle |
| `lib/certificate-service.ts` | Business logic (drafts, transitions, exports) |
| `lib/hash.ts` | SHA-256 certificate hash generation |
| `lib/session.ts` | Wallet challenge flow & session management |
| `lib/security.ts` | Sanitization, CORS, rate limiting |
| `lib/validation.ts` | Zod request schemas |

### Blockchain
- **Contract**: `hardhat/contracts/EduVerifyChain.sol`
- **Network**: Configurable (localhost, testnet, mainnet)
- **Storage**: Certificate metadata + hash + status

### Frontend
- **Dashboard**: `frontend/app/page.tsx`
- **Features**: Wallet connection, draft creation, verification, PDF export

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MetaMask browser extension
- Git

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/YOUR_USERNAME/certificate-dapp.git
cd certificate-dapp

# Frontend
cd frontend 
npm install 

# Hardhat
cd hardhat
npm install 

### 2. Environment Setup

```bash
cd frontend
cp .env.example .env.local
```

**Required variables:**

```env
# Convex
NEXT_PUBLIC_CONVEX_URL=your_convex_deployment_url

# Authentication
SESSION_SECRET=your_random_secret_key

# Wallet Configuration
EDUVERIFY_ADMIN_WALLETS=0x...
EDUVERIFY_ISSUER_WALLETS=0x...
EDUVERIFY_VERIFIER_WALLETS=0x...

# Blockchain
EDUVERIFY_RPC_URL=http://127.0.0.1:8545
EDUVERIFY_CONTRACT_ADDRESS=0x...
```

### 3. Start Convex

```bash
cd frontend
npm run convex:dev
```

### 4. Start Local Blockchain

```bash
cd hardhat
npx hardhat node
```

### 5. Deploy Smart Contract

```bash
# In another terminal
cd hardhat
npx hardhat run scripts/deploy.js --network localhost
```

Update `frontend/.env.local` with the deployed contract address.

### 6. Run Frontend

```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 7. Configure MetaMask

Add a custom network:
- **RPC URL**: `http://127.0.0.1:8545`
- **Chain ID**: `31337`
- **Currency**: `ETH`

Use a Hardhat account from the console output as an admin/issuer wallet.

---

## 📡 API Documentation

**Base Path**: `/api`

### Authentication

#### `POST /api/auth/challenge`
Create a wallet signing challenge.

**Request:**
```json
{
  "wallet": "0x0000000000000000000000000000000000000001"
}
```

**Response:**
```json
{
  "wallet": "0x0000000000000000000000000000000000000001",
  "message": "EduVerifyChain authentication\nWallet: 0x...\nNonce: ...\nIssuedAt: ..."
}
```

#### `POST /api/auth/session`
Create a secure session cookie after wallet signature verification.

**Request:**
```json
{
  "wallet": "0x0000000000000000000000000000000000000001",
  "signature": "0x..."
}
```

#### `GET /api/auth/session`
Retrieve current authenticated session.

#### `POST /api/auth/logout`
Clear the current session.

---

### Templates

#### `GET /api/templates`
List all available certificate templates.

#### `POST /api/templates`
Create a new template (requires `admin` or `issuer`).

**Request:**
```json
{
  "name": "Distinction Certificate",
  "description": "For top-tier graduates",
  "themeColor": "#06b6d4",
  "logoUrl": "",
  "accentLabel": "Authentic Academic Credential",
  "isDefault": false
}
```

---

### Certificates

#### `GET /api/certificates`
List certificates with optional filtering.

**Query Parameters:**
- `query` - Search by name or ID
- `workflowState` - Filter by state (draft, pending, issued, etc.)

#### `POST /api/certificates`
Create a certificate draft.

**Request:**
```json
{
  "studentName": "Alice Tan",
  "studentId": "STU-1001",
  "studentEmail": "alice@example.edu",
  "studentWallet": "0x...",
  "courseName": "Computer Science",
  "institutionName": "EduVerify University",
  "templateId": "template-default",
  "expirationTimestamp": "2027-12-31T00:00:00.000Z",
  "metadata": { "honours": true }
}
```

#### `POST /api/certificates/bulk`
Create multiple certificate drafts.

**Request:**
```json
{
  "certificates": [
    {
      "studentName": "Alice Tan",
      "studentId": "STU-1001",
      "studentEmail": "alice@example.edu",
      "studentWallet": "0x...",
      "courseName": "Computer Science",
      "institutionName": "EduVerify University",
      "templateId": "template-default"
    }
  ]
}
```

#### `GET /api/certificates/[certificateId]`
Retrieve certificate details, history, and audit logs.

#### `PATCH /api/certificates/[certificateId]`
Transition certificate state.

**Request:**
```json
{
  "targetState": "issued",
  "issuerWallet": "0x...",
  "blockchainTxHash": "0x..."
}
```

**Valid States:**
- `draft` → `pending`, `issued`, `expired`
- `pending` → `issued`, `revoked`, `expired`
- `issued` → `revoked`, `expired`

#### `POST /api/certificates/[certificateId]/verify`
Verify certificate integrity.

**Request:**
```json
{
  "certificateHash": "f376c311a23539f953d6dde03bada4be4818b4a3897bb1d6de1fb8add631ac96"
}
```

**Response:**
```json
{
  "valid": true,
  "convexHash": "f376c311...",
  "blockchainHash": "f376c311...",
  "blockchainStatus": "ACTIVE",
  "workflowState": "issued"
}
```

#### `GET /api/certificates/[certificateId]?format=pdf`
Download PDF certificate.

---

## 🔄 Workflow State Machine

```
draft ──────┬──────┬──────┐
            │      │      │
         pending issued expired
            │      │
         ┌──┘      │
         │         │
      issued ──────┼──────┐
                   │      │
                revoked expired
```

**Allowed Transitions:**
- `draft` → `pending`, `issued`, `expired`
- `pending` → `issued`, `revoked`, `expired`
- `issued` → `revoked`, `expired`

All transitions are logged in `certificateStateHistory` and `certificateAuditLogs`.

---

## 🔐 Security Features

- ✅ Server-side Convex mutations with schema validation
- ✅ Input validation with Zod
- ✅ HTML sanitization
- ✅ Environment-based secrets management
- ✅ Signed HTTP-only session cookies
- ✅ CORS headers for origin control
- ✅ In-memory rate limiting
- ✅ Wallet signature verification

---

## 👥 User Guides

### 🎓 Students
1. Sign in with MetaMask
2. Search for your certificate
3. View blockchain verification status
4. Download PDF export

### 📝 Issuers
1. Sign in with issuer wallet
2. Create certificate drafts
3. Submit to pending state
4. Issue and anchor on-chain via MetaMask
5. Manage templates and bulk creation
6. Revoke or expire certificates as needed

### ✅ Verifiers
1. Enter certificate ID and SHA-256 hash
2. Verify integrity (Convex + blockchain)
3. Confirm status is `ACTIVE`
4. Confirm workflow state is `issued`

### ⚙️ Admins
1. Full lifecycle management
2. Template creation and oversight
3. Audit trail review
4. Issuer and wallet management

---

## 🧪 Testing

### Frontend
```bash
cd frontend
npm run lint          # ESLint
npm run test:coverage # Jest with coverage report
npm run build         # Next.js build
```

### Blockchain
```bash
cd hardhat
npx hardhat test      # Run Solidity tests
npx hardhat coverage  # Coverage report
```

**Current Coverage:**
- Frontend: 100% for utility modules
- Hardhat: Full test suite passing

---

## 📦 Deployment

### Frontend/Backend (Next.js)

Deploy to Vercel, AWS, or any Node.js-compatible platform:

```bash
npm run build
npm start
```

**Required Environment Variables:**
- Convex deployment URL
- RPC endpoint (Ethereum, Polygon, etc.)
- Deployed `EduVerifyChain` contract address
- SMTP credentials (if email enabled)

### Smart Contract

1. Update `hardhat/hardhat.config.ts` with target network
2. Deploy:
   ```bash
   npx hardhat run scripts/deploy.js --network mainnet
   ```
3. Update `frontend/.env.local` with deployed address
4. Add issuer/admin wallets to environment config

---

## 📚 Key Files Reference

| File | Purpose |
|------|---------|
| [frontend/app/page.tsx](frontend/app/page.tsx) | Main dashboard component |
| [frontend/lib/certificate-service.ts](frontend/lib/certificate-service.ts) | Core business logic |
| [frontend/convex/schema.ts](frontend/convex/schema.ts) | Database schema definitions |
| [frontend/convex/certificates.ts](frontend/convex/certificates.ts) | Convex queries & mutations |
| [frontend/lib/hash.ts](frontend/lib/hash.ts) | SHA-256 hash generation |
| [frontend/lib/session.ts](frontend/lib/session.ts) | Wallet session management |
| [hardhat/contracts/EduVerifyChain.sol](hardhat/contracts/EduVerifyChain.sol) | Smart contract |
| [hardhat/test/EduVerifyChain.js](hardhat/test/EduVerifyChain.js) | Contract tests |

---

## 🛠️ Troubleshooting

### MetaMask Connection Issues
- Ensure custom network RPC URL is correct (`http://127.0.0.1:8545`)
- Verify Chain ID is `31337`
- Check that Hardhat node is running

### Contract Deployment Failed
- Confirm Hardhat node is active: `npx hardhat node`
- Check `hardhat.config.ts` network settings
- Verify gas estimation with sufficient funds

### Convex Schema Errors
- Run `npm run convex:dev` to push latest schema
- Check Convex dashboard for validation errors
- Review `convex/schema.ts` for syntax issues

### Rate Limiting Issues
- Check in-memory rate limit configuration
- Clear browser cache or use incognito mode
- Ensure `SESSION_SECRET` is set correctly

---

## 📄 License

MIT License — see [LICENSE](LICENSE) file for details.

---

## 🤝 Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📞 Support

For issues, questions, or feedback:
- Open a GitHub Issue
- Review existing documentation
- Check the [Convex Docs](https://docs.convex.dev/)
- Check the [Hardhat Docs](https://hardhat.org/docs)

---

**Built with ❤️ for secure, verifiable education credentials**
