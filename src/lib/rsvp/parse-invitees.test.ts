import { describe, expect, test } from "bun:test";
import { inviteesFromSheet, parseInviteeText } from "./parse-invitees";

describe("parseInviteeText", () => {
	test("reads lines, commas and names", () => {
		expect(
			parseInviteeText('a@x.com, b@x.com\n\n"Aina R" <c@x.com>;<d@x.com>'),
		).toEqual([
			{ email: "a@x.com" },
			{ email: "b@x.com" },
			{ email: "c@x.com", name: "Aina R" },
			{ email: "d@x.com" },
		]);
	});
});

describe("inviteesFromSheet", () => {
	const fields = [
		{ key: "jabatan", label: "Kementerian / Jabatan", only_for: null },
		{ key: "jawatan", label: "Jawatan", only_for: null },
	];

	test("reads loose headers and custom fields, and reports unknown columns", () => {
		expect(
			inviteesFromSheet(
				[
					{
						"Full Name": "Aina",
						"E-mail": "a@x.com",
						Mobile: 60123456789,
						"KEMENTERIAN/JABATAN": "JKR",
						Shirt: "M",
					},
					{ "Full Name": "", "E-mail": "  " },
					{ Name: "No email", jawatan: "Ketua" },
				],
				fields,
			),
		).toEqual({
			rows: [
				{
					email: "a@x.com",
					name: "Aina",
					phone: "60123456789",
					custom_fields_data: { jabatan: "JKR" },
				},
				{
					email: "",
					name: "No email",
					phone: "",
					custom_fields_data: { jawatan: "Ketua" },
				},
			],
			ignored: ["Shirt"],
		});
	});
});
