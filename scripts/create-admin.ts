/**
 * `pnpm admin:create --email <adresse>` makes an account the first back-office admin
 * (M10). Run by the owner, with their approval, never by CI.
 *
 * - The account is created with a confirmed e-mail if it does not exist yet, without a
 *   password: the admin signs in with the e-mail link, then must enrol the two-step
 *   verification (TOTP) before any back-office page opens.
 * - An existing recruiter account is refused (one account = one role).
 *
 * Needs, in the environment only: NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) and
 * SUPABASE_SERVICE_ROLE_KEY of the target project. Prints no secret.
 */
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

function emailArg() {
  const i = process.argv.indexOf("--email");
  const value = i >= 0 ? process.argv[i + 1] : undefined;
  const email = value?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new Error("Usage : pnpm admin:create --email <adresse>");
  return email;
}

async function main() {
  const email = emailArg();
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis.",
    );
  const db = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const project = new URL(url).host.split(".")[0];

  let userId: string | null = null;
  for (let page = 1; page <= 50 && !userId; page++) {
    const { data, error } = await db.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error)
      throw new Error(`Lecture des comptes refusée : ${error.message}`);
    userId =
      data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
    if (data.users.length < 200) break;
  }
  const created = !userId;
  if (!userId) {
    const { data, error } = await db.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { full_name: "Admin JobRadar" },
    });
    if (error || !data.user)
      throw new Error(`Création refusée : ${error?.message ?? "inconnue"}`);
    userId = data.user.id;
  }

  const { data: profile } = await db
    .from("profiles")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();
  if (profile?.role === "recruiter")
    throw new Error(
      "Ce compte est un compte recruteur : choisis une autre adresse.",
    );
  const { error } = await db
    .from("profiles")
    .update({ role: "admin", suspended_at: null })
    .eq("user_id", userId);
  if (error) throw new Error(`Rôle non enregistré : ${error.message}`);
  await db.from("audit_log").insert({
    actor_id: null,
    action: "team.admin_created",
    target: userId,
    meta: { source: "script" },
  });
  console.log(
    `[${project}] Admin ${created ? "créé" : "désigné"}. Connexion : /connexion avec cette adresse, puis double vérification sur /admin-verification.`,
  );
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : "Erreur inconnue.");
  process.exit(1);
});
