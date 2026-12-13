/**
 * Verified Live Stellar Testnet Proof Preset (Public Keys, Balance IDs & Tx Hashes ONLY — Zero Secrets).
 * Auto-updated by `tests/verify_all.mjs --live`.
 */
export const LIVE_PROOF_PRESET = {
  "network": "testnet",
  "generatedAt": "2026-12-13T03:49:59.341Z",
  "happyPath": {
    "clientPublicKey": "GBL5UX3V7V5TNZRHOQULGDM6OHFHKHU6ONFOMNXFULKDFOAEIEKB76TU",
    "workerPublicKey": "GCWUFUD25DUJ7KYJHJWKRSPUMVLO3B7KC7ZSFHG7VVPDFSF5RORVHHH7",
    "amountXlm": "25.0000000",
    "claimableBalanceId": "000000007d06b3c37777b7f5afec6888fd6ec31618ce7afead10342fdb1ba166d98e8f61",
    "taskHashSha256": "5b16fcc27f8c8194af003cfcdb40133e2f4ae0ce53ccdcafb8286379e7cc7532",
    "createTxHash": "2ade9b4162f2d3202f4dc6d3777ecdb247e81d00378c383c07deebd32c50836a",
    "createLedger": 6222023,
    "createStellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/2ade9b4162f2d3202f4dc6d3777ecdb247e81d00378c383c07deebd32c50836a",
    "deliverableSha256": "0f341d196524f1afe8a01eb96f894a530b5150d564a4681fb19c2b342f9388f7",
    "canonicalDeliverable": "{\"completedBy\":\"SecAudit-Worker-v2\",\"criticalFindings\":0,\"highFindings\":0,\"packagesAudited\":42,\"recommendation\":\"Enforce lockfile SHA-256 pinning and Layer-1 2-of-2 multi-sig thresholds for treasury agents.\",\"status\":\"PASS_WITH_RECOMMENDATIONS\",\"taskId\":\"orbit-full-orbit-2026-audit-01\"}",
    "receiptDataKey": "orbit_rcpt_a166d98e8f61",
    "claimTxHash": "89ddf609d09e698c77e69b5efb16de538cc9ef62d5fa1e4ad72a789840caf1ef",
    "claimLedger": 6222024,
    "claimStellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/89ddf609d09e698c77e69b5efb16de538cc9ef62d5fa1e4ad72a789840caf1ef"
  },
  "expiryRefundPath": {
    "amountXlm": "10.0000000",
    "claimableBalanceId": "000000002097f4d477662e1ddd909a0503d6706d535bd227e24de0d750aa58a380fcf0fa",
    "createTxHash": "086c61000a7b82223f59f94e487724012a8921eb34281839273de0b0c21d048a",
    "createStellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/086c61000a7b82223f59f94e487724012a8921eb34281839273de0b0c21d048a",
    "reclaimTxHash": "4fc05e5f9b97c94e064379cc278500a22b520bb6c434c81f9aff4d7baffb9e6e",
    "reclaimLedger": 6222028,
    "reclaimStellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/4fc05e5f9b97c94e064379cc278500a22b520bb6c434c81f9aff4d7baffb9e6e"
  },
  "multisigGovernancePath": {
    "accountPublicKey": "GBL5UX3V7V5TNZRHOQULGDM6OHFHKHU6ONFOMNXFULKDFOAEIEKB76TU",
    "txHash": "9b4c983c6cea2177ebace0f908e67960e4f68c8c1d89174609512b45b5aed998",
    "stellarExpertUrl": "https://stellar.expert/explorer/testnet/tx/9b4c983c6cea2177ebace0f908e67960e4f68c8c1d89174609512b45b5aed998"
  }
};
