/**
 * OrbitEscrow — Native Stellar Layer-1 AI Agent Task Escrow & Micro-Settlement Engine
 * Brand: Webin Studio (webinstudio-plugins / support@webinstudio.co.kr)
 *
 * Uses official @stellar/stellar-sdk for Layer-1 XDR, Ed25519 signing, Claimable Balances,
 * Time-Bound Predicates, Memo.hash anchoring, ManageData receipts, and Multi-Sig setOptions,
 * paired with pure Web Fetch + Web Crypto so it runs identically on Cloudflare Workers,
 * Node.js 20+, and CLI without axios/Node-HTTP polyfill issues.
 */

import {
  Account,
  Asset,
  BASE_FEE,
  Claimant,
  Keypair,
  Memo,
  Networks,
  Operation,
  StrKey,
  TransactionBuilder,
} from "@stellar/stellar-sdk";

export const DEFAULT_CONFIG = Object.freeze({
  network: "testnet",
  networkPassphrase: Networks.TESTNET,
  horizonUrl: "https://horizon-testnet.stellar.org",
  friendbotUrl: "https://friendbot.stellar.org",
  explorerBaseUrl: "https://stellar.expert/explorer/testnet",
});

export function resolveConfig(overrides = {}) {
  return {
    network: overrides.network || overrides.STELLAR_NETWORK || DEFAULT_CONFIG.network,
    networkPassphrase:
      overrides.networkPassphrase ||
      (overrides.network === "public" ? Networks.PUBLIC : DEFAULT_CONFIG.networkPassphrase),
    horizonUrl: (overrides.horizonUrl || overrides.STELLAR_HORIZON_URL || DEFAULT_CONFIG.horizonUrl).replace(/\/+$/, ""),
    friendbotUrl: (overrides.friendbotUrl || overrides.STELLAR_FRIENDBOT_URL || DEFAULT_CONFIG.friendbotUrl).replace(/\/+$/, ""),
    explorerBaseUrl: (overrides.explorerBaseUrl || overrides.STELLAR_EXPERT_BASE_URL || DEFAULT_CONFIG.explorerBaseUrl).replace(/\/+$/, ""),
  };
}

export class EscrowError extends Error {
  constructor(message, status = 400, details = null) {
    super(message);
    this.name = "EscrowError";
    this.status = status;
    this.details = details;
  }
}

/* -------------------------------------------------------------------------- */
/* Canonicalization, SHA-256 & Binary Encoding (Web Crypto + Pure TypedArray) */
/* -------------------------------------------------------------------------- */

function sortKeysDeep(value) {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value !== null && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) {
      if (value[key] !== undefined) {
        out[key] = sortKeysDeep(value[key]);
      }
    }
    return out;
  }
  return value;
}

export function canonicalizePayload(input) {
  if (typeof input === "string") {
    return input;
  }
  if (input === null || input === undefined) {
    return "";
  }
  return JSON.stringify(sortKeysDeep(input));
}

