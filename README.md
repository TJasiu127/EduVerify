# EduVerifyChain Certificate DApp

EduVerifyChain is a certificate management platform that combines:

- `Next.js` for the UI and backend API routes
- `Convex` for certificate records, workflow history, audit logs, and sequence state
- `Hardhat` and `Solidity` for on-chain certificate validity status
- `MetaMask` for secure wallet-based authentication and transaction signing

## Implemented Scope

The current implementation includes:

- Automatic certificate ID generation in the format `CERT-YYYY-0001`
- Annual sequence reset using a Convex-backed yearly sequence record
- Backend SHA-256 hash generation from:
  `certificate_id | student_name | student_id | course_name | institution_name | issuer_wallet | issue_timestamp`
- Convex schema definitions for:
  - `certificateSequences`
  - `certificateTemplates`
  - `certificates`
  - `certificateStateHistory`
  - `certificateAuditLogs`
- Indexed queries for common lookup fields such as `certificate_id`, `student_id`, `student_wallet`, `issuer_wallet`, `workflow_state`, and `certificate_hash`
- Workflow state machine for `draft`, `pending`, `issued`, `revoked`, and `expired`
- Audit logging and state transition history with actor and timestamps
- Wallet-based session authentication using signed MetaMask messages
- Role-based access control for `student`, `issuer`, `verifier`, and `admin`
- MetaMask-backed issuance, revocation, and expiration anchoring on-chain
- Certificate verification against both Convex and the on-chain registry
- Bulk draft generation
- Template-based previews
- PDF export
- SMTP-backed email notifications on issuance
- Request validation, sanitization, CORS handling, and rate limiting
- Automated test coverage above `80%`

## Repository Layout

- `frontend/`
  Next.js application, API routes, Convex integration, UI, tests
- `hardhat/`
  Solidity contract, deployment scripts, and smart contract tests

## Architecture

### Backend

The backend lives inside the Next.js app under `frontend/app/api`.

Core modules:

- `frontend/convex/schema.ts`
  Convex schema for certificates, templates, histories, audits, and sequences
- `frontend/convex/certificates.ts`
  Convex queries and mutations for drafts, lifecycle transitions, and detail views
- `frontend/lib/certificate-service.ts`
  Core business logic for draft creation, bulk generation, transitions, verification, and PDF export
- `frontend/lib/hash.ts`
  Backend-only SHA-256 certificate hash generation
- `frontend/lib/session.ts`
  Wallet challenge flow and signed cookie session handling
- `frontend/lib/security.ts`
  Sanitization, CORS headers, rate limiting, and HMAC signing helpers
- `frontend/lib/validation.ts`
  Zod schemas for API request validation

### Blockchain

The on-chain registry contract is:

- `hardhat/contracts/EduVerifyChain.sol`

It stores:

- `certificateId`
- `certificateHash`
- `studentWallet`
- `issuerWallet`
- `issuedAt`
- `updatedAt`
- `status`

On-chain statuses:

- `ACTIVE`
- `REVOKED`
- `EXPIRED`

### Frontend

The main dashboard is:

- `frontend/app/page.tsx`

It provides:

- wallet connection
- MetaMask sign-in
- certificate draft creation
- template management
- bulk generation
- admin lifecycle management
- blockchain anchoring
- certificate verification
- PDF export links
- role-aware dashboard behavior

## Local Setup

### 1. Install dependencies

Frontend:

```bash
cd frontend
npm install
```

Hardhat:

```bash
cd hardhat
npm install
```

### 2. Configure environment variables

Copy the example file:

```bash
cd frontend
copy .env.example .env.local
```

Update at minimum:

- `NEXT_PUBLIC_CONVEX_URL`
- `SESSION_SECRET`
- `EDUVERIFY_ADMIN_WALLETS`
- `EDUVERIFY_ISSUER_WALLETS`
- `EDUVERIFY_VERIFIER_WALLETS`
- `EDUVERIFY_RPC_URL`
- `EDUVERIFY_CONTRACT_ADDRESS`

### 3. Start Convex

In the `frontend` workspace:

```bash
cd frontend
npm run convex:dev
```

This creates or connects a Convex dev deployment, pushes the schema in `frontend/convex/schema.ts`, and generates the Convex project files.

