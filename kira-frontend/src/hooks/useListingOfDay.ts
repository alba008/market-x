import { useQuery } from "urql";
import { LISTING_OF_DAY } from "../graphql/queries";

export function useListingOfDay() {
  const [{ data, fetching, error }, reexecute] = useQuery({
    query: LISTING_OF_DAY,
    requestPolicy: "cache-and-network",
  });

  return {
    listing: data?.listingOfDay ?? null,
    loading: fetching,
    error,
    refresh: () => reexecute({ requestPolicy: "network-only" }),
  };
}