export function bytesToHex(bytes) {
  let hex = "";
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

export function hexToBytes(hex) {
  const clean = String(hex || "").trim().toLowerCase();
  if (clean.length % 2 !== 0 || !/^[0-9a-f]+$/.test(clean)) {
    throw new EscrowError("Invalid hexadecimal string", 400);
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function bytesToBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToBytes(b64) {
  const binary = atob(String(b64 || ""));
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function hexToBase64(hex) {
  return bytesToBase64(hexToBytes(hex));
}

export function base64ToHex(b64) {
  return bytesToHex(base64ToBytes(b64));
}

export function base64ToUtf8(b64) {
  try {
    return new TextDecoder("utf-8", { fatal: false }).decode(base64ToBytes(b64));
  } catch {
    return "";
  }
}

export async function sha256Hex(input) {
  const canonical = canonicalizePayload(input);
  const encoded = new TextEncoder().encode(canonical);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return bytesToHex(new Uint8Array(digest));
}

/* -------------------------------------------------------------------------- */
/* Validation Helpers                                                         */
/* -------------------------------------------------------------------------- */

export function assertPublicKey(key, label = "publicKey") {
  const value = String(key || "").trim();
  if (!StrKey.isValidEd25519PublicKey(value)) {
    throw new EscrowError(`Invalid Stellar Ed25519 ${label} (expected G... address)`, 400);
  }
  return value;
}

export function assertSecretKey(key, label = "secretKey") {
  const value = String(key || "").trim();
  if (!StrKey.isValidEd25519SecretSeed(value)) {
    throw new EscrowError(`Invalid Stellar Ed25519 ${label} (expected S... seed)`, 400);
  }
  return value;
}

export function assertBalanceId(balanceId) {
  const value = String(balanceId || "").trim().toLowerCase();
  if (!/^[0-9a-f]{72}$/.test(value)) {
    throw new EscrowError("Invalid Stellar Claimable Balance ID (expected 72-character hex string)", 400);
  }
  return value;
}

export function assertTxHash(txHash) {
  const value = String(txHash || "").trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(value)) {
    throw new EscrowError("Invalid Stellar transaction hash (expected 64-character hex string)", 400);
  }
  return value;
}

export function parseStrictNumber(value, label = "value") {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new EscrowError(`${label} must be a finite number`, 400);
    return value;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  throw new EscrowError(`${label} must be a finite number`, 400);
}

export function formatXlmAmount(amount) {
  const num = parseStrictNumber(amount, "amountXlm");
  if (num <= 0) {
    throw new EscrowError("amountXlm must be a positive number", 400);
  }
  if (Math.round(num * 1e7) < 1) {
    throw new EscrowError("amountXlm must be at least 0.0000001 XLM (1 stroop)", 400);
  }
  if (num > 100000) {
    throw new EscrowError("amountXlm exceeds Testnet safety cap (100,000 XLM)", 400);
  }
  return num.toFixed(7);
}

/* -------------------------------------------------------------------------- */
/* Stellar Horizon REST Client (Pure Web Fetch — Zero Axios)                  */
/* -------------------------------------------------------------------------- */

export async function horizonFetch(path, config = DEFAULT_CONFIG, init = {}) {
  const cfg = resolveConfig(config);
  const relPath = String(path || "");
  if (/^https?:\/\//i.test(relPath) && !relPath.startsWith(cfg.horizonUrl)) {
    throw new EscrowError("Refusing to fetch URL outside configured Horizon origin", 400);
  }
  const url = /^https?:\/\//i.test(relPath)
    ? relPath
    : `${cfg.horizonUrl}${relPath.startsWith("/") ? relPath : `/${relPath}`}`;
  const res = await fetch(url, {
    signal: init.signal || AbortSignal.timeout(15000),
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.headers || {}),
    },
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }

  if (!res.ok) {
    const resultCodes = json?.extras?.result_codes || null;
    const detail = json?.detail || json?.title || `Horizon HTTP ${res.status}`;
    const codeHint = resultCodes
      ? ` [${resultCodes.transaction || ""}${resultCodes.operations ? ` / ops: ${resultCodes.operations.join(",")}` : ""}]`
      : "";
    throw new EscrowError(`Stellar Horizon error: ${detail}${codeHint}`, res.status === 404 ? 404 : 502, {
      horizonStatus: res.status,
      url,
      resultCodes,
      horizonResponse: json,
    });
  }
  return json;
}

export async function submitTransactionXdr(txXdr, config = DEFAULT_CONFIG) {
  const body = new URLSearchParams({ tx: txXdr }).toString();
  return horizonFetch("/transactions", config, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
}

export async function getHorizonLedgerInfo(config = DEFAULT_CONFIG) {
  const cfg = resolveConfig(config);
  const data = await horizonFetch("/ledgers?limit=1&order=desc", cfg);
  const latest = data?._embedded?.records?.[0];
  if (!latest) {
    throw new EscrowError("Unable to retrieve latest Stellar Testnet ledger from Horizon", 502);
  }
  const closedAtMs = Date.parse(latest.closed_at);
  const ledgerEpoch = Math.floor(closedAtMs / 1000);
  return {
    network: cfg.network,
    networkPassphrase: cfg.networkPassphrase,
    horizonUrl: cfg.horizonUrl,
    explorerBaseUrl: cfg.explorerBaseUrl,
    sequence: Number(latest.sequence),
    closedAt: latest.closed_at,
    ledgerEpoch,
    protocolVersion: Number(latest.protocol_version),
    baseFeeStroops: Number(latest.base_fee_in_stroops || BASE_FEE),
    baseReserveXlm: Number(latest.base_reserve_in_stroops || 5000000) / 1e7,
    successfulTxCount: Number(latest.successful_transaction_count || 0),
    operationCount: Number(latest.operation_count || 0),
  };
}

export async function loadHorizonAccount(publicKey, config = DEFAULT_CONFIG) {
  const pub = assertPublicKey(publicKey, "account");
  const raw = await horizonFetch(`/accounts/${pub}`, config);
  return {
    account: new Account(raw.account_id, raw.sequence),
    raw,
  };
}

export function extractNativeXlmBalance(accountRaw) {
  const native = (accountRaw?.balances || []).find((b) => b.asset_type === "native");
  return native ? native.balance : "0.0000000";
}

/* -------------------------------------------------------------------------- */
/* Predicate Decoding & Live Evaluation                                       */
/* -------------------------------------------------------------------------- */

export function evaluatePredicateNow(predicate, nowEpoch) {
  if (!predicate || typeof predicate !== "object") return false;
  if (predicate.unconditional === true) return true;
  if (predicate.abs_before_epoch !== undefined) {
    return nowEpoch < Number(predicate.abs_before_epoch);
  }
  if (predicate.abs_before !== undefined) {
    const targetEpoch = Math.floor(Date.parse(predicate.abs_before) / 1000);
    return nowEpoch < targetEpoch;
  }
  if (predicate.not) {
    return !evaluatePredicateNow(predicate.not, nowEpoch);
  }
  if (Array.isArray(predicate.and)) {
    return predicate.and.every((p) => evaluatePredicateNow(p, nowEpoch));
  }
  if (Array.isArray(predicate.or)) {
    return predicate.or.some((p) => evaluatePredicateNow(p, nowEpoch));
  }
  return false;
}

export function describePredicate(predicate) {
  if (!predicate || typeof predicate !== "object") return "Unknown predicate";
  if (predicate.unconditional === true) return "Unconditional (claimable anytime)";
  if (predicate.abs_before || predicate.abs_before_epoch !== undefined) {
    const epoch =
      predicate.abs_before_epoch !== undefined
        ? Number(predicate.abs_before_epoch)
        : Math.floor(Date.parse(predicate.abs_before) / 1000);
    const iso = predicate.abs_before || (Number.isFinite(epoch) ? new Date(epoch * 1000).toISOString() : "unknown");
    return `Before ${iso} (epoch ${epoch})`;
  }
  if (predicate.not) {
    if (predicate.not.abs_before || predicate.not.abs_before_epoch !== undefined) {
      const iso =
        predicate.not.abs_before ||
        new Date(Number(predicate.not.abs_before_epoch) * 1000).toISOString();
      return `On or after ${iso} (expiry refund window)`;
    }
    return `NOT (${describePredicate(predicate.not)})`;
  }
  if (Array.isArray(predicate.and)) {
    return predicate.and.map(describePredicate).join(" AND ");
  }
  if (Array.isArray(predicate.or)) {
    return predicate.or.map(describePredicate).join(" OR ");
  }
  return JSON.stringify(predicate);
}

/* -------------------------------------------------------------------------- */
/* SEP-0007 Standard URI Builders                                             */
/* -------------------------------------------------------------------------- */

export function buildSep7EscrowUri({
  destination,
  amountXlm,
  taskHashSha256,
  message = "OrbitEscrow AI Task Settlement",
  config = DEFAULT_CONFIG,
}) {
  const cfg = resolveConfig(config);
  const dest = assertPublicKey(destination, "destination");
  const amount = amountXlm !== undefined && amountXlm !== null && amountXlm !== "" ? formatXlmAmount(amountXlm) : null;

  const params = new URLSearchParams();
  params.set("destination", dest);
  if (amount) params.set("amount", amount);

  let memoBase64 = null;
  if (taskHashSha256) {
    const cleanHex = String(taskHashSha256).trim().toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(cleanHex)) {
      throw new EscrowError("taskHashSha256 must be a 64-character SHA-256 hex digest", 400);
    }
    memoBase64 = hexToBase64(cleanHex);
    params.set("memo", memoBase64);
    params.set("memo_type", "MEMO_HASH");
  }
  if (message) {
    params.set("msg", String(message).slice(0, 300));
  }
  params.set("network_passphrase", cfg.networkPassphrase);

  return {
    uri: `web+stellar:pay?${params.toString()}`,
    standard: "SEP-0007",
    operation: "pay",
    destination: dest,
    amountXlm: amount,
    memoType: memoBase64 ? "MEMO_HASH" : null,
    memoHashHex: taskHashSha256 ? String(taskHashSha256).toLowerCase() : null,
    memoBase64,
    networkPassphrase: cfg.networkPassphrase,
  };
}

export function buildSep7TxUri({ txXdr, message = "OrbitEscrow Layer-1 Transaction", config = DEFAULT_CONFIG }) {
  const cfg = resolveConfig(config);
  const params = new URLSearchParams();
  params.set("xdr", txXdr);
  if (message) params.set("msg", String(message).slice(0, 300));
  params.set("network_passphrase", cfg.networkPassphrase);
  return `web+stellar:tx?${params.toString()}`;
}

/* -------------------------------------------------------------------------- */
/* 1. Auto-Provision Live Testnet Accounts via Official Friendbot             */
/* -------------------------------------------------------------------------- */

export async function provisionAgentAccount({ role = "agent", config = DEFAULT_CONFIG } = {}) {
  const cfg = resolveConfig(config);
  const keypair = Keypair.random();
  const publicKey = keypair.publicKey();
  const secretKey = keypair.secret();

  const friendbotRes = await fetch(`${cfg.friendbotUrl}/?addr=${encodeURIComponent(publicKey)}`, {
    method: "GET",
    signal: AbortSignal.timeout(20000),
    headers: { Accept: "application/json" },
  });

  const text = await friendbotRes.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }

  if (!friendbotRes.ok || !json?.hash) {
    throw new EscrowError(
      `Stellar Friendbot funding failed: ${json?.detail || json?.title || `HTTP ${friendbotRes.status}`}`,
      502,
      { friendbotResponse: json }
    );
  }

  let balanceXlm = "10000.0000000";
  try {
    const { raw } = await loadHorizonAccount(publicKey, cfg);
    balanceXlm = extractNativeXlmBalance(raw);
  } catch {
    // Horizon propagation fallback
  }

  return {
    role: String(role || "agent").slice(0, 32),
    network: cfg.network,
    publicKey,
    secretKey,
    balanceXlm,
    fundingTxHash: json.hash,
    ledger: json.ledger ? Number(json.ledger) : null,
    stellarExpertAccountUrl: `${cfg.explorerBaseUrl}/account/${publicKey}`,
    stellarExpertTxUrl: `${cfg.explorerBaseUrl}/tx/${json.hash}`,
    horizonAccountUrl: `${cfg.horizonUrl}/accounts/${publicKey}`,
    warning: "Ephemeral Stellar Testnet keypair — never use Testnet keys on Mainnet or commit secretKey.",
  };
}

/* -------------------------------------------------------------------------- */
/* 2. Create Time-Bound AI Task Escrow (Native Claimable Balance + Memo.hash) */
/* -------------------------------------------------------------------------- */

export async function createTaskEscrow({
  clientSecret,
  workerPublicKey,
  amountXlm,
  taskSpec,
  deadlineSeconds = 3600,
  arbiterPublicKey = null,
  config = DEFAULT_CONFIG,
}) {
  const cfg = resolveConfig(config);
  const clientKeypair = Keypair.fromSecret(assertSecretKey(clientSecret, "clientSecret"));
  const clientPublicKey = clientKeypair.publicKey();
  const workerPub = assertPublicKey(workerPublicKey, "workerPublicKey");

  if (clientPublicKey === workerPub) {
    throw new EscrowError("Client Agent and Worker Agent must be distinct Stellar accounts", 400);
  }

  const formattedAmount = formatXlmAmount(amountXlm);
  const ttl = parseStrictNumber(deadlineSeconds, "deadlineSeconds");
  if (ttl < 10 || ttl > 2592000) {
    throw new EscrowError("deadlineSeconds must be between 10 and 2,592,000 seconds (30 days)", 400);
  }

  if (taskSpec === undefined || taskSpec === null || (typeof taskSpec === "string" && taskSpec.trim() === "")) {
    throw new EscrowError("taskSpec is required to anchor an immutable SHA-256 task commitment on-chain", 400);
  }

  let arbiterPub = null;
  if (arbiterPublicKey && String(arbiterPublicKey).trim() !== "") {
    arbiterPub = assertPublicKey(arbiterPublicKey, "arbiterPublicKey");
    if (arbiterPub === clientPublicKey || arbiterPub === workerPub) {
      throw new EscrowError("arbiterPublicKey must differ from Client and Worker accounts", 400);
    }
  }

  const canonicalTaskSpec = canonicalizePayload(taskSpec);
  const taskHashSha256 = await sha256Hex(canonicalTaskSpec);

  const [{ account: clientAccount }, ledgerInfo] = await Promise.all([
    loadHorizonAccount(clientPublicKey, cfg),
    getHorizonLedgerInfo(cfg),
  ]);

  const deadlineEpoch = ledgerInfo.ledgerEpoch + Math.floor(ttl);
  const deadlineIso = new Date(deadlineEpoch * 1000).toISOString();

  // Native Stellar Layer-1 Time-Bound Predicates:
  // 1) Worker Agent can claim ONLY strictly before deadlineEpoch
  // 2) Client Agent can reclaim 100% of funds ONLY on/after deadlineEpoch (trustless expiry refund)
  const beforeDeadline = Claimant.predicateBeforeAbsoluteTime(String(deadlineEpoch));
  const afterDeadline = Claimant.predicateNot(Claimant.predicateBeforeAbsoluteTime(String(deadlineEpoch)));

  const claimants = [
    new Claimant(workerPub, beforeDeadline),
    new Claimant(clientPublicKey, afterDeadline),
  ];

  if (arbiterPub) {
    claimants.push(
      new Claimant(arbiterPub, Claimant.predicateBeforeAbsoluteTime(String(deadlineEpoch + 86400)))
    );
  }

  const fee = String(Math.max(Number(BASE_FEE), ledgerInfo.baseFeeStroops * 2));
  const tx = new TransactionBuilder(clientAccount, {
    fee,
    networkPassphrase: cfg.networkPassphrase,
    timebounds: {
      minTime: 0,
      maxTime: ledgerInfo.ledgerEpoch + 180,
    },
  })
    .addOperation(
      Operation.createClaimableBalance({
        asset: Asset.native(),
        amount: formattedAmount,
        claimants,
      })
    )
    .addMemo(Memo.hash(taskHashSha256))
    .build();

  tx.sign(clientKeypair);

  const claimableBalanceId = tx.getClaimableBalanceId(0);
  const signedXdr = tx.toXDR();
  const submitted = await submitTransactionXdr(signedXdr, cfg);

  const sep7 = buildSep7EscrowUri({
    destination: workerPub,
    amountXlm: formattedAmount,
    taskHashSha256,
    message: `OrbitEscrow Task ${taskHashSha256.slice(0, 12)}`,
    config: cfg,
  });

  let clientRemainingBalanceXlm = null;
  try {
    const { raw } = await loadHorizonAccount(clientPublicKey, cfg);
    clientRemainingBalanceXlm = extractNativeXlmBalance(raw);
  } catch {
    // Non-fatal
  }

  return {
    status: "ESCROW_LOCKED_ON_CHAIN",
    network: cfg.network,
    txHash: submitted.hash,
    ledger: Number(submitted.ledger),
    claimableBalanceId,
    amountXlm: formattedAmount,
    asset: "XLM",
    clientPublicKey,
    workerPublicKey: workerPub,
    arbiterPublicKey: arbiterPub,
    clientRemainingBalanceXlm,
    taskHashSha256,
    taskHashBase64: hexToBase64(taskHashSha256),
    canonicalTaskSpec,
    ledgerEpochAtCreation: ledgerInfo.ledgerEpoch,
    deadlineEpoch,
    deadlineIso,
    deadlineSeconds: Math.floor(ttl),
    predicates: {
      worker: `Claimable before ${deadlineIso} (epoch ${deadlineEpoch})`,
      clientRefund: `Reclaimable on/after ${deadlineIso} (epoch ${deadlineEpoch}) — zero custodian`,
      ...(arbiterPub
        ? { arbiter: `Dispute window until ${new Date((deadlineEpoch + 86400) * 1000).toISOString()}` }
        : {}),
    },
    sep7PayUri: sep7.uri,
    sep7TxUri: buildSep7TxUri({
      txXdr: signedXdr,
      message: `OrbitEscrow Lock ${formattedAmount} XLM`,
      config: cfg,
    }),
    stellarExpertTxUrl: `${cfg.explorerBaseUrl}/tx/${submitted.hash}`,
    horizonTxUrl: `${cfg.horizonUrl}/transactions/${submitted.hash}`,
    horizonBalanceUrl: `${cfg.horizonUrl}/claimable_balances/${claimableBalanceId}`,
  };
}

/* -------------------------------------------------------------------------- */
/* 3. Verify Deliverable & Claim On-Chain (Atomic Claim + ManageData Receipt) */
/* -------------------------------------------------------------------------- */

export async function claimTaskEscrow({
  workerSecret,
  claimableBalanceId,
  deliverablePayload,
  expectedTaskHash = null,
  config = DEFAULT_CONFIG,
}) {
  const cfg = resolveConfig(config);
  const workerKeypair = Keypair.fromSecret(assertSecretKey(workerSecret, "workerSecret"));
  const workerPublicKey = workerKeypair.publicKey();
  const balanceId = assertBalanceId(claimableBalanceId);

  if (
    deliverablePayload === undefined ||
    deliverablePayload === null ||
    (typeof deliverablePayload === "string" && deliverablePayload.trim() === "")
  ) {
    throw new EscrowError("deliverablePayload is required to anchor an on-chain SHA-256 receipt", 400);
  }

  const canonicalDeliverable = canonicalizePayload(deliverablePayload);
  const deliverableSha256 = await sha256Hex(canonicalDeliverable);

  const [balanceRaw, { account: workerAccount }, ledgerInfo] = await Promise.all([
    horizonFetch(`/claimable_balances/${balanceId}`, cfg),
    loadHorizonAccount(workerPublicKey, cfg),
    getHorizonLedgerInfo(cfg),
  ]);

  const workerClaimant = (balanceRaw.claimants || []).find((c) => c.destination === workerPublicKey);
  if (!workerClaimant) {
    throw new EscrowError(
      `Worker account ${workerPublicKey} is not an authorized claimant for balance ${balanceId}`,
      403
    );
  }

  const claimableNow = evaluatePredicateNow(workerClaimant.predicate, ledgerInfo.ledgerEpoch);
  if (!claimableNow) {
    throw new EscrowError(
      `Worker claim window has expired on Stellar ledger (predicate: ${describePredicate(workerClaimant.predicate)}, ledgerTime: ${ledgerInfo.closedAt})`,
      409,
      { predicate: workerClaimant.predicate, ledgerTime: ledgerInfo.closedAt }
    );
  }

  // Stellar ManageData key <= 64 bytes, value <= 64 bytes.
  // 64-character hex SHA-256 fits exactly in 64 ASCII bytes!
  const receiptDataKey = `orbit_rcpt_${balanceId.slice(-12)}`;
  const fee = String(Math.max(Number(BASE_FEE) * 2, ledgerInfo.baseFeeStroops * 3));

  const tx = new TransactionBuilder(workerAccount, {
    fee,
    networkPassphrase: cfg.networkPassphrase,
    timebounds: {
      minTime: 0,
      maxTime: ledgerInfo.ledgerEpoch + 180,
    },
  })
    .addOperation(
      Operation.claimClaimableBalance({
        balanceId,
      })
    )
    .addOperation(
      Operation.manageData({
        name: receiptDataKey,
        value: deliverableSha256,
      })
    )
    .addMemo(Memo.hash(deliverableSha256))
    .build();

  tx.sign(workerKeypair);
  const submitted = await submitTransactionXdr(tx.toXDR(), cfg);

  const sponsorPublicKey = balanceRaw.sponsor || null;
  let workerNewBalanceXlm = null;
  let sponsorCurrentBalanceXlm = null;
  try {
    const [workerRes, sponsorRes] = await Promise.all([
      loadHorizonAccount(workerPublicKey, cfg),
      sponsorPublicKey ? loadHorizonAccount(sponsorPublicKey, cfg) : Promise.resolve(null),
    ]);
    workerNewBalanceXlm = extractNativeXlmBalance(workerRes.raw);
    sponsorCurrentBalanceXlm = sponsorRes ? extractNativeXlmBalance(sponsorRes.raw) : null;
  } catch {
    // Non-fatal
  }

  return {
    status: "SETTLED_AND_ANCHORED_ON_CHAIN",
    network: cfg.network,
    claimTxHash: submitted.hash,
    ledger: Number(submitted.ledger),
    claimableBalanceId: balanceId,
    claimedAmountXlm: balanceRaw.amount,
    asset: balanceRaw.asset === "native" ? "XLM" : balanceRaw.asset,
    workerPublicKey,
    workerNewBalanceXlm,
    sponsorPublicKey,
    sponsorCurrentBalanceXlm,
    deliverableSha256,
    deliverableHashBase64: hexToBase64(deliverableSha256),
    receiptDataKey,
    expectedTaskHash: expectedTaskHash || null,
    atomicOperations: ["claim_claimable_balance", "manage_data", "memo_hash"],
    stellarExpertTxUrl: `${cfg.explorerBaseUrl}/tx/${submitted.hash}`,
    horizonTxUrl: `${cfg.horizonUrl}/transactions/${submitted.hash}`,
    horizonWorkerAccountUrl: `${cfg.horizonUrl}/accounts/${workerPublicKey}`,
  };
}

/* -------------------------------------------------------------------------- */
/* 4. Trustless Expiry Reclaim (Client Agent Reclaims Unfinished Task Escrow) */
/* -------------------------------------------------------------------------- */

export async function reclaimExpiredEscrow({
  clientSecret,
  claimableBalanceId,
  config = DEFAULT_CONFIG,
}) {
  const cfg = resolveConfig(config);
  const clientKeypair = Keypair.fromSecret(assertSecretKey(clientSecret, "clientSecret"));
  const clientPublicKey = clientKeypair.publicKey();
  const balanceId = assertBalanceId(claimableBalanceId);

  const [balanceRaw, { account: clientAccount }, ledgerInfo] = await Promise.all([
    horizonFetch(`/claimable_balances/${balanceId}`, cfg),
    loadHorizonAccount(clientPublicKey, cfg),
    getHorizonLedgerInfo(cfg),
  ]);

  const clientClaimant = (balanceRaw.claimants || []).find((c) => c.destination === clientPublicKey);
  if (!clientClaimant) {
    throw new EscrowError(
      `Client account ${clientPublicKey} is not a refund claimant for balance ${balanceId}`,
      403
    );
  }

  const reclaimableNow = evaluatePredicateNow(clientClaimant.predicate, ledgerInfo.ledgerEpoch);
  if (!reclaimableNow) {
    const rawEpoch = clientClaimant.predicate?.not?.abs_before_epoch;
    const rawIso = clientClaimant.predicate?.not?.abs_before;
    const unlockEpoch =
      rawEpoch !== undefined
        ? Number(rawEpoch)
        : rawIso
        ? Math.floor(Date.parse(rawIso) / 1000)
        : 0;
    const secondsRemaining =
      Number.isFinite(unlockEpoch) && unlockEpoch > ledgerInfo.ledgerEpoch
        ? unlockEpoch - ledgerInfo.ledgerEpoch
        : null;
    throw new EscrowError(
      `Escrow deadline has not elapsed yet (${secondsRemaining ? `${secondsRemaining}s remaining` : "predicate locked"}). Trustless refund unlocks at ${describePredicate(clientClaimant.predicate)}.`,
      409,
      { secondsRemaining, ledgerTime: ledgerInfo.closedAt, predicate: clientClaimant.predicate }
    );
  }

  const fee = String(Math.max(Number(BASE_FEE), ledgerInfo.baseFeeStroops * 2));
  const tx = new TransactionBuilder(clientAccount, {
    fee,
    networkPassphrase: cfg.networkPassphrase,
    timebounds: {
      minTime: 0,
      maxTime: ledgerInfo.ledgerEpoch + 180,
    },
  })
    .addOperation(
      Operation.claimClaimableBalance({
        balanceId,
      })
    )
    .addMemo(Memo.text(`orbit_rfnd:${balanceId.slice(-12)}`))
    .build();

  tx.sign(clientKeypair);
  const submitted = await submitTransactionXdr(tx.toXDR(), cfg);

  let clientNewBalanceXlm = null;
  try {
    const { raw } = await loadHorizonAccount(clientPublicKey, cfg);
    clientNewBalanceXlm = extractNativeXlmBalance(raw);
  } catch {
    // Non-fatal
  }

  return {
    status: "EXPIRED_ESCROW_RECLAIMED",
    network: cfg.network,
    reclaimTxHash: submitted.hash,
    ledger: Number(submitted.ledger),
    claimableBalanceId: balanceId,
    reclaimedAmountXlm: balanceRaw.amount,
    asset: balanceRaw.asset === "native" ? "XLM" : balanceRaw.asset,
    clientPublicKey,
    clientNewBalanceXlm,
    stellarExpertTxUrl: `${cfg.explorerBaseUrl}/tx/${submitted.hash}`,
    horizonTxUrl: `${cfg.horizonUrl}/transactions/${submitted.hash}`,
  };
}

/* -------------------------------------------------------------------------- */
/* 5. Native Layer-1 Multi-Signature Thresholds (2-of-2 Agent + Human Co-Sign)*/
/* -------------------------------------------------------------------------- */

export async function configureMultisigThresholds({
  accountSecret,
  cosignerPublicKey,
  medThreshold = 2,
  highThreshold = 2,
  config = DEFAULT_CONFIG,
}) {
  const cfg = resolveConfig(config);
  const masterKeypair = Keypair.fromSecret(assertSecretKey(accountSecret, "accountSecret"));
  const masterPublicKey = masterKeypair.publicKey();
  const cosignerPub = assertPublicKey(cosignerPublicKey, "cosignerPublicKey");

  if (masterPublicKey === cosignerPub) {
    throw new EscrowError("cosignerPublicKey must be different from master account", 400);
  }

  const med = parseStrictNumber(medThreshold, "medThreshold");
  const high = parseStrictNumber(highThreshold, "highThreshold");
  if (!Number.isInteger(med) || !Number.isInteger(high) || med < 0 || high < 0 || med > 2 || high > 2) {
    throw new EscrowError(
      "medThreshold and highThreshold must be integers between 0 and 2 (matching master + cosigner total weight of 2 to prevent account lockout)",
      400
    );
  }

  const [{ account }, ledgerInfo] = await Promise.all([
    loadHorizonAccount(masterPublicKey, cfg),
    getHorizonLedgerInfo(cfg),
  ]);

  const tx = new TransactionBuilder(account, {
    fee: String(Math.max(Number(BASE_FEE), ledgerInfo.baseFeeStroops * 2)),
    networkPassphrase: cfg.networkPassphrase,
    timebounds: {
      minTime: 0,
      maxTime: ledgerInfo.ledgerEpoch + 180,
    },
  })
    .addOperation(
      Operation.setOptions({
        signer: {
          ed25519PublicKey: cosignerPub,
          weight: 1,
        },
        masterWeight: 1,
        lowThreshold: 1,
        medThreshold: med,
        highThreshold: high,
      })
    )
    .addMemo(Memo.text("orbit_multisig_2of2"))
    .build();

  tx.sign(masterKeypair);
  const submitted = await submitTransactionXdr(tx.toXDR(), cfg);

  return {
    status: "MULTISIG_CONFIGURED",
    network: cfg.network,
    txHash: submitted.hash,
    ledger: Number(submitted.ledger),
    accountPublicKey: masterPublicKey,
    cosignerPublicKey: cosignerPub,
    thresholds: {
      low: 1,
      med,
      high,
    },
    stellarExpertTxUrl: `${cfg.explorerBaseUrl}/tx/${submitted.hash}`,
  };
}

/* -------------------------------------------------------------------------- */
/* 6. Live Stellar Horizon Inspectors & Cryptographic Receipt Verifier        */
/* -------------------------------------------------------------------------- */

export async function inspectAccount(publicKey, config = DEFAULT_CONFIG) {
  const cfg = resolveConfig(config);
  const pub = assertPublicKey(publicKey, "account");

  const [accountRaw, balancesRes, txsRes, ledgerInfo] = await Promise.all([
    horizonFetch(`/accounts/${pub}`, cfg),
    horizonFetch(`/claimable_balances?claimant=${pub}&limit=10`, cfg),
    horizonFetch(`/accounts/${pub}/transactions?limit=5&order=desc`, cfg),
    getHorizonLedgerInfo(cfg),
  ]);

  const decodedData = {};
  const orbitReceipts = [];
  const orbitArbitrations = [];
  for (const [key, b64Value] of Object.entries(accountRaw.data || {})) {
    const decoded = base64ToUtf8(b64Value);
    decodedData[key] = decoded;
    if (key.startsWith("orbit_rcpt_")) {
      orbitReceipts.push({
        key,
        balanceSuffix: key.replace(/^orbit_rcpt_/, ""),
        deliverableSha256: decoded,
      });
    } else if (key.startsWith("orbit_arb_")) {
      orbitArbitrations.push({
        key,
        balanceSuffix: key.replace(/^orbit_arb_/, ""),
        verdictSha256: decoded,
      });
    }
  }

  const activeClaimableBalances = (balancesRes?._embedded?.records || []).map((cb) => ({
    id: cb.id,
    asset: cb.asset === "native" ? "XLM" : cb.asset,
    amount: cb.amount,
    sponsor: cb.sponsor,
    lastModifiedTime: cb.last_modified_time,
    claimants: (cb.claimants || []).map((c) => ({
      destination: c.destination,
      predicateSummary: describePredicate(c.predicate),
      claimableNow: evaluatePredicateNow(c.predicate, ledgerInfo.ledgerEpoch),
      predicate: c.predicate,
    })),
  }));

  const recentTransactions = (txsRes?._embedded?.records || []).map((t) => ({
    hash: t.hash,
    ledger: Number(t.ledger),
    createdAt: t.created_at,
    successful: Boolean(t.successful),
    operationCount: Number(t.operation_count),
    feeChargedStroops: t.fee_charged,
    memoType: t.memo_type,
    memo: t.memo || null,
    memoHashHex: t.memo_type === "hash" && t.memo ? base64ToHex(t.memo) : null,
    stellarExpertTxUrl: `${cfg.explorerBaseUrl}/tx/${t.hash}`,
  }));

  const signers = (accountRaw.signers || []).map((s) => ({
    key: s.key,
    weight: Number(s.weight),
    type: s.type,
  }));

  return {
    type: "account",
    network: cfg.network,
    publicKey: pub,
    sequence: accountRaw.sequence,
    xlmBalance: extractNativeXlmBalance(accountRaw),
    subentryCount: Number(accountRaw.subentry_count || 0),
    thresholds: accountRaw.thresholds,
    multisigEnabled: signers.length > 1 || Number(accountRaw.thresholds?.med_threshold || 0) > 1,
    signers,
    orbitReceipts,
    orbitArbitrations,
    dataEntries: decodedData,
    activeClaimableBalances,
    recentTransactions,
    stellarExpertAccountUrl: `${cfg.explorerBaseUrl}/account/${pub}`,
    horizonAccountUrl: `${cfg.horizonUrl}/accounts/${pub}`,
    inspectedAtLedger: ledgerInfo.sequence,
  };
}

export async function inspectClaimableBalance(claimableBalanceId, config = DEFAULT_CONFIG) {
  const cfg = resolveConfig(config);
  const balanceId = assertBalanceId(claimableBalanceId);
  const ledgerInfo = await getHorizonLedgerInfo(cfg);

  try {
    const cb = await horizonFetch(`/claimable_balances/${balanceId}`, cfg);
    return {
      type: "claimable_balance",
      status: "UNCLAIMED",
      network: cfg.network,
      claimableBalanceId: cb.id,
      asset: cb.asset === "native" ? "XLM" : cb.asset,
      amountXlm: cb.amount,
      sponsor: cb.sponsor,
      lastModifiedLedger: Number(cb.last_modified_ledger),
      lastModifiedTime: cb.last_modified_time,
      inspectedAtLedger: ledgerInfo.sequence,
      inspectedAtTime: ledgerInfo.closedAt,
      claimants: (cb.claimants || []).map((c) => ({
        destination: c.destination,
        predicateSummary: describePredicate(c.predicate),
        claimableNow: evaluatePredicateNow(c.predicate, ledgerInfo.ledgerEpoch),
        predicate: c.predicate,
      })),
      horizonBalanceUrl: `${cfg.horizonUrl}/claimable_balances/${balanceId}`,
    };
  } catch (err) {
    if (err instanceof EscrowError && err.status === 404) {
      return {
        type: "claimable_balance",
        status: "CLAIMED_OR_NOT_FOUND",
        network: cfg.network,
        claimableBalanceId: balanceId,
        note: "Balance ID no longer exists in active Stellar ledger state — either already claimed/reclaimed or never created.",
        inspectedAtLedger: ledgerInfo.sequence,
        inspectedAtTime: ledgerInfo.closedAt,
        horizonBalanceUrl: `${cfg.horizonUrl}/claimable_balances/${balanceId}`,
      };
    }
    throw err;
  }
}

export async function inspectAndVerifyTransaction(
  txHash,
  { deliverablePayload = null, expectedTaskHash = null, config = DEFAULT_CONFIG } = {}
) {
  const cfg = resolveConfig(config);
  const hash = assertTxHash(txHash);

  const [tx, opsRes] = await Promise.all([
    horizonFetch(`/transactions/${hash}`, cfg),
    horizonFetch(`/transactions/${hash}/operations?limit=20`, cfg),
  ]);

  const memoHashHex = tx.memo_type === "hash" && tx.memo ? base64ToHex(tx.memo) : null;
  const operations = (opsRes?._embedded?.records || []).map((op) => {
    const base = {
      id: op.id,
      type: op.type,
      sourceAccount: op.source_account,
      createdAt: op.created_at,
    };
    if (op.type === "create_claimable_balance") {
      return {
        ...base,
        asset: op.asset === "native" ? "XLM" : op.asset,
        amount: op.amount,
        sponsor: op.sponsor,
        claimants: (op.claimants || []).map((c) => ({
          destination: c.destination,
          predicateSummary: describePredicate(c.predicate),
          predicate: c.predicate,
        })),
      };
    }
    if (op.type === "claim_claimable_balance") {
      return {
        ...base,
        balanceId: op.balance_id,
        claimant: op.claimant,
      };
    }
    if (op.type === "manage_data") {
      return {
        ...base,
        name: op.name,
        valueBase64: op.value,
        valueDecoded: op.value ? base64ToUtf8(op.value) : null,
      };
    }
    if (op.type === "payment") {
      return {
        ...base,
        from: op.from,
        to: op.to,
        asset: op.asset_type === "native" ? "XLM" : `${op.asset_code}:${op.asset_issuer}`,
        amount: op.amount,
      };
    }
    if (op.type === "set_options") {
      return {
        ...base,
        signerKey: op.signer_key || null,
        signerWeight: op.signer_weight ?? null,
        lowThreshold: op.low_threshold ?? null,
        medThreshold: op.med_threshold ?? null,
        highThreshold: op.high_threshold ?? null,
      };
    }
    return { ...base, details: op };
  });

  const receiptOps = operations.filter(
    (o) =>
      o.type === "manage_data" &&
      typeof o.name === "string" &&
      (o.name.startsWith("orbit_rcpt_") || o.name.startsWith("orbit_arb_"))
  );

  let verification = null;
  if (deliverablePayload !== null && deliverablePayload !== undefined && deliverablePayload !== "") {
    const computedDeliverableSha256 = await sha256Hex(deliverablePayload);
    const matchedMemoHash = memoHashHex !== null && memoHashHex === computedDeliverableSha256;
    const matchedManageDataReceipt = receiptOps.some((r) => r.valueDecoded === computedDeliverableSha256);
    verification = {
      mode: "deliverable_receipt",
      verified: Boolean(tx.successful && (matchedMemoHash || matchedManageDataReceipt)),
      computedDeliverableSha256,
      onChainMemoHashHex: memoHashHex,
      onChainReceiptValues: receiptOps.map((r) => ({ key: r.name, sha256: r.valueDecoded })),
      matchedMemoHash,
      matchedManageDataReceipt,
    };
  } else if (expectedTaskHash) {
    const cleanExpected = String(expectedTaskHash).trim().toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(cleanExpected)) {
      throw new EscrowError("expectedTaskHash must be a 64-character SHA-256 hex digest", 400);
    }
    verification = {
      mode: "task_spec_commitment",
      verified: Boolean(tx.successful && memoHashHex === cleanExpected),
      expectedTaskHash: cleanExpected,
      onChainMemoHashHex: memoHashHex,
    };
  }

  return {
    type: "transaction",
    network: cfg.network,
    txHash: tx.hash,
    ledger: Number(tx.ledger),
    createdAt: tx.created_at,
    successful: Boolean(tx.successful),
    sourceAccount: tx.source_account,
    feeChargedStroops: tx.fee_charged,
    operationCount: Number(tx.operation_count),
    memoType: tx.memo_type,
    memo: tx.memo || null,
    memoHashHex,
    operations,
    orbitReceiptsAnchored: receiptOps.map((r) => ({
      key: r.name,
      kind: r.name.startsWith("orbit_arb_") ? "arbitration_verdict" : "deliverable_receipt",
      deliverableSha256: r.valueDecoded,
    })),
    verification,
    stellarExpertTxUrl: `${cfg.explorerBaseUrl}/tx/${tx.hash}`,
    horizonTxUrl: `${cfg.horizonUrl}/transactions/${tx.hash}`,
  };
}

