export interface AttendeeStateRow {
	custom_fields_data: Record<string, string>;
}

export interface AttendeeFormRow extends AttendeeStateRow {
	row_id: string;
	attendee_name: string;
	attendee_email: string;
	attendee_phone: string;
}

interface AttendeeEmailStateRow {
	attendee_email: string;
}

interface NormalizeAttendeeModeOptions<T extends AttendeeStateRow> {
	registrationMode: "single" | "group";
	minAttendees: number;
	maxAttendees?: number | null;
	createAttendee: () => T;
}

export function normalizeAttendeesForMode<T extends AttendeeStateRow>(
	attendees: T[],
	options: NormalizeAttendeeModeOptions<T>,
): T[] {
	if (options.registrationMode === "single") {
		return attendees.length > 1 ? attendees.slice(0, 1) : attendees;
	}

	if (options.maxAttendees && attendees.length > options.maxAttendees) {
		return attendees.slice(0, options.maxAttendees);
	}

	if (attendees.length >= options.minAttendees) {
		return attendees;
	}

	const next = [...attendees];
	while (next.length < options.minAttendees) {
		next.push(options.createAttendee());
	}

	return next;
}

/** A seat left without a name or email belongs to the first attendee. */
export function fillBlankSeats<T extends AttendeeFormRow>(attendees: T[]): T[] {
	return attendees.map((attendee) => ({
		...attendee,
		attendee_name: attendee.attendee_name.trim() || attendees[0].attendee_name,
		attendee_email:
			attendee.attendee_email.trim() || attendees[0].attendee_email,
	}));
}

export function syncAttendeeCustomFieldKeys<T extends AttendeeStateRow>(
	attendees: T[],
	customLabelKeys: string[],
): T[] {
	const keySet = new Set(customLabelKeys);
	let hasChanged = false;

	const next = attendees.map((attendee) => {
		const currentFields = attendee.custom_fields_data ?? {};
		const currentKeys = Object.keys(currentFields);

		const hasMissingKey = customLabelKeys.some(
			(key) => !(key in currentFields),
		);
		const hasExtraKey = currentKeys.some((key) => !keySet.has(key));

		if (!hasMissingKey && !hasExtraKey) {
			return attendee;
		}

		hasChanged = true;
		const normalizedFields = customLabelKeys.reduce<Record<string, string>>(
			(acc, key) => {
				acc[key] = currentFields[key] ?? "";
				return acc;
			},
			{},
		);

		return {
			...attendee,
			custom_fields_data: normalizedFields,
		};
	});

	return hasChanged ? next : attendees;
}

export function getDuplicateAttendeeEmailIndexes<
	T extends AttendeeEmailStateRow,
>(
	attendees: T[],
	registrationMode: "single" | "group",
	allowMultipleTicketsPerEmail: boolean,
): Set<number> {
	if (
		allowMultipleTicketsPerEmail ||
		registrationMode !== "group" ||
		attendees.length <= 1
	) {
		return new Set<number>();
	}

	const seen = new Map<string, number[]>();
	const duplicates = new Set<number>();
	attendees.forEach((attendee, index) => {
		const attendeeEmail = attendee.attendee_email.trim().toLowerCase();
		if (!attendeeEmail) return;
		const indexes = seen.get(attendeeEmail) ?? [];
		indexes.push(index);
		seen.set(attendeeEmail, indexes);
	});

	seen.forEach((indexes) => {
		if (indexes.length > 1) {
			for (const index of indexes) duplicates.add(index);
		}
	});

	return duplicates;
}
