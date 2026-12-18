/**
 * Back-office roles and what each one opens (M10). Checked on the server by
 * requireStaff() and, for the data, again in the database (RLS and functions).
 */
export const STAFF_ROLES = ["admin", "moderator", "support", "viewer"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const ROLE_LABELS: Record<StaffRole, string> = {
  admin: "Admin",
  moderator: "Modération",
  support: "Support",
  viewer: "Lecture seule",
};

export const ROLE_HINTS: Record<StaffRole, string> = {
  admin: "Tout, dont l’équipe, les paramètres et les paiements.",
  moderator:
    "Offres et entreprises à vérifier, tableau de bord sans les montants.",
  support: "Messages de contact, liste des utilisateurs en lecture.",
  viewer: "Lecture seule : utilisateurs et journal.",
};

export type AdminSection =
  | "dashboard"
  | "users"
  | "jobs"
  | "companies"
  | "messages"
  | "testimonials"
  | "journal"
  | "team"
  | "settings"
  | "payments"
  | "plans"
  | "templates"
  | "system"
  | "waitlist"
  | "compliance"
  | "notifications"
  | "announcements";

/** Roles allowed in each section, besides admin (who opens everything). */
const ACCESS: Record<AdminSection, readonly StaffRole[]> = {
  dashboard: ["moderator", "support", "viewer"],
  users: ["support", "viewer"],
  jobs: ["moderator"],
  companies: ["moderator"],
  messages: ["support"],
  testimonials: [],
  journal: ["viewer"],
  team: [],
  settings: [],
  payments: [],
  plans: [],
  templates: [],
  system: [],
  waitlist: [],
  compliance: [],
  notifications: [],
  announcements: [],
};

export function isStaffRole(role: unknown): role is StaffRole {
  return (
    typeof role === "string" &&
    (STAFF_ROLES as readonly string[]).includes(role)
  );
}

export function canOpen(role: StaffRole, section: AdminSection) {
  return role === "admin" || ACCESS[section].includes(role);
}

export const ADMIN_NAV: {
  href: string;
  label: string;
  section: AdminSection;
}[] = [
  { href: "/admin", label: "Tableau de bord", section: "dashboard" },
  { href: "/admin/utilisateurs", label: "Utilisateurs", section: "users" },
  { href: "/admin/offres", label: "Offres", section: "jobs" },
  { href: "/admin/entreprises", label: "Entreprises", section: "companies" },
  { href: "/admin/messages", label: "Messages", section: "messages" },
  { href: "/admin/temoignages", label: "Témoignages", section: "testimonials" },
  { href: "/admin/paiements", label: "Paiements", section: "payments" },
  { href: "/admin/formules", label: "Formules", section: "plans" },
  { href: "/admin/modeles-cv", label: "Modèles de CV", section: "templates" },
  {
    href: "/admin/liste-attente",
    label: "Liste d’attente",
    section: "waitlist",
  },
  { href: "/admin/annonces", label: "Annonces", section: "announcements" },
  {
    href: "/admin/notifications",
    label: "Notifications",
    section: "notifications",
  },
  { href: "/admin/conformite", label: "Conformité", section: "compliance" },
  { href: "/admin/journal", label: "Journal", section: "journal" },
  { href: "/admin/systeme", label: "Système", section: "system" },
  { href: "/admin/equipe", label: "Équipe", section: "team" },
  { href: "/admin/parametres", label: "Paramètres", section: "settings" },
];
