export type ConsequentialActionKind = "delete" | "send" | "purchase" | "submit";

export type ActionProposal = {
  id: string;
  kind: ConsequentialActionKind;
  title: string;
  target: string;
  summary: string;
  /** Exact, user-visible action data. Do not put secrets here. */
  payload: Readonly<Record<string, string | number | boolean | null>>;
};

export type PendingApproval = {
  proposal: ActionProposal;
  /** Canonical snapshot binds approval to the exact action reviewed. */
  snapshot: string;
  createdAt: number;
  expiresAt: number;
  status: "pending" | "approved" | "denied" | "expired";
};

export type ApprovalReceipt = {
  proposalId: string;
  snapshot: string;
  approvedAt: number;
  expiresAt: number;
};

const APPROVAL_WINDOW_MS = 2 * 60 * 1000;
const ACTION_KINDS = new Set<ConsequentialActionKind>([
  "delete", "send", "purchase", "submit"
]);

function stableValue(value: unknown): string {
  if (value === undefined) return '"[undefined]"';
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "null";
  }
  if (Array.isArray(value)) return `[${value.map(stableValue).join(",")}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).sort().map((key) =>
    `${JSON.stringify(key)}:${stableValue(record[key])}`
  ).join(",")}}`;
}

function validateProposal(proposal: ActionProposal): void {
  if (!proposal || typeof proposal !== "object") {
    throw new Error("An action proposal is required.");
  }
  for (const [field, value] of Object.entries({
    id: proposal.id,
    title: proposal.title,
    target: proposal.target,
    summary: proposal.summary
  })) {
    if (typeof value !== "string" || !value.trim()) {
      throw new Error(`An action needs a clear ${field}.`);
    }
  }
  if (!ACTION_KINDS.has(proposal.kind)) {
    throw new Error("This action kind is not supported by the approval policy.");
  }
  if (!proposal.payload || typeof proposal.payload !== "object" || Array.isArray(proposal.payload)) {
    throw new Error("Action details must be a plain key-value object.");
  }
  for (const [key, value] of Object.entries(proposal.payload)) {
    if (!key.trim()) throw new Error("Action detail keys cannot be empty.");
    const valid = value === null || typeof value === "string" ||
      typeof value === "boolean" ||
      (typeof value === "number" && Number.isFinite(value));
    if (!valid) throw new Error(`Action detail "${key}" is not a safe JSON value.`);
  }
}

/** A deterministic representation of every field the user is approving. */
export function snapshotProposal(proposal: ActionProposal): string {
  validateProposal(proposal);
  return stableValue({
    id: proposal.id,
    kind: proposal.kind,
    title: proposal.title,
    target: proposal.target,
    summary: proposal.summary,
    payload: proposal.payload
  });
}

export function createPendingApproval(
  proposal: ActionProposal,
  now = Date.now()
): PendingApproval {
  const snapshot = snapshotProposal(proposal);
  if (!Number.isFinite(now)) throw new Error("Approval time must be finite.");

  return {
    proposal: structuredClone(proposal),
    snapshot,
    createdAt: now,
    expiresAt: now + APPROVAL_WINDOW_MS,
    status: "pending"
  };
}

/**
 * Records the user's explicit decision. This function does not execute anything.
 * The native action executor must independently validate the receipt.
 */
export function decideApproval(
  pending: PendingApproval,
  decision: "approve" | "deny",
  now = Date.now()
): { pending: PendingApproval; receipt: ApprovalReceipt | null } {
  if (pending.status !== "pending") {
    throw new Error("This approval request is no longer pending.");
  }
  if (!Number.isFinite(now)) throw new Error("Approval time must be finite.");
  if (now >= pending.expiresAt) {
    return {
      pending: { ...pending, status: "expired" },
      receipt: null
    };
  }
  if (snapshotProposal(pending.proposal) !== pending.snapshot) {
    throw new Error("The action changed after it was presented for review.");
  }
  if (decision === "deny") {
    return { pending: { ...pending, status: "denied" }, receipt: null };
  }

  return {
    pending: { ...pending, status: "approved" },
    receipt: {
      proposalId: pending.proposal.id,
      snapshot: pending.snapshot,
      approvedAt: now,
      expiresAt: pending.expiresAt
    }
  };
}

/**
 * Final guard for a future native executor. A receipt is single-use in this
 * in-memory prototype. Production must move this check into the native host,
 * persist nonce consumption there, and never trust a renderer-only decision.
 */
export class ApprovalGate {
  private readonly consumed = new Set<string>();

  authorize(proposal: ActionProposal, receipt: ApprovalReceipt, now = Date.now()): boolean {
    try {
      if (!Number.isFinite(now) || !Number.isFinite(receipt.approvedAt) ||
          !Number.isFinite(receipt.expiresAt)) return false;
      const currentSnapshot = snapshotProposal(proposal);
      if (receipt.proposalId !== proposal.id) return false;
      if (receipt.snapshot !== currentSnapshot) return false;
      if (now >= receipt.expiresAt || receipt.approvedAt > now) return false;
      if (receipt.expiresAt - receipt.approvedAt > APPROVAL_WINDOW_MS) return false;
      if (this.consumed.has(receipt.snapshot)) return false;
      this.consumed.add(receipt.snapshot);
      return true;
    } catch {
      return false;
    }
  }
}
