import { useGetSuppliesByUserId } from "../../api/users/users";
import type { SupplyResponse } from "../../api/models";
import { useActiveCommunity } from "../../context/community.context";
import { useLoggedUser } from "../../context/logged-user.context";
import { byListingOrder } from "../../utils/supplyListability";
import { isSupplyOutsideActiveCommunity } from "../supply-points/supplyCommunityScope";

export interface OwnSupplies {
  /** The caller's own supplies in the active community that the page lists; `undefined` until the listing has succeeded. */
  supplies: SupplyResponse[] | undefined;
  isLoading: boolean;
  error: unknown;
}

/**
 * The supplies a page offers in its supply selector: the caller's own, read
 * from GET /users/{me}/supplies for a member and a community admin alike
 * (UI-HIS-001). The community's own listing would hand an admin every member's
 * supply.
 *
 * The listing spans every community the caller belongs to, so it is narrowed
 * to the active one, and then to the supplies the page lists
 * (`src/utils/supplyListability.ts`): each page decides which statuses it has
 * data for. The enabled ones come first, then those that left, the most recent
 * exit first.
 *
 * `supplies` stays `undefined` while the listing is pending or has failed, so
 * neither can be read as "owns none".
 */
export function useOwnSupplies(isListable: (supply: SupplyResponse) => boolean): OwnSupplies {
  const activeCommunityId = useActiveCommunity();
  const userId = useLoggedUser()?.id;

  const listing = useGetSuppliesByUserId(userId ?? "", {
    query: { enabled: !!userId && !!activeCommunityId },
  });

  const supplies = listing.isSuccess
    ? listing.data
        .filter((supply) => isListable(supply) && !isSupplyOutsideActiveCommunity(supply, activeCommunityId))
        .sort(byListingOrder)
    : undefined;

  return { supplies, isLoading: listing.isLoading, error: listing.error };
}
