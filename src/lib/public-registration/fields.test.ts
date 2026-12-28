import { describe, expect, test } from "bun:test";
import {
	buildRegistrationFields,
	fillRequiredFields,
	getMissingFieldErrors,
	mergeCustomFields,
} from "./fields";

const fields = buildRegistrationFields(
	{
		attendee_name: { required: false },
		attendee_email: { required: false },
		attendee_phone: { label: "WhatsApp number", required: true },
	},
	[
		{ key: "phone", label: "Office phone", required: true },
		{ key: "diet", label: "Diet" },
	],
);
const row = (row_id: string, attendee_phone = "", phone = "") => ({
	row_id,
	attendee_name: "",
	attendee_email: "",
	attendee_phone,
	custom_fields_data: { phone, diet: "" },
});

describe("registration fields", () => {
	test("falls back to the default labels with an optional phone", () => {
		expect(buildRegistrationFields()).toEqual({
			name: { label: "Full name", required: true },
			email: { label: "Email address", required: true },
			phone: { label: "Phone number", required: false },
			custom: [],
		});
	});

	test("a field shared by form and ticket type is required if either says so", () => {
		expect(
			mergeCustomFields(
				[{ key: "company", label: "Company", required: true }],
				[{ key: "company", label: "Employer" }],
			),
		).toEqual([{ key: "company", label: "Employer", required: true }]);
	});

	test("reports blank required fields by label, not optional ones", () => {
		expect(getMissingFieldErrors([row("a", " ")], fields)).toEqual({
			"attendee-phone-a": "WhatsApp number is required",
			"attendee-custom-phone-a": "Office phone is required",
		});
	});

	test("name and email are required unless switched off", () => {
		expect(
			getMissingFieldErrors([row("a")], buildRegistrationFields()),
		).toEqual({
			"attendee-name-a": "Full name is required",
			"attendee-email-a": "Email address is required",
		});
	});

	test("blank seats take the first attendee's required answers", () => {
		const filled = fillRequiredFields(
			[row("a", "0123", "0888"), row("b"), row("c", "0999", "0777")],
			fields,
		);
		expect(getMissingFieldErrors(filled, fields)).toEqual({});
		expect(filled[1].attendee_phone).toBe("0123");
		expect(filled[2].custom_fields_data.phone).toBe("0777");
	});
});
