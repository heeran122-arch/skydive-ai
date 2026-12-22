import { describe, expect, it } from "vitest";
import {
  ApprovalGate,
  createPendingApproval,
  decideApproval,
  snapshotProposal,
  type ActionProposal
} from "../src/safety/approval";

const proposal: ActionProposal = {
  id: "action-001",
  kind: "send",
  title: "Send a message",
  target: "Alex in Example Chat",
  summary: "Send the exact message shown below.",
  payload: { recipient: "Alex", message: "I'll be there at 3." }
};

describe("approval policy", () => {
  it("requires an explicit approval before issuing a receipt", () => {
    const pending = createPendingApproval(proposal, 1_000);
    expect(pending.status).toBe("pending");
    const denied = decideApproval(pending, "deny", 1_100);
    expect(denied.receipt).toBeNull();
    expect(denied.pending.status).toBe("denied");
  });

  it("issues a receipt only for an unexpired, unchanged proposal", () => {
    const pending = createPendingApproval(proposal, 1_000);
    const result = decideApproval(pending, "approve", 1_100);
    expect(result.receipt).not.toBeNull();
    expect(result.pending.status).toBe("approved");
  });

  it("expires approval requests after the review window", () => {
    const pending = createPendingApproval(proposal, 1_000);
    const result = decideApproval(pending, "approve", 121_000);
    expect(result.receipt).toBeNull();
    expect(result.pending.status).toBe("expired");
  });

  it("rejects a receipt if recipient or message changes", () => {
    const pending = createPendingApproval(proposal, 1_000);
    const { receipt } = decideApproval(pending, "approve", 1_100);
    const gate = new ApprovalGate();
    const changed = {
      ...proposal,
      payload: { recipient: "Someone else", message: "Different message" }
    };
    expect(receipt).not.toBeNull();
    expect(gate.authorize(changed, receipt!, 1_200)).toBe(false);
  });

  it("allows a valid receipt once, never twice", () => {
    const pending = createPendingApproval(proposal, 1_000);
    const { receipt } = decideApproval(pending, "approve", 1_100);
    const gate = new ApprovalGate();
    expect(receipt).not.toBeNull();
    expect(gate.authorize(proposal, receipt!, 1_200)).toBe(true);
    expect(gate.authorize(proposal, receipt!, 1_300)).toBe(false);
  });

  it("does not authorize after the receipt expires", () => {
    const pending = createPendingApproval(proposal, 1_000);
    const { receipt } = decideApproval(pending, "approve", 1_100);
    const gate = new ApprovalGate();
    expect(receipt).not.toBeNull();
    expect(gate.authorize(proposal, receipt!, 121_000)).toBe(false);
  });

  it("rejects non-finite numbers in action details", () => {
    const malformed = {
      ...proposal,
      payload: { amount: Number.POSITIVE_INFINITY }
    } as unknown as ActionProposal;
    expect(() => createPendingApproval(malformed, 1_000)).toThrow(
      "not a safe JSON value"
    );
  });

  it("rejects incomplete proposals before they can be reviewed", () => {
    const malformed = { ...proposal, title: " " };
    expect(() => createPendingApproval(malformed, 1_000)).toThrow(
      "clear title"
    );
  });

  it("creates the same snapshot regardless of object key order", () => {
    const reordered = {
      ...proposal,
      payload: { message: "I'll be there at 3.", recipient: "Alex" }
    };
    expect(snapshotProposal(reordered)).toBe(snapshotProposal(proposal));
  });

  it("rejects forged receipts with an approval window longer than allowed", () => {
    const pending = createPendingApproval(proposal, 1_000);
    const { receipt } = decideApproval(pending, "approve", 1_100);
    const gate = new ApprovalGate();
    expect(receipt).not.toBeNull();
    expect(gate.authorize(proposal, {
      ...receipt!,
      expiresAt: receipt!.approvedAt + 10 * 60 * 1000
    }, 1_200)).toBe(false);
  });
});
