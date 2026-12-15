/**
 * Verified Live Stellar Testnet Proof Preset (Public Keys, Balance IDs & Tx Hashes ONLY — Zero Secrets).
 * Auto-updated by `tests/verify_all.mjs --live`.
 */
export const LIVE_PROOF_PRESET = {
  "network": "testnet",
  "generatedAt": "2026-12-15T02:56:08.888Z",
  "accounts": {
    "clientAgentPublicKey": "GBNXAPCXTMIEJP65HS5RUE4L47H3DJLT7XBNSMVBPYF2E7TOKBK22KIW",
    "workerAgentPublicKey": "GDPTQNRH5PYQWFV4C5S2JLT2ECYLPYRQ3TFO4UU5TVVWHACYZXOB472F",
    "arbiterAgentPublicKey": "GD2J3CHKRSPAWISJ655NNJEVRVMGXKL7U5F5QX3NH27E3PRGLRNURADX"
  },
  "happyPath": {
    "clientPublicKey": "GBNXAPCXTMIEJP65HS5RUE4L47H3DJLT7XBNSMVBPYF2E7TOKBK22KIW",
    "workerPublicKey": "GDPTQNRH5PYQWFV4C5S2JLT2ECYLPYRQ3TFO4UU5TVVWHACYZXOB472F",
    "amountXlm": "25.0000000",
    "claimableBalanceId": "00000000b783da16d353efed3efa6413bfbb3b04a8824037a0bd37ccb83b7cb3635d17c2",
    "taskHashSha256": "5b16fcc27f8c8194af003cfcdb40133e2f4ae0ce53ccdcafb8286379e7cc7532",
    "createTxHash": "1648c9c913d24d122496dc08a20d2c302374208f69cdcf5d747e17b5043e57f9",
    "createLedger": 6255932,
    "createStellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/1648c9c913d24d122496dc08a20d2c302374208f69cdcf5d747e17b5043e57f9",
    "deliverableSha256": "0f341d196524f1afe8a01eb96f894a530b5150d564a4681fb19c2b342f9388f7",
    "canonicalDeliverable": "{\"completedBy\":\"SecAudit-Worker-v2\",\"criticalFindings\":0,\"highFindings\":0,\"packagesAudited\":42,\"recommendation\":\"Enforce lockfile SHA-256 pinning and Layer-1 2-of-2 multi-sig thresholds for treasury agents.\",\"status\":\"PASS_WITH_RECOMMENDATIONS\",\"taskId\":\"orbit-full-orbit-2026-audit-01\"}",
    "receiptDataKey": "orbit_rcpt_7cb3635d17c2",
    "claimTxHash": "31a4ce2d03820184dc086e9938f0962329bc348de97d2b9cee247230fc11dd8d",
    "claimLedger": 6255933,
    "claimStellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/31a4ce2d03820184dc086e9938f0962329bc348de97d2b9cee247230fc11dd8d",
    "x402AttestationSha256": "ab7d955123b7059210eb079e5c3eebd78c6b5ccc88640468a0c919a466071dea"
  },
  "milestonePath": {
    "totalAmountXlm": "25.0000000",
    "createTxHash": "58ff4f851b7e9a22c80824e7792bd932f9218caebb897b2f0401c7b2d32bc6dd",
    "createLedger": 6255934,
    "createStellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/58ff4f851b7e9a22c80824e7792bd932f9218caebb897b2f0401c7b2d32bc6dd",
    "tranches": [
      {
        "label": "M1: Static AST & Dependency Audit",
        "amountXlm": "10.0000000",
        "claimableBalanceId": "0000000006e7f9bdc239fcf87c8214b45d1491d045a5d1d474335791e59fd6a2b0dc34bd",
        "claimTxHash": "fe0b2adeebe1e70ede4823448ebaf19d00ca27826722942be2080f277cb489da",
        "claimLedger": 6255935,
        "receiptDataKey": "orbit_rcpt_d6a2b0dc34bd",
        "deliverableSha256": "e1d99579fda348b70a15a60b6692d59f86e7657e7dc1d7b9cfb7083c4e0d58fd",
        "claimStellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/fe0b2adeebe1e70ede4823448ebaf19d00ca27826722942be2080f277cb489da"
      },
      {
        "label": "M2: Patch & Final Verification",
        "amountXlm": "15.0000000",
        "claimableBalanceId": "000000005924439eb9e365483a691027f6104c5881c9c605398659faf01cad4ce7048e21",
        "claimTxHash": "4923452dd815e1b76f36c106a52fd8b2d1f306ee85d717a6edb254616353fca5",
        "claimLedger": 6255936,
        "receiptDataKey": "orbit_rcpt_ad4ce7048e21",
        "deliverableSha256": "a7c5f5db73418c68888fed30a40cd263e8238e69a483f254063268afa71dbee1",
        "claimStellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/4923452dd815e1b76f36c106a52fd8b2d1f306ee85d717a6edb254616353fca5"
      }
    ]
  },
  "arbitrationPath": {
    "amountXlm": "12.0000000",
    "claimableBalanceId": "00000000033d9cdd82f99164d0e58aeed76e45f2283d983e7bd1caac954bc64dc045bae7",
    "arbiterPublicKey": "GD2J3CHKRSPAWISJ655NNJEVRVMGXKL7U5F5QX3NH27E3PRGLRNURADX",
    "createTxHash": "0aebc7e6a4a3d7699ca83bf11a477e07fd2170069b41fadbfdcd47fada4d6bfb",
    "createLedger": 6255937,
    "createStellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/0aebc7e6a4a3d7699ca83bf11a477e07fd2170069b41fadbfdcd47fada4d6bfb",
    "arbitrationTxHash": "00f1a47d8da77339bc8116b60121f8857814d13e176bcca8ec873abe2648fe00",
    "arbitrationLedger": 6255938,
    "arbitrationStellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/00f1a47d8da77339bc8116b60121f8857814d13e176bcca8ec873abe2648fe00",
    "ruling": "SPLIT_40_WORKER_60_CLIENT",
    "workerPayoutXlm": "4.8000000",
    "clientRefundXlm": "7.2000000",
    "verdictDataKey": "orbit_arb_c64dc045bae7",
    "verdictSha256": "fa6d1fc97c35719ce4f24bc36df08248681975c476f96215bf67288ec06004fe"
  },
  "expiryRefundPath": {
    "amountXlm": "10.0000000",
    "claimableBalanceId": "000000009da368ebfed0a7e265323efd2049df370561c101ec2d6e04f006e1bec1ba7dca",
    "createTxHash": "7925de62355d9d1f737b91ccdbc7d0310a80594b4134f6c849260971eddcc123",
    "createLedger": 6255939,
    "createStellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/7925de62355d9d1f737b91ccdbc7d0310a80594b4134f6c849260971eddcc123",
    "reclaimTxHash": "dabd85cfa6263e630d610943603f41fdb043078cc6741987443745e3898ff9b3",
    "reclaimLedger": 6255942,
    "reclaimStellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/dabd85cfa6263e630d610943603f41fdb043078cc6741987443745e3898ff9b3"
  },
  "multisigGovernancePath": {
    "accountPublicKey": "GBNXAPCXTMIEJP65HS5RUE4L47H3DJLT7XBNSMVBPYF2E7TOKBK22KIW",
    "txHash": "78c02dcf478d2a17fca6f11ac6c0512f3c9a00fd070ea61e8ea05c1e6d4e8b65",
    "ledger": 6255943,
    "stellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/78c02dcf478d2a17fca6f11ac6c0512f3c9a00fd070ea61e8ea05c1e6d4e8b65"
  }
};