/* -------------------------------------------------------------------------- */
/* 7. Atomic Multi-Milestone Task Escrow (Single L1 Tx, N Tranche Balances)   */
/* -------------------------------------------------------------------------- */

export async function createMilestoneEscrow({
  clientSecret,
  workerPublicKey,
  milestones = [],
  taskSpec,
  arbiterPublicKey = null,
  config = DEFAULT_CONFIG,
}) {
  const cfg = resolveConfig(config);
  const clientKeypair = Keypair.fromSecret(assertSecretKey(clientSecret, "clientSecret"));
  const clientPublicKey = clientKeypair.publicKey();
  const workerPub = assertPublicKey(workerPublicKey, "workerPublicKey");

  if (clientPublicKey === workerPub) {
    throw new EscrowError("Client Agent and Worker Agent must be distinct Stellar accounts", 400);
  }

  if (!Array.isArray(milestones) || milestones.length < 2 || milestones.length > 5) {
    throw new EscrowError("milestones must contain between 2 and 5 tranches for atomic multi-milestone escrow", 400);
  }

  if (taskSpec === undefined || taskSpec === null || (typeof taskSpec === "string" && taskSpec.trim() === "")) {
    throw new EscrowError("taskSpec is required to anchor an immutable SHA-256 task commitment on-chain", 400);
  }

  let arbiterPub = null;
  if (arbiterPublicKey && String(arbiterPublicKey).trim() !== "") {
    arbiterPub = assertPublicKey(arbiterPublicKey, "arbiterPublicKey");
    if (arbiterPub === clientPublicKey || arbiterPub === workerPub) {
      throw new EscrowError("arbiterPublicKey must differ from Client and Worker accounts", 400);
    }
  }

  let totalStroops = 0;
  const normalizedMilestones = milestones.map((m, idx) => {
    const label = String(m?.label || `Milestone ${idx + 1}`).trim().slice(0, 80);
    const amountXlm = formatXlmAmount(m?.amountXlm);
    const ttl = parseStrictNumber(m?.deadlineSeconds ?? 3600 * (idx + 1), `Milestone #${idx + 1} deadlineSeconds`);
    if (ttl < 10 || ttl > 2592000) {
      throw new EscrowError(`Milestone #${idx + 1} deadlineSeconds must be between 10 and 2,592,000 seconds`, 400);
    }
    totalStroops += Math.round(Number(amountXlm) * 1e7);
    return { index: idx, label, amountXlm, deadlineSeconds: Math.floor(ttl) };
  });

  if (totalStroops > 100000 * 1e7) {
    throw new EscrowError("Total multi-milestone escrow amount exceeds Testnet safety cap (100,000 XLM)", 400);
  }
  const totalAmountXlm = (totalStroops / 1e7).toFixed(7);

  const canonicalTaskSpec = canonicalizePayload(taskSpec);
  const taskHashSha256 = await sha256Hex(canonicalTaskSpec);

  const [{ account: clientAccount }, ledgerInfo] = await Promise.all([
    loadHorizonAccount(clientPublicKey, cfg),
    getHorizonLedgerInfo(cfg),
  ]);

  const fee = String(
    Math.max(Number(BASE_FEE) * normalizedMilestones.length, ledgerInfo.baseFeeStroops * (normalizedMilestones.length + 1))
  );
  const builder = new TransactionBuilder(clientAccount, {
    fee,
    networkPassphrase: cfg.networkPassphrase,
    timebounds: {
      minTime: 0,
      maxTime: ledgerInfo.ledgerEpoch + 180,
    },
  });

  const plannedTranches = normalizedMilestones.map((m) => {
    const deadlineEpoch = ledgerInfo.ledgerEpoch + m.deadlineSeconds;
    const deadlineIso = new Date(deadlineEpoch * 1000).toISOString();
    const beforeDeadline = Claimant.predicateBeforeAbsoluteTime(String(deadlineEpoch));
    const afterDeadline = Claimant.predicateNot(Claimant.predicateBeforeAbsoluteTime(String(deadlineEpoch)));
    const claimants = [
      new Claimant(workerPub, beforeDeadline),
      new Claimant(clientPublicKey, afterDeadline),
    ];
    if (arbiterPub) {
      claimants.push(
        new Claimant(arbiterPub, Claimant.predicateBeforeAbsoluteTime(String(deadlineEpoch + 86400)))
      );
    }
    builder.addOperation(
      Operation.createClaimableBalance({
        asset: Asset.native(),
        amount: m.amountXlm,
        claimants,
      })
    );
    return {
      ...m,
      deadlineEpoch,
      deadlineIso,
      predicates: {
        worker: `Claimable before ${deadlineIso} (epoch ${deadlineEpoch})`,
        clientRefund: `Reclaimable on/after ${deadlineIso} (epoch ${deadlineEpoch})`,
        ...(arbiterPub
          ? { arbiter: `Dispute window until ${new Date((deadlineEpoch + 86400) * 1000).toISOString()}` }
          : {}),
      },
    };
  });

  const tx = builder.addMemo(Memo.hash(taskHashSha256)).build();
  tx.sign(clientKeypair);

  const signedXdr = tx.toXDR();
  const submitted = await submitTransactionXdr(signedXdr, cfg);

  const tranchesWithIds = plannedTranches.map((t) => {
    const claimableBalanceId = tx.getClaimableBalanceId(t.index);
    return {
      ...t,
      claimableBalanceId,
      horizonBalanceUrl: `${cfg.horizonUrl}/claimable_balances/${claimableBalanceId}`,
    };
  });

  const sep7 = buildSep7EscrowUri({
    destination: workerPub,
    amountXlm: totalAmountXlm,
    taskHashSha256,
    message: `OrbitEscrow ${tranchesWithIds.length}-Milestone (${totalAmountXlm} XLM)`,
    config: cfg,
  });

  let clientRemainingBalanceXlm = null;
  try {
    const { raw } = await loadHorizonAccount(clientPublicKey, cfg);
    clientRemainingBalanceXlm = extractNativeXlmBalance(raw);
  } catch {
    // Non-fatal
  }

  return {
    status: "MULTI_MILESTONE_LOCKED_ON_CHAIN",
    network: cfg.network,
    txHash: submitted.hash,
    ledger: Number(submitted.ledger),
    operationCount: tranchesWithIds.length,
    totalAmountXlm,
    asset: "XLM",
    clientPublicKey,
    workerPublicKey: workerPub,
    arbiterPublicKey: arbiterPub,
    clientRemainingBalanceXlm,
    taskHashSha256,
    canonicalTaskSpec,
    milestones: tranchesWithIds,
    sep7PayUri: sep7.uri,
    stellarExpertTxUrl: `${cfg.explorerBaseUrl}/tx/${submitted.hash}`,
    horizonTxUrl: `${cfg.horizonUrl}/transactions/${submitted.hash}`,
  };
}

