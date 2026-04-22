# Frontend Workspace

This workspace contains the Next.js application for EduVerifyChain.

## Responsibilities

- Dashboard UI
- API routes
- Convex integration
- MetaMask authentication
- Certificate workflow management
- Verification against database and blockchain
- PDF export
- Email notifications

## Environment

Copy:

```bash
copy .env.example .env.local
```

Update the values in `frontend/.env.local` before running the app.

Required at minimum:

- `NEXT_PUBLIC_CONVEX_URL`
- `SESSION_SECRET`
- `EDUVERIFY_ADMIN_WALLETS`
- `EDUVERIFY_ISSUER_WALLETS`
- `EDUVERIFY_VERIFIER_WALLETS`
- `EDUVERIFY_RPC_URL`
- `EDUVERIFY_CONTRACT_ADDRESS`

## Development

```bash
npm install
npm run convex:dev
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Quality Checks

```bash
npm run convex:codegen
npm run lint
npm run test:coverage
npm run build
```

## Main Files

- [page.tsx](file:///c:/Users/user/Desktop/certificate-dapp/frontend/app/page.tsx)
- [certificate-service.ts](file:///c:/Users/user/Desktop/certificate-dapp/frontend/lib/certificate-service.ts)
- [schema.ts](file:///c:/Users/user/Desktop/certificate-dapp/frontend/convex/schema.ts)
- [certificates.ts](file:///c:/Users/user/Desktop/certificate-dapp/frontend/convex/certificates.ts)

## Full Documentation

See the project root guide:

- [README.md](file:///c:/Users/user/Desktop/certificate-dapp/README.md)
