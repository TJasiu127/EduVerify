import { expect } from "chai";
import hre from "hardhat";

const { ethers, networkHelpers } = await hre.network.connect();
const HASH = "d3f1d6b9bdb3ed865dcf4d2bb4b3d8459eaf0c22d0b8d8db9486ecf5f5d4f210";

describe("EduVerifyChain", function () {
  async function deployFixture() {
    const [owner, issuer, student, other] = await ethers.getSigners();
    const contract = await ethers.deployContract("EduVerifyChain");
    await contract.waitForDeployment();

    return { contract, owner, issuer, student, other };
  }

  async function recordFixture() {
    const fixture = await deployFixture();
    const { contract, owner, student } = fixture;

    await contract.connect(owner).recordCertificate("CERT-2026-0001", HASH, student.address);

    return fixture;
  }

  it("records and retrieves a certificate", async function () {
    const { contract, owner, student } = await networkHelpers.loadFixture(recordFixture);

    const certificate = await contract.getCertificateRecord("CERT-2026-0001");

    expect(certificate[0]).to.equal("CERT-2026-0001");
    expect(certificate[1]).to.equal(HASH);
    expect(certificate[2]).to.equal(student.address);
    expect(certificate[3]).to.equal(owner.address);
    expect(certificate[6]).to.equal("ACTIVE");
    expect(certificate[7]).to.equal(true);
  });

  it("tracks certificate ids", async function () {
    const { contract } = await networkHelpers.loadFixture(recordFixture);

    expect(await contract.getCertificateIds()).to.deep.equal(["CERT-2026-0001"]);
  });

  it("authorizes issuers and blocks unauthorized writes", async function () {
    const { contract, owner, issuer, student, other } = await networkHelpers.loadFixture(deployFixture);

    await expect(contract.connect(other).recordCertificate("CERT-2026-0002", HASH, student.address)).to
      .be.revertedWith("Only issuer allowed");

    await expect(contract.connect(owner).setIssuer(issuer.address, true)).to.emit(contract, "IssuerUpdated");
    await expect(contract.connect(issuer).recordCertificate("CERT-2026-0002", HASH, student.address)).to.emit(
      contract,
      "CertificateRecorded"
    );
  });

  it("rejects invalid certificate input", async function () {
    const { contract, owner } = await networkHelpers.loadFixture(deployFixture);

    await expect(
      contract.connect(owner).recordCertificate("ID", "short", ethers.ZeroAddress)
    ).to.be.revertedWith("Invalid student wallet");
  });

  it("revokes and expires certificates", async function () {
    const { contract, owner } = await networkHelpers.loadFixture(recordFixture);

    await expect(contract.connect(owner).revokeCertificate("CERT-2026-0001")).to.emit(
      contract,
      "CertificateStatusChanged"
    );

    let certificate = await contract.getCertificateRecord("CERT-2026-0001");
    expect(certificate[6]).to.equal("REVOKED");

    await expect(contract.connect(owner).expireCertificate("CERT-2026-0001")).to.emit(
      contract,
      "CertificateStatusChanged"
    );

    certificate = await contract.getCertificateRecord("CERT-2026-0001");
    expect(certificate[6]).to.equal("EXPIRED");
  });

  it("verifies a valid certificate and reports hash mismatches", async function () {
    const { contract } = await networkHelpers.loadFixture(recordFixture);

    const [isValid, message] = await contract.isCertificateValid("CERT-2026-0001", HASH);

    expect(isValid).to.equal(true);
    expect(message).to.equal("ACTIVE");

    const [invalid, invalidMessage] = await contract.isCertificateValid(
      "CERT-2026-0001",
      "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
    );

    expect(invalid).to.equal(false);
    expect(invalidMessage).to.equal("HASH_MISMATCH");
  });
});