/* -------------------------------------------------------------------------- */
/* 8. On-Chain Arbiter Dispute Resolution & Atomic Clawback / Split           */
/* -------------------------------------------------------------------------- */

export async function arbitrateDisputedEscrow({
  arbiterSecret,
  claimableBalanceId,
  clientPublicKey,
  workerPublicKey,
  workerSharePct = 0,
  verdictReason,
  config = DEFAULT_CONFIG,
}) {
  const cfg = resolveConfig(config);
  const arbiterKeypair = Keypair.fromSecret(assertSecretKey(arbiterSecret, "arbiterSecret"));
  const arbiterPublicKey = arbiterKeypair.publicKey();
  const balanceId = assertBalanceId(claimableBalanceId);
  const clientPub = assertPublicKey(clientPublicKey, "clientPublicKey");
  const workerPub = assertPublicKey(workerPublicKey, "workerPublicKey");

  if (clientPub === workerPub) {
    throw new EscrowError("Client Agent and Worker Agent must be distinct Stellar accounts", 400);
  }
  if (arbiterPublicKey === clientPub || arbiterPublicKey === workerPub) {
    throw new EscrowError("Arbiter account must be distinct from Client and Worker accounts", 400);
  }

  const pct = parseStrictNumber(workerSharePct, "workerSharePct");
  if (pct < 0 || pct > 100) {
    throw new EscrowError("workerSharePct must be a number between 0 (100% Client clawback) and 100 (100% Worker payout)", 400);
  }

  if (verdictReason === undefined || verdictReason === null || (typeof verdictReason === "string" && verdictReason.trim() === "")) {
    throw new EscrowError("verdictReason is required to anchor an immutable SHA-256 arbitration verdict on-chain", 400);
  }

  const [balanceRaw, { account: arbiterAccount }, ledgerInfo] = await Promise.all([
    horizonFetch(`/claimable_balances/${balanceId}`, cfg),
    loadHorizonAccount(arbiterPublicKey, cfg),
    getHorizonLedgerInfo(cfg),
  ]);

  if (balanceRaw.asset !== "native") {
    throw new EscrowError(
      `Arbitration currently supports native XLM escrows only (balance asset: ${balanceRaw.asset})`,
      400
    );
  }

  const claimants = balanceRaw.claimants || [];
  const arbiterClaimant = claimants.find((c) => c.destination === arbiterPublicKey);
  if (!arbiterClaimant) {
    throw new EscrowError(
      `Arbiter account ${arbiterPublicKey} is not an authorized dispute claimant on balance ${balanceId}`,
      403
    );
  }

  const isClientParty =
    balanceRaw.sponsor === clientPub || claimants.some((c) => c.destination === clientPub);
  const isWorkerParty = claimants.some((c) => c.destination === workerPub);
  if (!isClientParty || !isWorkerParty) {
    throw new EscrowError(
      "clientPublicKey and workerPublicKey must match the on-chain claimants/sponsor of the disputed Claimable Balance",
      403
    );
  }

  const arbiterAllowedNow = evaluatePredicateNow(arbiterClaimant.predicate, ledgerInfo.ledgerEpoch);
  if (!arbiterAllowedNow) {
    throw new EscrowError(
      `Arbiter dispute window is closed on Stellar ledger (predicate: ${describePredicate(arbiterClaimant.predicate)})`,
      409
    );
  }

  const totalStroops = Math.round(Number(balanceRaw.amount) * 1e7);
  const workerStroops = Math.round((totalStroops * pct) / 100);
  const clientStroops = totalStroops - workerStroops;
  const workerAmountXlm = (workerStroops / 1e7).toFixed(7);
  const clientAmountXlm = (clientStroops / 1e7).toFixed(7);

  const canonicalVerdict = canonicalizePayload({
    balanceId,
    arbiterPublicKey,
    clientPublicKey: clientPub,
    workerPublicKey: workerPub,
    totalAmountXlm: balanceRaw.amount,
    workerSharePct: pct,
    workerAmountXlm,
    clientAmountXlm,
    verdictReason,
    resolvedAtLedger: ledgerInfo.sequence,
  });
  const verdictSha256 = await sha256Hex(canonicalVerdict);
  const verdictDataKey = `orbit_arb_${balanceId.slice(-12)}`;

  const opCount = 2 + (workerStroops > 0 ? 1 : 0) + (clientStroops > 0 ? 1 : 0);
  const fee = String(Math.max(Number(BASE_FEE) * opCount, ledgerInfo.baseFeeStroops * (opCount + 1)));

  const builder = new TransactionBuilder(arbiterAccount, {
    fee,
    networkPassphrase: cfg.networkPassphrase,
    timebounds: {
      minTime: 0,
      maxTime: ledgerInfo.ledgerEpoch + 180,
    },
  }).addOperation(
    Operation.claimClaimableBalance({
      balanceId,
    })
  );

  const atomicOperations = ["claim_claimable_balance"];
  if (workerStroops > 0) {
    builder.addOperation(
      Operation.payment({
        destination: workerPub,
        asset: Asset.native(),
        amount: workerAmountXlm,
      })
    );
    atomicOperations.push("payment_worker");
  }
  if (clientStroops > 0) {
    builder.addOperation(
      Operation.payment({
        destination: clientPub,
        asset: Asset.native(),
        amount: clientAmountXlm,
      })
    );
    atomicOperations.push("payment_client_refund");
  }

  builder.addOperation(
    Operation.manageData({
      name: verdictDataKey,
      value: verdictSha256,
    })
  );
  atomicOperations.push("manage_data_verdict", "memo_hash");

  const tx = builder.addMemo(Memo.hash(verdictSha256)).build();
  tx.sign(arbiterKeypair);
  const submitted = await submitTransactionXdr(tx.toXDR(), cfg);

  let clientNewBalanceXlm = null;
  let workerNewBalanceXlm = null;
  try {
    const [cRes, wRes] = await Promise.all([
      loadHorizonAccount(clientPub, cfg),
      loadHorizonAccount(workerPub, cfg),
    ]);
    clientNewBalanceXlm = extractNativeXlmBalance(cRes.raw);
    workerNewBalanceXlm = extractNativeXlmBalance(wRes.raw);
  } catch {
    // Non-fatal
  }

  const rulingLabel =
    pct === 0 ? "FULL_CLIENT_CLAWBACK" : pct === 100 ? "FULL_WORKER_RELEASE" : `SPLIT_${pct}_WORKER_${100 - pct}_CLIENT`;

  return {
    status: "DISPUTE_ARBITRATED_ON_CHAIN",
    ruling: rulingLabel,
    network: cfg.network,
    arbitrationTxHash: submitted.hash,
    ledger: Number(submitted.ledger),
    claimableBalanceId: balanceId,
    totalDisputedXlm: balanceRaw.amount,
    workerSharePct: pct,
    workerPayoutXlm: workerAmountXlm,
    clientRefundXlm: clientAmountXlm,
    arbiterPublicKey,
    clientPublicKey: clientPub,
    workerPublicKey: workerPub,
    clientNewBalanceXlm,
    workerNewBalanceXlm,
    verdictDataKey,
    verdictSha256,
    canonicalVerdict,
    atomicOperations,
    stellarExpertTxUrl: `${cfg.explorerBaseUrl}/tx/${submitted.hash}`,
    horizonTxUrl: `${cfg.horizonUrl}/transactions/${submitted.hash}`,
  };
}

