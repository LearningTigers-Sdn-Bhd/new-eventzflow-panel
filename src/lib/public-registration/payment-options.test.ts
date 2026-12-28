import { describe, expect, test } from "bun:test";
import {
	buildPayLaterUrl,
	getPaymentOptionErrors,
	getReceiptError,
	withPaymentDefaults,
} from "./payment-options";

describe("payment options", () => {
	test("a form without settings takes online payment only", () => {
		expect(withPaymentDefaults(undefined)).toEqual({
			online: true,
			manual: false,
			pay_later: false,
		});
	});

	test("needs a method, and bank details for bank transfer", () => {
		expect(getPaymentOptionErrors(withPaymentDefaults({}))).toEqual({});
		expect(
			Object.keys(
				getPaymentOptionErrors(withPaymentDefaults({ online: false })),
			),
		).toEqual(["online"]);
		expect(
			Object.keys(
				getPaymentOptionErrors(
					withPaymentDefaults({ manual: true, bank_name: " " }),
				),
			),
		).toEqual(["bank_name", "account_name", "account_number"]);
	});

	test("builds the link that opens the payment step", () => {
		expect(
			buildPayLaterUrl("https://x.test", "my-event", "visitor", "abc"),
		).toBe(
			"https://x.test/events/my-event/register/visitor?step=pay&ticket=abc",
		);
	});

	test("checks the receipt before uploading", () => {
		expect(getReceiptError(null)).toContain("Choose");
		expect(getReceiptError({ type: "text/plain", size: 1 })).toContain("PDF");
		expect(
			getReceiptError({ type: "image/png", size: 11 * 1024 ** 2 }),
		).toContain("10 MB");
		expect(getReceiptError({ type: "application/pdf", size: 1 })).toBeNull();
	});
});
