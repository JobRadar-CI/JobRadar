/**
 * Screens where the floating "Demander à Radar" button would cover the
 * screen's own main action at the bottom: offer detail, application
 * preparation and interview screens, the chat, the passes page, the profile forms, onboarding.
 */
export function hideFab(pathname: string): boolean {
  return (
    pathname.startsWith("/radar") ||
    pathname.startsWith("/profil/abonnement") ||
    pathname.startsWith("/profil/recherche") ||
    pathname.startsWith("/profil/informations") ||
    pathname.startsWith("/onboarding") ||
    /^\/offres\/[^/]+/.test(pathname) ||
    /^\/candidatures\/[^/]+/.test(pathname)
  );
}
