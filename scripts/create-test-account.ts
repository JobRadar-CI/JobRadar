/**
 * `pnpm account:test` creates (or updates) the test account; `pnpm account:test --delete`
 * removes it with all its data.
 *
 * Needs, in the environment only (never in the repository):
 * - NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY of the target
 *   project;
 * - TEST_ACCOUNT_PASSWORD (creation only); TEST_ACCOUNT_EMAIL is optional
 *   (default test@gmail.com).
 *
 * The account is created through the admin API with a confirmed e-mail: no e-mail is
 * sent to the address. It is a plain candidate (never admin, recruiter or moderator) and
 * carries profiles.is_test, which users cannot change and the admin statistics ignore.
 * Prints no secret and no password.
 */
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

const DEFAULT_EMAIL = "test@gmail.com";

async function main() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis.",
    );
  }
  const email = (process.env.TEST_ACCOUNT_EMAIL ?? DEFAULT_EMAIL)
    .trim()
    .toLowerCase();
  const remove = process.argv.includes("--delete");
  const db = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const project = new URL(url).host.split(".")[0];

  const existing = await findUser(db, email);

  if (remove) {
    if (!existing) {
      console.log(`[${project}] Aucun compte de test à supprimer.`);
      return;
    }
    const { error } = await db.auth.admin.deleteUser(existing);
    if (error) throw new Error(`Suppression refusée : ${error.message}`);
    console.log(`[${project}] Compte de test supprimé.`);
    return;
  }

  const password = process.env.TEST_ACCOUNT_PASSWORD;
  if (!password) throw new Error("TEST_ACCOUNT_PASSWORD est requis.");

  let userId = existing;
  if (userId) {
    const { error } = await db.auth.admin.updateUserById(userId, {
      password,
      email_confirm: true,
    });
    if (error) throw new Error(`Mise à jour refusée : ${error.message}`);
  } else {
    const { data, error } = await db.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: "Compte de test" },
    });
    if (error || !data.user)
      throw new Error(`Création refusée : ${error?.message ?? "inconnue"}`);
    userId = data.user.id;
  }

  const { error } = await db
    .from("profiles")
    .update({ is_test: true, role: "candidate", full_name: "Compte de test" })
    .eq("user_id", userId);
  if (error) throw new Error(`Profil non marqué : ${error.message}`);
  console.log(
    `[${project}] Compte de test ${existing ? "mis à jour" : "créé"} (candidat, is_test).`,
  );
}

async function findUser(
  db: ReturnType<typeof createClient<Database>>,
  email: string,
): Promise<string | null> {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error)
      throw new Error(`Lecture des comptes refusée : ${error.message}`);
    const found = data.users.find((u) => u.email?.toLowerCase() === email);
    if (found) return found.id;
    if (data.users.length < 1000) return null;
  }
  return null;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
