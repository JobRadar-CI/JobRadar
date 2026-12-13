import { userSession } from "@/lib/applications/queries";
import { getSheetOffers } from "@/lib/payments/billing";
import type { PaywallContext } from "@/lib/payments/paywall";
import { UpgradeSheet } from "./UpgradeSheet";

/** Server wrapper: loads the plans, then opens the upgrade sheet. */
export async function PaywallSheet({
  context,
  depuis,
}: {
  context: PaywallContext;
  depuis: string;
}) {
  const s = await userSession();
  if (!s) return null;
  const offers = await getSheetOffers(s.db);
  if (!offers.length) return null;
  return <UpgradeSheet context={context} offers={offers} depuis={depuis} />;
}
