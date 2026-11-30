import { identityKey, usage } from "@/lib/usage";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const key = identityKey(req);
  const t = await usage.today(key);
  return Response.json({ ...t, scope: key.split(":")[0], window: "day" });
}
