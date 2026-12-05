export interface RegistrationClient {
  query<T = unknown>(text: string, params?: unknown[]): Promise<{ rows: T[]; rowCount?: number | null }>;
}

export interface RegistrationUser {
  id: string;
  full_name: string;
  email: string;
  role: string;
}

export async function createStudentAccount(
  client: RegistrationClient,
  input: { fullName: string; email: string; passwordHash: string },
  beforeCommit?: (client: RegistrationClient, user: RegistrationUser) => Promise<void>,
) {
  await client.query("BEGIN");
  try {
    const existing = await client.query(`SELECT 1 FROM users WHERE lower(email) = $1`, [input.email]);
    if (existing.rowCount && existing.rowCount > 0) {
      const error = new Error("Duplicate email") as Error & { code: string };
      error.code = "23505";
      throw error;
    }
    const inserted = await client.query<RegistrationUser>(
      `INSERT INTO users (full_name, email, password_hash, role, email_verified, email_verified_at)
       VALUES ($1, $2, $3, 'student', false, NULL)
       RETURNING id, full_name, email, role`,
      [input.fullName, input.email, input.passwordHash],
    );
    const user = inserted.rows[0];
    await client.query(`INSERT INTO student_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`, [user.id]);
    if (beforeCommit) await beforeCommit(client, user);
    await client.query("COMMIT");
    return user;
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch { /* preserve original error */ }
    throw error;
  }
}
