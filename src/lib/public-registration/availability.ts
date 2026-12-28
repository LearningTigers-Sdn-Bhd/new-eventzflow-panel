import type { PublicTicketTypeItem } from "@/lib/api/public-registration";

type Capacity = Pick<
	PublicTicketTypeItem,
	"available" | "remaining_slots" | "registration_mode" | "min_attendees"
>;

/** False when sold out, or when too few places are left for the smallest group. */
export function hasRoom(ticketType: Capacity) {
	const seatsNeeded =
		ticketType.registration_mode === "group" ? ticketType.min_attendees : 1;
	return (
		ticketType.available &&
		(ticketType.remaining_slots ?? Number.POSITIVE_INFINITY) >= seatsNeeded
	);
}

/** The lowest of the limits that are set, or null when there is no limit. */
export function lowestLimit(...limits: Array<number | null | undefined>) {
	const set = limits.filter((limit): limit is number => limit != null);
	return set.length > 0 ? Math.min(...set) : null;
}
