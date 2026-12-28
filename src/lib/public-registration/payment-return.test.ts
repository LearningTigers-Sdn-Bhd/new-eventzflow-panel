import { describe, expect, test } from "bun:test";
import { getPaymentReturnError, paymentReturnState } from "./payment-return";

describe("paymentReturnState", () => {
	const status = {
		paid_tickets: [{ public_id: "confirmed" }],
		pending_tickets: [{ public_id: "reserved" }],
	};
	test("only confirms the exact paid ticket", () => {
		expect(paymentReturnState(status, "confirmed")).toBe("paid");
		expect(paymentReturnState(status, "reserved")).toBe("pending");
	});
	test("a ticket absent from both capped lists remains unconfirmed", () => {
		expect(paymentReturnState(status, "older-ticket")).toBe("unconfirmed");
	});
});

describe("getPaymentReturnError", () => {
	test("sends the visitor back to the start when the ticket is missing", () => {
		expect(getPaymentReturnError("not_found")).toContain("Start again");
	});

	test("warns about paying twice when payment is unconfirmed", () => {
		expect(getPaymentReturnError("invalid_signature")).toContain(
			"before paying again",
		);
		expect(getPaymentReturnError(null)).toContain("before paying again");
	});

	test("never echoes text from the URL", () => {
		expect(getPaymentReturnError("Call 012-345 to pay")).not.toContain("012");
	});
});
