import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference, type FunctionReference } from "convex/server";
import { getConvexUrl } from "@/lib/config";

function createClient() {
  return new ConvexHttpClient(getConvexUrl(), {
    logger: false,
  });
}

export async function runConvexQuery<Args extends Record<string, unknown>, Result>(
  functionName: string,
  args: Args
) {
  const client = createClient();
  const reference = makeFunctionReference<"query", Args, Result>(functionName);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return client.query(reference, args as any);
}

export async function runConvexMutation<Args extends Record<string, unknown>, Result>(
  functionName: string,
  args: Args
) {
  const client = createClient();
  const reference = makeFunctionReference<"mutation", Args, Result>(functionName);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return client.mutation(reference as FunctionReference<"mutation", "public", Args, Result>, args as any);
}
