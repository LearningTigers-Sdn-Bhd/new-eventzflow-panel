export type BaseFieldKey =
	| "attendee_name"
	| "attendee_email"
	| "attendee_phone";

/** What an organizer changed about the built-in fields of a form. */
export type BaseFieldsData = Partial<
	Record<BaseFieldKey, { label?: string; required?: boolean }>
>;

export interface CustomField {
	key: string;
	label: string;
	required?: boolean;
}

interface BaseField {
	label: string;
	required: boolean;
}

export interface RegistrationFields {
	name: BaseField;
	email: BaseField;
	phone: BaseField;
	custom: CustomField[];
}

/** How the built-in fields look until an organizer changes them. */
export const BASE_FIELD_DEFAULTS: Record<BaseFieldKey, BaseField> = {
	attendee_name: { label: "Full name", required: true },
	attendee_email: { label: "Email address", required: true },
	attendee_phone: { label: "Phone number", required: false },
};

/** The form and the ticket type can ask for the same field; show it once. */
export function mergeCustomFields(
	formFields: CustomField[] = [],
	ticketFields: CustomField[] = [],
): CustomField[] {
	const merged = new Map<string, CustomField>();
	for (const field of [...formFields, ...ticketFields]) {
		merged.set(field.key, {
			...field,
			required: field.required || merged.get(field.key)?.required,
		});
	}
	return [...merged.values()];
}

export function buildRegistrationFields(
	baseFields: BaseFieldsData = {},
	custom: CustomField[] = [],
): RegistrationFields {
	const field = (key: BaseFieldKey): BaseField => ({
		label: baseFields[key]?.label || BASE_FIELD_DEFAULTS[key].label,
		required: baseFields[key]?.required ?? BASE_FIELD_DEFAULTS[key].required,
	});

	return {
		name: field("attendee_name"),
		email: field("attendee_email"),
		phone: field("attendee_phone"),
		custom,
	};
}

/** Input id of a field for one attendee. */
export const attendeeFieldId = (field: string, rowId: string) =>
	`attendee-${field}-${rowId}`;
/** Prefixed so a custom field called "phone" can't share the built-in's id. */
export const customFieldId = (key: string, rowId: string) =>
	attendeeFieldId(`custom-${key}`, rowId);

interface FieldValues {
	row_id: string;
	attendee_name: string;
	attendee_email: string;
	attendee_phone: string;
	custom_fields_data: Record<string, string>;
}

/** A required field left blank on an optional seat takes the first attendee's. */
export function fillRequiredFields<T extends FieldValues>(
	attendees: T[],
	fields: RegistrationFields,
): T[] {
	const [first] = attendees;
	return attendees.map((attendee) => ({
		...attendee,
		attendee_phone:
			fields.phone.required && !attendee.attendee_phone.trim()
				? first.attendee_phone
				: attendee.attendee_phone,
		custom_fields_data: {
			...attendee.custom_fields_data,
			...Object.fromEntries(
				fields.custom
					.filter(
						({ key, required }) =>
							required && !attendee.custom_fields_data[key]?.trim(),
					)
					.map(({ key }) => [key, first.custom_fields_data[key] ?? ""]),
			),
		},
	}));
}

/** Error messages for blank required fields, keyed by input id. */
export function getMissingFieldErrors(
	attendees: FieldValues[],
	fields: RegistrationFields,
): Record<string, string> {
	const errors: Record<string, string> = {};
	for (const attendee of attendees) {
		for (const name of ["name", "email", "phone"] as const) {
			if (fields[name].required && !attendee[`attendee_${name}`].trim()) {
				errors[attendeeFieldId(name, attendee.row_id)] =
					`${fields[name].label} is required`;
			}
		}
		for (const { key, label, required } of fields.custom) {
			if (required && !attendee.custom_fields_data[key]?.trim()) {
				errors[customFieldId(key, attendee.row_id)] = `${label} is required`;
			}
		}
	}
	return errors;
}
