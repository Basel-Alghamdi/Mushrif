import { isIP } from "node:net";
import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { createClient } from "@supabase/supabase-js";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { sql } from "./db.js";
import { env } from "./env.js";
import { fail, forbidden } from "./errors.js";

export type ChangeSource = "web" | "mobile" | "ingest" | "agent" | "system";
export type Actor = {
  id: string;
  role: "head" | "member";
  districtId: string;
  name: string;
  email: string;
  phone: string;
  title: string;
  clusterId: string | null;
  clusterLabel: string;
  /** مسؤول النظام: manages the platform's identity. Says nothing about members' files. */
  platformAdmin: boolean;
};
export type AppEnv = { Variables: { actor: Actor; source: ChangeSource; ip: string | null } };

export const supabaseAdmin = createClient(env.supabaseUrl, env.supabaseSecretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const issuer = `${env.supabaseUrl}/auth/v1`;
// The signing keys change rarely; a token with an unknown key still makes jose fetch them again.
const jwks = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`), { cacheMaxAge: 12 * 60 * 60_000 });
const legacySecret = env.supabaseJwtSecret ? new TextEncoder().encode(env.supabaseJwtSecret) : null;

/** Fetches the signing keys before the first request needs them (index.ts). A legacy secret needs none. */
export const warmJwks = () => (legacySecret ? Promise.resolve() : jwks.reload());

/** Verifies a Supabase access token and returns the user id (`sub`) and when the token was issued (seconds). */
export async function verifyAccessToken(token: string) {
  const options = { issuer, audience: "authenticated" };
  const { payload } = legacySecret ? await jwtVerify(token, legacySecret, options) : await jwtVerify(token, jwks, options);
  if (!payload.sub) throw new Error("TOKEN_WITHOUT_SUBJECT");
  return { userId: payload.sub, issuedAt: typeof payload.iat === "number" ? payload.iat : 0 };
}

type ActorRow = Actor & { activatedAt: Date | null; sessionsValidAfter: Date | null; deletedAt: Date | null };

// Every request needs its actor, and the database is a round trip away: rows are kept in this process for a short
// while. Changes that authenticate() checks (delete, password reset, activation, contact details) call forgetActor.
const ACTOR_TTL_MS = 30_000;
const actors = new Map<string, { row: ActorRow; expires: number }>();
let forgets = 0;

/** Drops a cached actor. Call after the change is committed, so the next request reads it. */
export function forgetActor(userId: string) {
  actors.delete(userId);
  forgets += 1;
}

export async function loadActor(userId: string): Promise<ActorRow | null> {
  const cached = actors.get(userId);
  if (cached && cached.expires > Date.now()) return cached.row;
  const started = forgets;
  const [row] = await sql`
    select p.id, p.role, p.district_id, p.name, p.email, p.phone, p.title, p.activated_at, p.sessions_valid_after, p.deleted_at, p.platform_admin,
      c.id as cluster_id, coalesce(c.label, '') as cluster_label
    from profiles p left join clusters c on c.member_id = p.id
    where p.id = ${userId}`;
  if (!row) return null;
  // A read that overlapped a forgetActor may predate that change: it serves this request but is not kept.
  if (forgets === started) actors.set(userId, { row: row as ActorRow, expires: Date.now() + ACTOR_TTL_MS });
  return row as ActorRow;
}

export const authenticate = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  let verified: { userId: string; issuedAt: number } | null = null;
  if (token) {
    try { verified = await verifyAccessToken(token); } catch { verified = null; }
  }
  if (!verified) return c.json(fail("UNAUTHENTICATED", "انتهت الجلسة أو لم يتم تسجيل الدخول"), 401);
  const row = await loadActor(verified.userId);
  if (!row) return c.json(fail("NO_PROFILE", "هذا الحساب غير مرتبط بمنصة رَصد"), 403);
  // رئيسة النطاق removed this account: it is signed out everywhere and can do nothing.
  if (row.deletedAt) return c.json(fail("UNAUTHENTICATED", "هذا الحساب لم يعد في رَصد"), 401);
  // A password reset ends every session that started before it.
  if (row.sessionsValidAfter && verified.issuedAt < Math.floor(row.sessionsValidAfter.getTime() / 1000)) {
    return c.json(fail("UNAUTHENTICATED", "انتهت الجلسة — سجّلي الدخول مرة أخرى"), 401);
  }
  // Signing in proves she has a password (first sign-in, an invitation or the recovery link), so the account is no longer claimable.
  if (!row.activatedAt) {
    await sql`update profiles set activated_at = now(), activation_expires_at = null where id = ${row.id} and activated_at is null`;
    forgetActor(row.id);
  }
  const { activatedAt: _activated, sessionsValidAfter: _sessions, deletedAt: _deleted, ...actor } = row;
  c.set("actor", actor);
  c.set("source", c.req.header("x-rasd-source") === "mobile" ? "mobile" : "web");
  const forwarded = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  c.set("ip", isIP(forwarded) ? forwarded : null);
  await next();
});

export type MemberActor = Actor & { role: "member"; clusterId: string };

export function requireMember(c: Context<AppEnv>): MemberActor {
  const actor = c.get("actor");
  if (actor.role !== "member" || !actor.clusterId) throw forbidden("هذه العملية متاحة لعضوة الفريق على ملفها فقط");
  return actor as MemberActor;
}

/** The head's or her deputy's account that also manages the platform's identity (مسؤول النظام). */
export function requireAdmin(c: Context<AppEnv>): Actor {
  const actor = requireHead(c);
  if (!actor.platformAdmin) throw forbidden("هذه العملية متاحة لمسؤول النظام فقط");
  return actor;
}

export function requireHead(c: Context<AppEnv>): Actor {
  const actor = c.get("actor");
  if (actor.role !== "head") throw forbidden("هذه العملية متاحة لرئيسة النطاق فقط");
  return actor;
}