/* -------------------------------------------------------------------------- */
/* 9. Stellar x402 (HTTP 402 Payment Required) Agent Challenge & Gate         */
/* -------------------------------------------------------------------------- */

export async function buildX402Challenge({
  destination,
  amountXlm = "25",
  resource = "/api/x402/settle",
  taskSpec = "OrbitEscrow Autonomous Agent Research Deliverable",
  deadlineSeconds = 3600,
  baseUrl = "https://orbit-escrow-stellar.thenthenthen.workers.dev",
  config = DEFAULT_CONFIG,
}) {
  const cfg = resolveConfig(config);
  const dest = assertPublicKey(destination, "destination");
  const formattedAmount = formatXlmAmount(amountXlm);
  const ttl = parseStrictNumber(deadlineSeconds, "deadlineSeconds");
  if (ttl < 10 || ttl > 2592000) {
    throw new EscrowError("deadlineSeconds must be between 10 and 2,592,000 seconds", 400);
  }
  const canonicalTaskSpec = canonicalizePayload(taskSpec);
  const taskHashSha256 = await sha256Hex(canonicalTaskSpec);

  const sep7 = buildSep7EscrowUri({
    destination: dest,
    amountXlm: formattedAmount,
    taskHashSha256,
    message: `OrbitEscrow x402 Quote (${formattedAmount} XLM)`,
    config: cfg,
  });

  const challenge = {
    protocol: "x402-stellar-v1",
    status: 402,
    scheme: "stellar-claimable-balance",
    network: cfg.network,
    networkPassphrase: cfg.networkPassphrase,
    asset: "XLM",
    amountXlm: formattedAmount,
    destination: dest,
    resource,
    deadlineSeconds: Math.floor(ttl),
    taskHashSha256,
    canonicalTaskSpec,
    sep7PayUri: sep7.uri,
    verifyHeader: "X-STELLAR-ESCROW-TX",
    verifyEndpoint: `${baseUrl.replace(/\/+$/, "")}/api/x402/settle`,
    instructions:
      "Lock or settle an on-chain Stellar Testnet Claimable Balance matching amountXlm and taskHashSha256, then retry with header X-STELLAR-ESCROW-TX: <64-hex-tx-hash>.",
  };

  const paymentRequiredHeader = bytesToBase64(new TextEncoder().encode(JSON.stringify(challenge)));
  return {
    challenge,
    headers: {
      "WWW-Authenticate": `x402-stellar network="${cfg.network}", asset="XLM", amount="${formattedAmount}", destination="${dest}"`,
      "X-PAYMENT-REQUIRED": paymentRequiredHeader,
      "X-STELLAR-TASK-SHA256": taskHashSha256,
    },
  };
}

