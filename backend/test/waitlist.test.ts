import { describe, expect, it } from "vitest";
import { config } from "../config.ts";
import { handleRequest } from "../src/app.ts";
import type { Deps } from "../src/env.ts";
import { testEnv } from "./helpers.ts";

const now = Date.now();
const deps: Deps = { now: () => now, sendEmail: async () => {}, fetch: (async () => new Response("no")) as typeof fetch };

function post(body: unknown, ip = "1.1.1.1", origin = "https://permylast.app") {
  return handleRequest(new Request("https://api.test/v1/waitlist", { method: "POST", body: JSON.stringify(body), headers: { "cf-connecting-ip": ip, origin } }), testEnv, deps);
}
const count = (email: string) => testEnv.DB.prepare("SELECT COUNT(*) AS n FROM waitlist WHERE email = ?").bind(email).first<{ n: number }>().then((r) => r?.n);

describe("POST /v1/waitlist", () => {
  it("stores an address once and answers the same the second time", async () => {
    expect((await post({ email: "A@Example.com", lang: "vi" })).status).toBe(200);
    expect((await post({ email: "a@example.com" })).status).toBe(200);
    expect(await count("a@example.com")).toBe(1);
  });

  it("rejects a bad address and ignores bots", async () => {
    expect((await post({ email: "nope" })).status).toBe(400);
    expect((await post({ email: "bot@example.com", website: "x" })).status).toBe(200);
    expect(await count("bot@example.com")).toBe(0);
  });

  it("caps sign-ups from one IP", async () => {
    for (let n = 0; n < config.WAITLIST_PER_IP_PER_HOUR; n++) expect((await post({ email: `c${n}@example.com` }, "2.2.2.2")).status).toBe(200);
    expect((await post({ email: "over@example.com" }, "2.2.2.2")).status).toBe(429);
  });

  it("allows only our website from a browser", async () => {
    const pre = await handleRequest(new Request("https://api.test/v1/waitlist", { method: "OPTIONS", headers: { origin: "https://permylast.app" } }), testEnv, deps);
    expect(pre.status).toBe(204);
    expect(pre.headers.get("access-control-allow-origin")).toBe("https://permylast.app");
    expect((await post({ email: "d@example.com" }, "3.3.3.3", "https://evil.example")).headers.get("access-control-allow-origin")).toBeNull();
  });
});
