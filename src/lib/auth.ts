import { timingSafeEqual } from "node:crypto";

/** Server only: checks the x-slens-passcode header against APP_PASSCODE. */
export function authorized(req: Request): boolean {
  const want = process.env.APP_PASSCODE ?? "";
  const got = req.headers.get("x-slens-passcode") ?? "";
  if (want.length < 6 || got.length === 0) return false;
  const a = Buffer.from(want);
  const b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}
