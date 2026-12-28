import { describe, expect, test } from "bun:test";
import { buildPublicRegistrationSteps } from "./steps";

describe("buildPublicRegistrationSteps", () => {
	test("ends at payment when payment is required", () => {
		const beforePayment = buildPublicRegistrationSteps({
			hasMultipleTicketTypes: true,
			requiresPayment: true,
		});

		expect(beforePayment.map((step) => step.label)).toEqual([
			"Ticket Type",
			"Email",
			"Details",
			"Confirm",
			"Payment",
		]);
	});

	test("leaves payment out when nothing is owed", () => {
		const steps = buildPublicRegistrationSteps({
			hasMultipleTicketTypes: false,
			requiresPayment: false,
		});

		expect(steps.map((step) => step.id)).toEqual([2, 3, 4]);
	});

	test("leaves the email step out when it is skipped", () => {
		const steps = buildPublicRegistrationSteps({
			hasMultipleTicketTypes: true,
			requiresPayment: false,
			skipsEmailStep: true,
		});

		expect(steps.map((step) => step.id)).toEqual([1, 3, 4]);
	});

	test("hides ticket type step when only one ticket type", () => {
		const steps = buildPublicRegistrationSteps({
			hasMultipleTicketTypes: false,
			requiresPayment: true,
		});

		expect(steps.map((step) => step.id)).toEqual([2, 3, 4, 5]);
	});
});
