import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { sellerProfiles, users } from './schema.ts';

const INITIAL_ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || 'nischalck123@gmail.com'
).toLowerCase();

export async function getOrCreateUser(
  uid: string,
  email: string,
  fullName = ''
) {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const isInitialAdmin = normalizedEmail === INITIAL_ADMIN_EMAIL;

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    let userRecord;
    if (existing.length > 0) {
      const nextRole =
        isInitialAdmin && existing[0].role !== 'admin'
          ? 'admin'
          : existing[0].role;
      const [updated] = await db
        .update(users)
        .set({
          email: normalizedEmail,
          fullName: fullName || existing[0].fullName,
          role: nextRole,
        })
        .where(eq(users.uid, uid))
        .returning();
      userRecord = updated;
    } else {
      const [inserted] = await db
        .insert(users)
        .values({
          uid,
          email: normalizedEmail,
          fullName: fullName || normalizedEmail.split('@')[0],
          role: isInitialAdmin ? 'admin' : 'buyer',
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: {
            email: normalizedEmail,
            ...(isInitialAdmin ? { role: 'admin' } : {}),
          },
        })
        .returning();
      userRecord = inserted;
    }

    const [sellerProfile] = await db
      .select()
      .from(sellerProfiles)
      .where(eq(sellerProfiles.userId, userRecord.id))
      .limit(1);

    return {
      user: userRecord,
      sellerProfile: sellerProfile ?? null,
    };
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}
