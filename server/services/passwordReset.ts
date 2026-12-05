import crypto from "crypto";
import type { Request } from "express";
import { and, desc, eq, gt, isNull, ne } from "drizzle-orm";
import { passwordResetTokens, sessions } from "../db/schema.js";
import { config } from "../config.js";

export const MAX_RESET_ATTEMPTS = 5;
export const MEMBER_RESET_EXPIRY_MINUTES = 30;
export const ADMIN_RESET_EXPIRY_MINUTES = 24 * 60; // 24 hours

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

/**
 * Resolves the canonical public frontend URL (e.g. https://amtmpng.com) for reset links.
 */
export function resolveAppBaseUrl(req: Request): string {
  if (config.appBaseUrl) {
    return config.appBaseUrl;
  }
  const originHeader = req.headers.origin;
  if (typeof originHeader === "string" && /^https?:\/\//i.test(originHeader)) {
    return originHeader.replace(/\/+$/, "");
  }
  const forwardedProto = (req.headers["x-forwarded-proto"] as string)?.split(",")[0]?.trim();
  const proto = forwardedProto || req.protocol || "https";
  const host = (req.headers["x-forwarded-host"] as string)?.split(",")[0]?.trim() || req.get("host");
  if (host) {
    return `${proto}://${host}`.replace(/\/+$/, "");
  }
  return config.corsOrigin.replace(/\/+$/, "");
}

/**
 * Generates a secure 32-byte URL token and a 6-digit numeric reset code, invalidates
 * previous unused reset tokens for this account, and persists only SHA-256 hashes.
 */
export async function createPasswordResetToken(
  db: any,
  memberAccountId: number,
  createdBy: "member" | "admin",
  expiresMinutes: number
): Promise<{ rawToken: string; rawCode: string; expiresAt: Date }> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const rawCode = String(crypto.randomInt(100000, 1000000));
  const expiresAt = new Date(Date.now() + expiresMinutes * 60 * 1000);

  // Invalidate any previous unused tokens for this member account
  await db
    .update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(passwordResetTokens.memberAccountId, memberAccountId),
        isNull(passwordResetTokens.usedAt)
      )
    );

  await db.insert(passwordResetTokens).values({
    memberAccountId,
    tokenHash: sha256Hex(rawToken),
    codeHash: sha256Hex(rawCode),
    expiresAt,
    usedAt: null,
    attempts: 0,
    createdBy,
    createdAt: new Date(),
  });

  return { rawToken, rawCode, expiresAt };
}

/**
 * Generates a readable, secure temporary password (e.g., AMTMP-482916) for admin-assisted recovery.
 */
export function generateTemporaryPassword(): string {
  const digits = crypto.randomInt(100000, 1000000);
  return `AMTMP-${digits}`;
}

/**
 * Revokes all active sessions for a member account (optionally preserving the current session).
 */
export async function revokeMemberSessions(
  db: any,
  memberAccountId: number,
  exceptSessionId?: string | null
): Promise<void> {
  if (exceptSessionId) {
    await db
      .delete(sessions)
      .where(
        and(
          eq(sessions.userType, "member_account"),
          eq(sessions.userId, memberAccountId),
          ne(sessions.id, exceptSessionId)
        )
      );
  } else {
    await db
      .delete(sessions)
      .where(
        and(
          eq(sessions.userType, "member_account"),
          eq(sessions.userId, memberAccountId)
        )
      );
  }
}

/**
 * Finds the active (unused, unexpired) reset token row for a given member account.
 */
export async function findLatestActiveResetToken(db: any, memberAccountId: number) {
  const rows = await db
    .select()
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.memberAccountId, memberAccountId),
        isNull(passwordResetTokens.usedAt),
        gt(passwordResetTokens.expiresAt, new Date())
      )
    )
    .orderBy(desc(passwordResetTokens.createdAt))
    .limit(1);

  return rows && rows.length > 0 ? rows[0] : null;
}