export async function verifyX402Settlement({
  txHash,
  minAmountXlm = null,
  expectedTaskHash = null,
  expectedDestination = null,
  deliverablePayload = null,
  config = DEFAULT_CONFIG,
}) {
  const cfg = resolveConfig(config);
  const txReport = await inspectAndVerifyTransaction(txHash, {
    deliverablePayload,
    expectedTaskHash,
    config: cfg,
  });

  if (!txReport.successful) {
    throw new EscrowError(`Transaction ${txReport.txHash} failed on Stellar ledger #${txReport.ledger}`, 402);
  }

  const dest = expectedDestination ? assertPublicKey(expectedDestination, "expectedDestination") : null;
  const nativeCreateOps = txReport.operations.filter(
    (o) =>
      o.type === "create_claimable_balance" &&
      o.asset === "XLM" &&
      (!dest || (o.claimants || []).some((c) => c.destination === dest))
  );
  const nativePayOps = txReport.operations.filter(
    (o) => o.type === "payment" && o.asset === "XLM" && (!dest || o.to === dest)
  );
  const claimOps = txReport.operations.filter(
    (o) => o.type === "claim_claimable_balance" && (!dest || o.claimant === dest)
  );

  if (nativeCreateOps.length === 0 && claimOps.length === 0 && nativePayOps.length === 0) {
    throw new EscrowError(
      dest
        ? `Stellar transaction ${txReport.txHash} does not contain a native XLM escrow/payment authorizing or crediting ${dest}`
        : "Transaction does not contain a native XLM Stellar escrow or payment operation",
      402
    );
  }

  let verifiedStroops = null;
  if (nativeCreateOps.length > 0) {
    verifiedStroops = nativeCreateOps.reduce((sum, op) => sum + Math.round(Number(op.amount) * 1e7), 0);
  } else if (nativePayOps.length > 0) {
    verifiedStroops = nativePayOps.reduce((sum, op) => sum + Math.round(Number(op.amount) * 1e7), 0);
  }
  const amountVerifiedXlm = verifiedStroops !== null ? (verifiedStroops / 1e7).toFixed(7) : null;

  if (minAmountXlm !== null && minAmountXlm !== undefined && minAmountXlm !== "") {
    const requiredXlm = formatXlmAmount(minAmountXlm);
    const requiredStroops = Math.round(Number(requiredXlm) * 1e7);
    if (verifiedStroops === null) {
      throw new EscrowError(
        "Cannot verify minAmountXlm from a claim-only transaction; supply the escrow creation or native XLM payment txHash",
        402
      );
    }
    if (verifiedStroops < requiredStroops) {
      throw new EscrowError(
        `Insufficient escrow funding: on-chain amount ${amountVerifiedXlm} XLM is below x402 quote ${requiredXlm} XLM`,
        402
      );
    }
  }

  if ((expectedTaskHash || (deliverablePayload !== null && deliverablePayload !== undefined && deliverablePayload !== "")) && (!txReport.verification || !txReport.verification.verified)) {
    throw new EscrowError(
      expectedTaskHash
        ? `On-chain Memo.hash (${txReport.memoHashHex || "none"}) did not match expected x402 task commitment ${expectedTaskHash}`
        : "On-chain settlement receipt did not match supplied deliverablePayload SHA-256",
      402
    );
  }

  const attestationPayload = {
    protocol: "x402-stellar-v1",
    txHash: txReport.txHash,
    ledger: txReport.ledger,
    network: cfg.network,
    memoHashHex: txReport.memoHashHex,
    amountVerifiedXlm,
    settlementMode: claimOps.length > 0 ? "CLAIM_SETTLED" : nativeCreateOps.length > 0 ? "ESCROW_LOCKED" : "DIRECT_PAYMENT",
  };
  const attestationSha256 = await sha256Hex(attestationPayload);

  return {
    unlocked: true,
    httpStatus: 200,
    protocol: "x402-stellar-v1",
    network: cfg.network,
    txHash: txReport.txHash,
    ledger: txReport.ledger,
    createdAt: txReport.createdAt,
    settlementMode: attestationPayload.settlementMode,
    amountVerifiedXlm,
    memoHashHex: txReport.memoHashHex,
    orbitReceiptsAnchored: txReport.orbitReceiptsAnchored,
    verification: txReport.verification,
    attestationSha256,
    stellarExpertTxUrl: txReport.stellarExpertTxUrl,
    horizonTxUrl: txReport.horizonTxUrl,
  };
}

