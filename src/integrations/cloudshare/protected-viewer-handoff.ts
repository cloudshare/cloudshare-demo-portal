import { z } from "zod";

const identitySchema = z.object({
  customerId: z.string().min(1),
  candidateId: z.string().min(1),
  participantId: z.string().min(1),
  environmentId: z.string().min(1),
});
export type ViewerHandoffIdentity = z.infer<typeof identitySchema>;
export interface ProtectedViewerHandoffInput {
  readonly identity: ViewerHandoffIdentity;
  /** Server-only reusable credential. Never return it from this module. */
  readonly loginUrl: string;
}

/**
 * Defensive portal contract, exercised with synthetic providers only. No live
 * CloudShare adapter exists until SUP-5477 establishes a supported handoff and
 * independent first-redemption binding. Matching identity fields is correlation,
 * NOT evidence of authentication or first-use protection.
 *
 * A future provider implementation must retain protected diagnostics internally
 * and establish the intended session before returning. Never relay tokens,
 * cookies, HTML, raw headers or arbitrary provider destinations through this seam.
 */
export function createProtectedViewerHandoff(options: {
  readonly provider: (input: ProtectedViewerHandoffInput) => Promise<unknown>;
  /** Exact non-secret final Viewer destination from the accepted contract. */
  readonly destination: string;
}): (input: ProtectedViewerHandoffInput) => Promise<{ readonly destination: string }> {
  try {
    const destination = new URL(options.destination);
    if (destination.protocol !== "https:" || destination.username || destination.password || destination.search || destination.hash) throw new Error("Invalid destination");
  } catch {
    throw new Error("Protected Viewer destination is invalid.");
  }
  return async (input) => {
    try {
      const identity = identitySchema.parse(input.identity);
      const result = z.object({ identity: identitySchema, destination: z.literal(options.destination) }).parse(
        await options.provider({ identity, loginUrl: input.loginUrl }),
      );
      for (const key of Object.keys(identity) as Array<keyof ViewerHandoffIdentity>) {
        if (result.identity[key] !== identity[key]) throw new Error("Mismatched identity");
      }
      return { destination: options.destination };
    } catch {
      // No upstream cause/context: errors can echo credentials. No blind retry.
      throw new Error("Protected Viewer handoff failed.");
    }
  };
}
