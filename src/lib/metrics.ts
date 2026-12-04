import { metric } from "@vercel/functions";

// Narrow wrapper: routes stay out of @vercel/functions and attribute values
// are coerced to strings (the installed signature expects Record<string,string>).
// metric() is a no-op outside Vercel.
function toAttrs(a: Record<string, string | number | boolean>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of Object.keys(a)) out[k] = String(a[k]);
  return out;
}

export function m(
  name: string,
  value: number,
  attributes: Record<string, string | number | boolean> = {},
) {
  try {
    metric(name, value, toAttrs(attributes));
  } catch {
    // Older @vercel/functions pre-3.9 lacked metric(). Fail silent.
  }
}

export function duration(
  name: string,
  startedAt: number,
  attributes: Record<string, string | number | boolean> = {},
) {
  m(name, Math.round(performance.now() - startedAt), { ...attributes, unit: "ms" });
}
