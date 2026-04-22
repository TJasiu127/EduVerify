// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract EduVerifyChain {
    address public owner;

    enum CertificateStatus {
        NONE,
        ACTIVE,
        REVOKED,
        EXPIRED
    }

    struct CertificateRecord {
        string certificateId;
        string certificateHash;
        address studentWallet;
        address issuerWallet;
        uint256 issuedAt;
        uint256 updatedAt;
        CertificateStatus status;
        bool exists;
    }

    mapping(string => CertificateRecord) private certificates;
    mapping(address => bool) public issuers;
    string[] private certificateIds;

    event IssuerUpdated(address indexed issuer, bool allowed);
    event CertificateRecorded(
        string indexed certificateId,
        string certificateHash,
        address indexed studentWallet,
        address indexed issuerWallet,
        uint256 timestamp
    );
    event CertificateStatusChanged(
        string indexed certificateId,
        CertificateStatus status,
        address indexed actor,
        uint256 timestamp
    );
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    constructor() {
        owner = msg.sender;
        issuers[msg.sender] = true;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner allowed");
        _;
    }

    modifier onlyAuthorizedIssuer() {
        require(msg.sender == owner || issuers[msg.sender], "Only issuer allowed");
        _;
    }

    function setIssuer(address issuer, bool allowed) external onlyOwner {
        require(issuer != address(0), "Invalid issuer");
        issuers[issuer] = allowed;
        emit IssuerUpdated(issuer, allowed);
    }

    function recordCertificate(
        string memory certificateId,
        string memory certificateHash,
        address studentWallet
    ) external onlyAuthorizedIssuer {
        require(studentWallet != address(0), "Invalid student wallet");
        _validateText(certificateId, 8, 64, "Invalid certificate ID");
        _validateText(certificateHash, 64, 64, "Invalid certificate hash");

        CertificateRecord storage existing = certificates[certificateId];
        uint256 issuedAt = existing.exists ? existing.issuedAt : block.timestamp;

        if (!existing.exists) {
            certificateIds.push(certificateId);
        }

        certificates[certificateId] = CertificateRecord({
            certificateId: certificateId,
            certificateHash: certificateHash,
            studentWallet: studentWallet,
            issuerWallet: msg.sender,
            issuedAt: issuedAt,
            updatedAt: block.timestamp,
            status: CertificateStatus.ACTIVE,
            exists: true
        });

        emit CertificateRecorded(certificateId, certificateHash, studentWallet, msg.sender, block.timestamp);
        emit CertificateStatusChanged(certificateId, CertificateStatus.ACTIVE, msg.sender, block.timestamp);
    }

    function revokeCertificate(string memory certificateId) external onlyAuthorizedIssuer {
        require(certificates[certificateId].exists, "Certificate not found");
        certificates[certificateId].status = CertificateStatus.REVOKED;
        certificates[certificateId].updatedAt = block.timestamp;

        emit CertificateStatusChanged(certificateId, CertificateStatus.REVOKED, msg.sender, block.timestamp);
    }

    function expireCertificate(string memory certificateId) external onlyAuthorizedIssuer {
        require(certificates[certificateId].exists, "Certificate not found");
        certificates[certificateId].status = CertificateStatus.EXPIRED;
        certificates[certificateId].updatedAt = block.timestamp;

        emit CertificateStatusChanged(certificateId, CertificateStatus.EXPIRED, msg.sender, block.timestamp);
    }

    function getCertificateRecord(
        string memory certificateId
    )
        external
        view
        returns (
            string memory,
            string memory,
            address,
            address,
            uint256,
            uint256,
            string memory,
            bool
        )
    {
        CertificateRecord memory cert = certificates[certificateId];

        return (
            cert.certificateId,
            cert.certificateHash,
            cert.studentWallet,
            cert.issuerWallet,
            cert.issuedAt,
            cert.updatedAt,
            _statusLabel(cert.status),
            cert.exists
        );
    }

    function getCertificateIds() external view returns (string[] memory) {
        return certificateIds;
    }

    function isCertificateValid(
        string memory certificateId,
        string memory certificateHash
    ) external view returns (bool, string memory) {
        CertificateRecord memory cert = certificates[certificateId];
        require(cert.exists, "Certificate not found");

        if (cert.status != CertificateStatus.ACTIVE) {
            return (false, _statusLabel(cert.status));
        }

        if (
            keccak256(bytes(cert.certificateHash)) != keccak256(bytes(certificateHash))
        ) {
            return (false, "HASH_MISMATCH");
        }

        return (true, "ACTIVE");
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Invalid owner");
        address previousOwner = owner;
        owner = newOwner;
        issuers[newOwner] = true;
        emit OwnershipTransferred(previousOwner, newOwner);
    }

    function _statusLabel(CertificateStatus status) internal pure returns (string memory) {
        if (status == CertificateStatus.ACTIVE) {
            return "ACTIVE";
        }
        if (status == CertificateStatus.REVOKED) {
            return "REVOKED";
        }
        if (status == CertificateStatus.EXPIRED) {
            return "EXPIRED";
        }
        return "NONE";
    }

    function _validateText(
        string memory value,
        uint256 minLength,
        uint256 maxLength,
        string memory errorMessage
    ) internal pure {
        uint256 valueLength = bytes(value).length;
        require(valueLength >= minLength && valueLength <= maxLength, errorMessage);
    }
}
