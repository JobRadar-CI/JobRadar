"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";

/** True when a Supabase session cookie is present (the page itself stays static). */
function readSignedIn() {
  return /(?:^|;\s*)sb-[^=]+-auth-token(?:\.0)?=/.test(document.cookie);
}
const subscribe = () => () => {};

export function useSignedIn() {
  return useSyncExternalStore(subscribe, readSignedIn, () => false);
}

/**
 * Call-to-action of the home page: sign-up for visitors, the signed-in area for
 * members (LANDING_PAGE §5).
 */
export function StartLink({
  href = "/inscription",
  signedInLabel,
  className,
  children,
}: {
  href?: string;
  signedInLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  const signedIn = useSignedIn();
  return (
    <Link href={signedIn ? "/accueil" : href} className={className}>
      {signedIn && signedInLabel ? signedInLabel : children}
    </Link>
  );
}

/** Header actions: "Connexion / S'inscrire", or "Mon espace" when signed in. */
export function AccountLinks() {
  const signedIn = useSignedIn();
  if (signedIn)
    return (
      <Link
        href="/accueil"
        className="inline-flex min-h-11 items-center rounded-full bg-navy px-4 text-[13px] font-extrabold text-white uppercase transition-transform duration-150 ease-soft active:scale-[0.97] sm:text-sm sm:tracking-wide"
      >
        Mon espace
      </Link>
    );
  return (
    <>
      <Link
        href="/connexion"
        className="inline-flex min-h-11 items-center rounded-full px-2.5 text-[13px] font-extrabold text-blue uppercase hover:bg-blue-50 sm:px-3 sm:text-sm sm:tracking-wide"
      >
        Connexion
      </Link>
      <Link
        href="/inscription"
        className="inline-flex min-h-11 items-center rounded-full bg-navy px-3.5 text-[13px] font-extrabold text-white uppercase transition-transform duration-150 ease-soft active:scale-[0.97] sm:px-4 sm:text-sm sm:tracking-wide"
      >
        S’inscrire
      </Link>
    </>
  );
}
