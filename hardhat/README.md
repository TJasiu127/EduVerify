# Hardhat Workspace

This workspace contains the EduVerifyChain smart contract and blockchain tests.

## Contract

Main contract:

- [EduVerifyChain.sol](file:///c:/Users/user/Desktop/certificate-dapp/hardhat/contracts/EduVerifyChain.sol)

It stores on-chain certificate registry data:

- certificate ID
- certificate hash
- student wallet
- issuer wallet
- issued timestamp
- updated timestamp
- validity status

Supported statuses:

- `ACTIVE`
- `REVOKED`
- `EXPIRED`

## Local Development

Install dependencies:

```bash
npm install
```

Start a local blockchain:

```bash
npx hardhat node
```

Deploy the contract:

```bash
npx hardhat run scripts/deploy.js --network localhost
```

The deploy script updates:

- `frontend/app/contract-config.ts`

## Tests

Run the full contract test suite:

```bash
npx hardhat test
```

Main test file:

- [EduVerifyChain.js](file:///c:/Users/user/Desktop/certificate-dapp/hardhat/test/EduVerifyChain.js)

## Production Deployment

To deploy to another network:

1. Configure the network in `hardhat.config.ts`
2. Provide the RPC URL and private key
3. Run the deploy script against that network
4. Update the frontend contract address configuration and environment variables

## Full Documentation

See the root guide:

- [README.md](file:///c:/Users/user/Desktop/certificate-dapp/README.md)
