import type { InviteeRow, RsvpCustomField } from "@/lib/api/rsvp-invitation";

/**
 * Reads pasted addresses: one per line, or separated by commas or semicolons.
 * `Aina Rahman <aina@company.com>` also fills in the name.
 */
export function parseInviteeText(text: string): InviteeRow[] {
	return text
		.split(/[\n,;]+/)
		.map((entry) => entry.trim())
		.filter(Boolean)
		.map((entry) => {
			const named = entry.match(/^(.*?)<([^<>]+)>$/);
			if (!named) return { email: entry };
			const name = named[1].trim().replace(/^"|"$/g, "");
			return { email: named[2].trim(), ...(name ? { name } : {}) };
		});
}

const COLUMNS = {
	email: ["email", "emailaddress", "mail"],
	name: ["name", "fullname", "guestname"],
	phone: ["phone", "phonenumber", "mobile", "whatsapp", "contactnumber"],
};

const normalize = (header: string) =>
	header.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/**
 * Maps spreadsheet rows (keyed by header) to invitees. Custom fields match by
 * label or key. Fully blank rows are dropped, and headers nothing matched are
 * returned so the organizer can be told.
 */
export function inviteesFromSheet(
	sheet: Record<string, unknown>[],
	customFields: RsvpCustomField[],
): { rows: InviteeRow[]; ignored: string[] } {
	const known = new Set([
		...Object.values(COLUMNS).flat(),
		...customFields.flatMap(({ key, label }) => [
			normalize(key),
			normalize(label),
		]),
	]);
	const headers = new Set(sheet.flatMap((row) => Object.keys(row)));

	const rows = sheet.flatMap((row) => {
		const cells = new Map(
			Object.entries(row).map(([header, value]) => [
				normalize(header),
				String(value ?? "").trim(),
			]),
		);
		const pick = (names: string[]) =>
			names.map((name) => cells.get(name)).find(Boolean) ?? "";

		if (![...cells.values()].some(Boolean)) return [];
		return [
			{
				email: pick(COLUMNS.email),
				name: pick(COLUMNS.name),
				phone: pick(COLUMNS.phone),
				custom_fields_data: Object.fromEntries(
					customFields
						.map(({ key, label }) => [
							key,
							pick([normalize(label), normalize(key)]),
						])
						.filter(([, value]) => value),
				),
			},
		];
	});
	return {
		rows,
		ignored: [...headers].filter((header) => !known.has(normalize(header))),
	};
}