/* -------------------------------------------------------------------------- */
/* 10. Full Live Horizon Escrow Lifecycle Audit                               */
/* -------------------------------------------------------------------------- */

export async function auditEscrowLifecycle({
  createTxHash = null,
  settlementTxHash = null,
  claimableBalanceId = null,
  deliverablePayload = null,
  expectedTaskHash = null,
  config = DEFAULT_CONFIG,
}) {
  const cfg = resolveConfig(config);
  if (!createTxHash && !settlementTxHash && !claimableBalanceId) {
    throw new EscrowError(
      "Provide at least one of createTxHash, settlementTxHash, or claimableBalanceId to audit an escrow lifecycle",
      400
    );
  }

  const [createTx, settlementTx, balanceState] = await Promise.all([
    createTxHash
      ? inspectAndVerifyTransaction(createTxHash, { expectedTaskHash, config: cfg })
      : Promise.resolve(null),
    settlementTxHash
      ? inspectAndVerifyTransaction(settlementTxHash, { deliverablePayload, config: cfg })
      : Promise.resolve(null),
    claimableBalanceId
      ? inspectClaimableBalance(claimableBalanceId, cfg)
      : Promise.resolve(null),
  ]);

  const hasArbitration = Boolean(
    settlementTx?.orbitReceiptsAnchored?.some((r) => r.kind === "arbitration_verdict")
  );
  const hasDeliverableReceipt = Boolean(
    settlementTx?.orbitReceiptsAnchored?.some((r) => r.kind === "deliverable_receipt")
  );
  const isRefundMemo = Boolean(
    settlementTx?.memoType === "text" && typeof settlementTx?.memo === "string" && settlementTx.memo.startsWith("orbit_rfnd:")
  );
  const createdBalances = (createTx?.operations || []).filter((o) => o.type === "create_claimable_balance");

  let lifecycleState = "INSPECTED";
  let stateMachinePath = ["CREATED"];
  if (createTx?.successful) {
    stateMachinePath.push("FUNDED");
    lifecycleState = "FUNDED";
  }
  if (settlementTx?.successful) {
    if (hasArbitration) {
      stateMachinePath.push("DISPUTED", "ARBITRATED");
      lifecycleState = "DISPUTED_AND_ARBITRATED";
    } else if (hasDeliverableReceipt) {
      stateMachinePath.push("MILESTONE_VERIFIED", "RELEASED");
      lifecycleState = "RELEASED_WITH_RECEIPT";
    } else if (isRefundMemo) {
      stateMachinePath.push("EXPIRED", "REFUNDED");
      lifecycleState = "EXPIRED_AND_REFUNDED";
    } else {
      stateMachinePath.push("SETTLED");
      lifecycleState = "SETTLED";
    }
  } else if (settlementTx && !settlementTx.successful) {
    stateMachinePath.push("SETTLEMENT_FAILED");
    lifecycleState = "SETTLEMENT_TX_FAILED";
  } else if (balanceState?.status === "UNCLAIMED") {
    lifecycleState = "ACTIVE_UNCLAIMED";
  } else if (balanceState?.status === "CLAIMED_OR_NOT_FOUND") {
    lifecycleState = "CONSUMED_ON_CHAIN";
  }

  const totalFeeStroops =
    Number(createTx?.feeChargedStroops || 0) + Number(settlementTx?.feeChargedStroops || 0);
  const ledgerDelta =
    createTx && settlementTx ? Number(settlementTx.ledger) - Number(createTx.ledger) : null;
  const elapsedSeconds =
    createTx?.createdAt && settlementTx?.createdAt
      ? Math.max(0, Math.round((Date.parse(settlementTx.createdAt) - Date.parse(createTx.createdAt)) / 1000))
      : null;
  const createdTotalStroops = createdBalances.reduce((acc, op) => acc + Math.round(Number(op.amount || 0) * 1e7), 0);

  return {
    type: "escrow_lifecycle_audit",
    network: cfg.network,
    lifecycleState,
    stateMachinePath,
    milestoneCountInCreateTx: createdBalances.length || null,
    totalEscrowedXlm: createdBalances.length
      ? (createdTotalStroops / 1e7).toFixed(7)
      : balanceState?.amountXlm || null,
    fees: {
      totalStroops: totalFeeStroops,
      totalXlm: (totalFeeStroops / 1e7).toFixed(7),
    },
    timing: {
      createLedger: createTx?.ledger ?? null,
      settlementLedger: settlementTx?.ledger ?? null,
      ledgerDelta,
      chronologyValid: ledgerDelta === null ? null : ledgerDelta >= 0,
      elapsedSeconds,
    },
    cryptographicChecks: {
      createTxConfirmed: createTx ? Boolean(createTx.successful) : null,
      settlementTxConfirmed: settlementTx ? Boolean(settlementTx.successful) : null,
      taskCommitmentHash: createTx?.memoHashHex ?? null,
      taskCommitmentVerified: createTx?.verification?.verified ?? null,
      settlementMemoHash: settlementTx?.memoHashHex ?? null,
      receiptsAnchored: settlementTx?.orbitReceiptsAnchored ?? [],
      deliverableVerified: settlementTx?.verification?.verified ?? null,
      balanceStatus: balanceState?.status ?? null,
    },
    links: {
      createStellarExpertUrl: createTx?.stellarExpertTxUrl ?? null,
      settlementStellarExpertUrl: settlementTx?.stellarExpertTxUrl ?? null,
      horizonBalanceUrl: balanceState?.horizonBalanceUrl ?? null,
    },
  };
}