### 4. Start the local blockchain

In the `hardhat` workspace:

```bash
npx hardhat node
```

### 5. Deploy the contract

In another terminal:

```bash
cd hardhat
npx hardhat run scripts/deploy.js --network localhost
```

This updates:

- `frontend/app/contract-config.ts`

Then copy the deployed address into:

- `frontend/.env.local`
  Set `EDUVERIFY_CONTRACT_ADDRESS`

### 6. Run the frontend app

```bash
cd frontend
npm run dev
```

Open:

- [http://localhost:3000](http://localhost:3000)

### 7. Configure MetaMask

Add or switch to a local network with:

- RPC URL: `http://127.0.0.1:8545`
- Chain ID: `31337`
- Currency Symbol: `ETH`

Use one of the local Hardhat accounts as an `admin` or `issuer` wallet from `.env.local`.

## API Documentation

Base path:

- `/api`

### Authentication

#### `POST /api/auth/challenge`

Creates a wallet signing challenge.

Request:

```json
{
  "wallet": "0x0000000000000000000000000000000000000001"
}
```

Response:

```json
{
  "wallet": "0x0000000000000000000000000000000000000001",
  "message": "EduVerifyChain authentication\nWallet: 0x...\nNonce: ...\nIssuedAt: ..."
}
```

#### `POST /api/auth/session`

Creates a secure signed session cookie after the wallet signs the challenge.

Request:

```json
{
  "wallet": "0x0000000000000000000000000000000000000001",
  "signature": "0x..."
}
```

#### `GET /api/auth/session`

Returns the current authenticated session.

#### `POST /api/auth/logout`

Clears the current session.

### Templates

#### `GET /api/templates`

Returns all available certificate templates.

#### `POST /api/templates`

Requires `admin` or `issuer`.

Request:

```json
{
  "name": "Distinction Template",
  "description": "Premium design for top graduates",
  "themeColor": "#06b6d4",
  "logoUrl": "",
  "accentLabel": "Authentic Academic Credential",
  "isDefault": false
}
```

### Certificates

#### `GET /api/certificates`

Optional query params:

- `query`
- `workflowState`

Returns:

- certificate list
- dashboard summary

#### `POST /api/certificates`

Creates a certificate draft and assigns a unique server-generated ID.

Request:

```json
{
  "studentName": "Alice Tan",
  "studentId": "STU-1001",
  "studentEmail": "alice@example.edu",
  "studentWallet": "0x0000000000000000000000000000000000000001",
  "courseName": "Computer Science",
  "institutionName": "EduVerify University",
  "templateId": "template-default",
  "expirationTimestamp": "2027-12-31T00:00:00.000Z",
  "metadata": {
    "honours": true
  }
}
```

#### `POST /api/certificates/bulk`

Creates multiple drafts in a single backend operation.

Request:

```json
{
  "certificates": [
    {
      "studentName": "Alice Tan",
      "studentId": "STU-1001",
      "studentEmail": "alice@example.edu",
      "studentWallet": "0x0000000000000000000000000000000000000001",
      "courseName": "Computer Science",
      "institutionName": "EduVerify University",
      "templateId": "template-default"
    }
  ]
}
```

#### `GET /api/certificates/[certificateId]`

Returns:

- certificate record
- workflow history
- audit logs

#### `PATCH /api/certificates/[certificateId]`

Transitions the certificate state or updates blockchain anchoring status.

Request:

```json
{
  "targetState": "issued",
  "issuerWallet": "0x0000000000000000000000000000000000000001",
  "blockchainTxHash": "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
}
```

Valid states:

- `draft`
- `pending`
- `issued`
- `revoked`
- `expired`

#### `POST /api/certificates/[certificateId]/verify`

Checks:

- stored Convex hash
- on-chain hash
- on-chain status
- workflow status

Request:

```json
{
  "certificateHash": "f376c311a23539f953d6dde03bada4be4818b4a3897bb1d6de1fb8add631ac96"
}
```

#### `GET /api/certificates/[certificateId]?format=pdf`

Downloads a generated PDF certificate.

## Workflow Rules

Allowed transitions:

- `draft -> pending`
- `draft -> issued`
- `draft -> expired`
- `pending -> issued`
- `pending -> revoked`
- `pending -> expired`
- `issued -> revoked`
- `issued -> expired`

Each transition is written to `certificateStateHistory`.

Every operation also writes to `certificateAuditLogs`.

## Certificate ID Generation

Certificate IDs are generated inside a Convex mutation using the `certificateSequences` table.

Flow:

1. Determine the current UTC year.
2. Insert or update that year’s sequence row.
3. Atomically increment the sequence document.
4. Format as `CERT-YYYY-0001`.

This prevents duplicate IDs and handles concurrent requests safely inside Convex mutations.

## Certificate Hash Generation

Hashes are generated only in the backend during issuance.

Hash input order:

1. `certificate_id`
2. `student_name`
3. `student_id`
4. `course_name`
5. `institution_name`
6. `issuer_wallet`
7. `issue_timestamp`

Implementation:

- SHA-256 hex digest
- stored in Convex
- later verified against the on-chain record

## User Guides

### Students

- Sign in with MetaMask if you want to access your dashboard context
- Search for your certificate in the dashboard
- Review the certificate state and blockchain status
- Download the PDF export when available

### Issuers

- Sign in with a wallet listed in `EDUVERIFY_ISSUER_WALLETS`
- Create certificate drafts
- Submit drafts to `pending`
- Issue certificates and anchor them on-chain through MetaMask
- Revoke or expire certificates when authorized
- Manage templates and bulk creation

### Verifiers

- Use the verification workspace
- Submit the certificate ID and SHA-256 hash
- Confirm that:
  - Convex hash matches
  - blockchain hash matches
  - on-chain status is `ACTIVE`
  - workflow state is `issued`

### Admins

- Use a wallet in `EDUVERIFY_ADMIN_WALLETS`
- Manage the full certificate lifecycle
- Create templates
- Oversee all certificates
- Review audit trails and state history

## Security Notes

Implemented protections include:

- Convex server-side mutations and schema validation
- server-side input validation with `zod`
- sanitization with `sanitize-html`
- environment-based secret configuration
- signed HTTP-only session cookies
- CORS headers for allowed origin handling
- in-memory rate limiting for API requests

## Testing

Frontend:

```bash
cd frontend
npm run lint
npm run test:coverage
npm run build
```

Hardhat:

```bash
cd hardhat
npx hardhat test
```

Validated results during implementation:

- frontend lint passes
- frontend build passes
- frontend test coverage passes with `100%` for the covered backend utility modules
- Hardhat tests pass

## Deployment Notes

### Frontend / Backend

Deploy the Next.js app anywhere that supports Node.js and environment variables.

Required production dependencies:

- Convex deployment URL
- RPC endpoint for the target chain
- deployed `EduVerifyChain` contract
- SMTP provider if email notifications are required

### Smart Contract

For production deployment:

1. Set the target network in `hardhat/hardhat.config.ts`
2. Deploy `EduVerifyChain.sol`
3. Update:
   - `frontend/app/contract-config.ts`
   - `frontend/.env.local` or production env vars
4. Add issuer/admin wallets to the environment configuration

## Key Files

- [page.tsx](file:///c:/Users/user/Desktop/certificate-dapp/frontend/app/page.tsx)
- [certificate-service.ts](file:///c:/Users/user/Desktop/certificate-dapp/frontend/lib/certificate-service.ts)
- [schema.ts](file:///c:/Users/user/Desktop/certificate-dapp/frontend/convex/schema.ts)
- [certificates.ts](file:///c:/Users/user/Desktop/certificate-dapp/frontend/convex/certificates.ts)
- [hash.ts](file:///c:/Users/user/Desktop/certificate-dapp/frontend/lib/hash.ts)
- [session.ts](file:///c:/Users/user/Desktop/certificate-dapp/frontend/lib/session.ts)
- [validation.ts](file:///c:/Users/user/Desktop/certificate-dapp/frontend/lib/validation.ts)
- [EduVerifyChain.sol](file:///c:/Users/user/Desktop/certificate-dapp/hardhat/contracts/EduVerifyChain.sol)
- [EduVerifyChain.js](file:///c:/Users/user/Desktop/certificate-dapp/hardhat/test/EduVerifyChain.js)
