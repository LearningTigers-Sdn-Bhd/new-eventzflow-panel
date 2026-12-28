import { z } from "zod";

export interface TicketRegistrationRule {
	registration_mode: "single" | "group";
	min_attendees: number;
	max_attendees?: number | null;
}

export const registrationEmailSchema = z
	.string()
	.trim()
	.email("Enter a valid email address, like name@company.com");

export const attendeeSchema = z.object({
	attendee_name: z.string().trim().min(1, "Enter a name"),
	attendee_email: z
		.string()
		.trim()
		.email("Enter a valid email address")
		.or(z.literal(""))
		.transform((value) => value || undefined),
	attendee_phone: z
		.string()
		.trim()
		.regex(
			/^[+]?[\d\s\-()]+$/,
			"Enter a valid phone number, like +60 12 345 6789",
		)
		.or(z.literal(""))
		.transform((value) => value || undefined),
	custom_fields_data: z.record(z.string(), z.string()).optional(),
});

export const simpleRegistrationSchema = z.object({
	attendees: z.array(attendeeSchema).min(1),
});

export function validateAttendeeCount(
	attendeeCount: number,
	rule: TicketRegistrationRule,
): string | null {
	if (rule.registration_mode === "single" && attendeeCount !== 1) {
		return "This ticket type allows exactly 1 attendee.";
	}

	if (attendeeCount < rule.min_attendees) {
		return `This ticket type requires at least ${rule.min_attendees} attendees.`;
	}

	if (rule.max_attendees && attendeeCount > rule.max_attendees) {
		return `This ticket type allows up to ${rule.max_attendees} attendees.`;
	}

	return null;
}

export type SimpleFormValues = z.infer<typeof simpleRegistrationSchema>;
