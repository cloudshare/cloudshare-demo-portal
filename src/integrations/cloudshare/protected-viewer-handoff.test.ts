import { describe, expect, it, vi } from "vitest";
import { createProtectedViewerHandoff } from "./protected-viewer-handoff";

const identity = {
  customerId: "customer-1", candidateId: "candidate-1",
  participantId: "participant-1", environmentId: "environment-1",
};
const loginUrl = "https://synthetic.example/sponsored/SECRET-SENTINEL";
const destination = "https://viewer.synthetic.example/environment";

describe("protected Viewer handoff contract (synthetic only)", () => {
  it("keeps the reusable credential inside the provider callback and returns only the agreed destination", async () => {
    const provider = vi.fn(async () => ({ identity, destination }));
    const handoff = createProtectedViewerHandoff({ provider, destination });
    const result = await handoff({ identity, loginUrl });
    expect(provider).toHaveBeenCalledExactlyOnceWith({ identity, loginUrl });
    expect(result).toEqual({ destination });
    expect(JSON.stringify(result)).not.toContain("SECRET-SENTINEL");
  });

  it.each(["invalid-SECRET-SENTINEL", "http://viewer.synthetic.example/environment", destination + "?secret=SENTINEL"])("rejects invalid configured destinations safely", (invalid) => {
    expect(() => createProtectedViewerHandoff({ provider: async () => null, destination: invalid })).toThrow(/^Protected Viewer destination is invalid\.$/);
  });

  it.each([
    null,
    { identity, destination: loginUrl },
    { identity, destination: destination + "/SECRET-SENTINEL" },
    { identity, destination: destination + "?token=SECRET-SENTINEL" },
    { identity: { ...identity, candidateId: "other" }, destination },
    { identity: { ...identity, customerId: "other" }, destination },
    { identity: { ...identity, participantId: "other" }, destination },
    { identity: { ...identity, environmentId: "other" }, destination },
  ])("rejects unexpected responses without returning upstream content", async (response) => {
    const handoff = createProtectedViewerHandoff({ provider: async () => response, destination });
    await expect(handoff({ identity, loginUrl })).rejects.toThrow(/^Protected Viewer handoff failed\.$/);
  });

  it.each(["timeout", "expired", "rejected"])("does not relay or retry a provider %s failure", async (reason) => {
    const provider = vi.fn(async () => { throw new Error(reason + loginUrl); });
    const handoff = createProtectedViewerHandoff({ provider, destination });
    await expect(handoff({ identity, loginUrl })).rejects.toThrow(/^Protected Viewer handoff failed\.$/);
    expect(provider).toHaveBeenCalledTimes(1);
  });
});
