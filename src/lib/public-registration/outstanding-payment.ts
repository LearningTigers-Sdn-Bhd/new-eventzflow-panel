import type { ExistingRegistrationTicketItem } from "@/lib/api/public-registration";

/** The status endpoint never lists more tickets than this. */
const STATUS_TICKET_LIMIT = 5;

export interface OutstandingPayment {
	ticket: ExistingRegistrationTicketItem;
	/** Every ticket the payment covers, the paying ticket first. */
	publicIds: string[];
	/** Null when we can't be sure of it; checkout then shows the real amount. */
	total: number | null;
}

/**
 * Works out what an unpaid registration still owes. The backend charges a
 * group leader for all of their unpaid tickets in one order.
 */
export function getOutstandingPayment(
	pendingTickets: ExistingRegistrationTicketItem[],
	email: string,
): OutstandingPayment | null {
	// Free tickets and waiting-list seats are pending review, not payment.
	const payable = pendingTickets.filter(
		(ticket) => !ticket.waiting_list && Number(ticket.price) > 0,
	);
	const ticket = payable[0];
	if (!ticket) return null;

	const leaderEmail = ticket.registered_by_email;
	if (!leaderEmail) {
		return {
			ticket,
			publicIds: [ticket.public_id],
			total: Number(ticket.price),
		};
	}

	const covered = payable.filter(
		(item) => item.registered_by_email === leaderEmail,
	);
	// A member looking up a group they don't lead can't see all of its tickets.
	const seesWholeGroup =
		leaderEmail.toLowerCase() === email.trim().toLowerCase() &&
		pendingTickets.length < STATUS_TICKET_LIMIT;

	return {
		ticket,
		publicIds: covered.map((item) => item.public_id),
		total: seesWholeGroup
			? covered.reduce((sum, item) => sum + Number(item.price), 0)
			: null,
	};
}

export interface SavedCheckout {
	publicIds: string[];
	total: number | null;
	/** Set when the group is bigger than the ids we know. */
	people?: number;
}

const storageKey = (publicId: string) => `registration-checkout:${publicId}`;

/** Paying leaves the site, so keep what the return page can't look up. */
export function saveCheckout(publicId: string, checkout: SavedCheckout) {
	try {
		sessionStorage.setItem(storageKey(publicId), JSON.stringify(checkout));
	} catch {
		// Storage can be blocked; the return page then shows the paying ticket only.
	}
}

export function readCheckout(publicId: string): SavedCheckout | null {
	try {
		const saved = sessionStorage.getItem(storageKey(publicId));
		return saved ? JSON.parse(saved) : null;
	} catch {
		return null;
	}
}
