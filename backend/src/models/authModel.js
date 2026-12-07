import { db } from "../config/pgpConnection.js";

export function createRefreshSession({ userId, familyId, tokenHash, expiresAt }) {
  return db.none(
    `INSERT INTO auth_refresh_tokens (user_id, family_id, token_hash, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [userId, familyId, tokenHash, expiresAt],
  );
}

export function rotateRefreshSession({ tokenHash, nextTokenHash, expiresAt }) {
  return db.tx(async (transaction) => {
    const current = await transaction.oneOrNone(
      `SELECT id, user_id, family_id, expires_at, revoked_at
       FROM auth_refresh_tokens
       WHERE token_hash = $1
       FOR UPDATE`,
      [tokenHash],
    );

    if (!current) return null;

    if (current.revoked_at || new Date(current.expires_at).getTime() <= Date.now()) {
      await transaction.none(
        `UPDATE auth_refresh_tokens
         SET revoked_at = COALESCE(revoked_at, CURRENT_TIMESTAMP)
         WHERE family_id = $1`,
        [current.family_id],
      );
      return null;
    }

    const user = await transaction.oneOrNone(
      `SELECT id, email, display_name, role
       FROM users
       WHERE id = $1`,
      [current.user_id],
    );
    if (!user) {
      await transaction.none(
        `UPDATE auth_refresh_tokens
         SET revoked_at = CURRENT_TIMESTAMP
         WHERE family_id = $1`,
        [current.family_id],
      );
      return null;
    }

    await transaction.none(
      `UPDATE auth_refresh_tokens
       SET revoked_at = CURRENT_TIMESTAMP, replaced_by_hash = $2
       WHERE id = $1`,
      [current.id, nextTokenHash],
    );
    await transaction.none(
      `INSERT INTO auth_refresh_tokens (user_id, family_id, token_hash, expires_at)
       VALUES ($1, $2, $3, $4)`,
      [user.id, current.family_id, nextTokenHash, expiresAt],
    );

    return user;
  });
}

export async function revokeRefreshSession(tokenHash) {
  await db.tx(async (transaction) => {
    const current = await transaction.oneOrNone(
      `SELECT family_id
       FROM auth_refresh_tokens
       WHERE token_hash = $1
       FOR UPDATE`,
      [tokenHash],
    );
    if (!current) return;

    await transaction.none(
      `UPDATE auth_refresh_tokens
       SET revoked_at = COALESCE(revoked_at, CURRENT_TIMESTAMP)
       WHERE family_id = $1`,
      [current.family_id],
    );
  });
}
