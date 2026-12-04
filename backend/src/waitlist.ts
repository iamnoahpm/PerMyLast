// Website waitlist sign-ups. No sign-in; capped per visitor, and the answer never says whether an address was already listed.
import { config } from "../config.ts";
import { normalizeEmail } from "./emailAuth.ts";
import type { Env } from "./env.ts";

export type WaitlistResult = { ok: true } | { ok: false; reason: "bad_request" | "too_many" };

async function hashIp(ip: string, salt: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${ip}`));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function joinWaitlist(env: Env, body: Record<string, unknown> | null, ip: string, now: number): Promise<WaitlistResult> {
  // "website" is a field people never see; only bots fill it in. Pretend it worked.
  if (typeof body?.website === "string" && body.website) return { ok: true };
  const email = normalizeEmail(body?.email);
  if (!email) return { ok: false, reason: "bad_request" };
  const lang = body?.lang === "vi" ? "vi" : "en";
  const ipHash = await hashIp(ip, env.JWT_SECRET);
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM waitlist WHERE ip_hash = ? AND created_at > ?")
    .bind(ipHash, now - 3_600_000).first<{ n: number }>();
  if ((recent?.n ?? 0) >= config.WAITLIST_PER_IP_PER_HOUR) return { ok: false, reason: "too_many" };
  await env.DB.prepare("INSERT INTO waitlist (email, lang, ip_hash, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING")
    .bind(email, lang, ipHash, now).run();
  return { ok: true };
}
