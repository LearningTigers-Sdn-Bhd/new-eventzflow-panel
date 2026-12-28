/** The status endpoint caps each list. Absence from one list proves nothing. */
export function paymentReturnState(
	status: {
		paid_tickets: { public_id: string }[];
		pending_tickets: { public_id: string }[];
	},
	publicId: string,
) {
	if (status.paid_tickets.some((ticket) => ticket.public_id === publicId))
		return "paid";
	if (status.pending_tickets.some((ticket) => ticket.public_id === publicId))
		return "pending";
	return "unconfirmed";
}

/** For a ticket without an email, which the status endpoint can't look up. */
export function ticketPaymentState(paymentStatus: string | undefined) {
	if (paymentStatus === "paid") return "paid";
	if (paymentStatus === "pending" || paymentStatus === "failed")
		return "pending";
	return "unconfirmed";
}

/**
 * Explains the `error` value the payment callback adds to the return URL.
 * Unknown values are raw exception text (and anyone can edit a URL), so they
 * are never shown as is.
 */
export function getPaymentReturnError(code: string | null) {
	if (code === "not_found") {
		return "We couldn't find the registration for this payment. Start again with the same email address.";
	}
	return "We couldn't confirm your payment. If money has left your account, contact the event organizer before paying again.";
}
