import { describe, expect, test } from "bun:test";
import type { ExistingRegistrationTicketItem } from "@/lib/api/public-registration";
import { getOutstandingPayment } from "./outstanding-payment";

const ticket = (
	id: number,
	overrides: Partial<ExistingRegistrationTicketItem> = {},
): ExistingRegistrationTicketItem => ({
	id,
	public_id: `ticket-${id}`,
	attendee_name: `Person ${id}`,
	attendee_phone: null,
	registered_by_email: "leader@example.com",
	ticket_type: "Group seat",
	ticket_type_id: 1,
	price: "10.0",
	waiting_list: false,
	payment_status: "pending",
	status: "pending_payment",
	created_at: "2026-12-28T09:00:00+08:00",
	...overrides,
});

describe("getOutstandingPayment", () => {
	test("adds up the whole group for its leader", () => {
		const result = getOutstandingPayment(
			[ticket(1), ticket(2), ticket(3)],
			"Leader@example.com",
		);

		expect(result?.total).toBe(30);
		expect(result?.publicIds).toEqual(["ticket-1", "ticket-2", "ticket-3"]);
	});

	test("charges one price for a ticket without a leader", () => {
		const single = ticket(1, { registered_by_email: null });

		expect(getOutstandingPayment([single], "me@example.com")?.total).toBe(10);
	});

	test("does not guess a total it cannot see in full", () => {
		expect(
			getOutstandingPayment([ticket(1)], "member@example.com")?.total,
		).toBeNull();
		expect(
			getOutstandingPayment(
				[1, 2, 3, 4, 5].map((id) => ticket(id)),
				"leader@example.com",
			)?.total,
		).toBeNull();
	});

	test("owes nothing for free or waiting-list tickets", () => {
		expect(
			getOutstandingPayment(
				[ticket(1, { price: "0.0" }), ticket(2, { waiting_list: true })],
				"leader@example.com",
			),
		).toBeNull();
	});
});
