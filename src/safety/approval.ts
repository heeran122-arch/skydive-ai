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

function stableValue(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableValue).join(",")}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableValue(record[key])}`).join(",")}}`;
}

/** A deterministic representation of every field the user is approving. */
export function snapshotProposal(proposal: ActionProposal): string {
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
  if (!proposal.id.trim() || !proposal.target.trim() || !proposal.summary.trim()) {
    throw new Error("An action needs an ID, target, and clear summary.");
  }

  return {
    proposal: structuredClone(proposal),
    snapshot: snapshotProposal(proposal),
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
    const currentSnapshot = snapshotProposal(proposal);
    if (receipt.proposalId !== proposal.id) return false;
    if (receipt.snapshot !== currentSnapshot) return false;
    if (now >= receipt.expiresAt || receipt.approvedAt > now) return false;
    if (this.consumed.has(receipt.snapshot)) return false;
    this.consumed.add(receipt.snapshot);
    return true;
  }
}
