import { z } from "zod";

// Zod schemas for form validation and request data
export const createEventSchema = z.object({
	title: z.string().min(3, "Event name must be at least 3 characters"),
	description: z.string().optional(),
	status: z
		.enum(["draft", "published", "cancelled", "completed"])
		.optional()
		.default("draft"),
	visibility: z.boolean().optional().default(true),
	use_ticket: z.boolean().optional().default(true),
	use_wedding: z.boolean().optional().default(false),
	extra_guest_limit: z.number().int().min(0).nullable().optional(),
	use_seat_ticketing: z.boolean().optional().default(false),
	use_exhibitor_kit: z.boolean().optional().default(false),
	enable_exhibitor_management: z.boolean().optional().default(false),
	allow_contractor_printing_services: z.boolean().optional().default(false),
	use_business_matching: z.boolean().optional().default(true),
	use_voucher: z.boolean().optional().default(true),
	use_sponsorship: z.boolean().optional().default(false),
	// photo_booth_enabled: z.boolean().optional().default(false),
	use_event_leads: z.boolean().optional().default(false),
	use_certificate: z.boolean().optional().default(false),
	use_rfid: z.boolean().optional().default(false),
	use_people_counter: z.boolean().optional().default(false),
	use_ticket_groups: z.boolean().optional().default(false),
	use_rsvp: z.boolean().optional().default(false),
	auto_assign_ticket_groups: z.boolean().optional().default(false),
	ticket_group_fill_mode: z.enum(["mixed", "ordered"]).optional(),
	ticket_group_excluded_type_ids: z.array(z.number()).optional(),
	use_feedback: z.boolean().optional().default(false),
	use_api_access: z.boolean().optional().default(false),
	start_date: z.string(), // ISO date string
	end_date: z.string(), // ISO date string
	venue_name: z.string().optional(),
	venue_address: z.string().optional(),
	multiple_scans: z.boolean().optional().default(false),
	webhook_url: z.string().url().optional().or(z.literal("")),
	business_matching_webhook_url: z.string().url().optional().or(z.literal("")),
	public_registration_url: z.string().url().optional().or(z.literal("")),
	registration_path_template: z.string().optional().or(z.literal("")),
	labels_data: z.record(z.string(), z.any()).optional(),
	exhibitor_labels_data: z.record(z.string(), z.any()).optional(),
	allow_multiple_tickets_per_email: z.boolean().optional().default(false),
	require_unique_membership_numbers: z.boolean().optional().default(true),
	event_admin_id: z.number().optional(),
});

export const updateEventSchema = z.object({
	title: z
		.string()
		.min(3, "Event name must be at least 3 characters")
		.optional(),
	slug: z
		.string()
		.min(3, "Slug must be at least 3 characters")
		.regex(
			/^[a-z0-9]+(?:-[a-z0-9]+)*$/,
			"Slug can only contain lowercase letters, numbers, and hyphens",
		)
		.optional(),
	description: z.string().optional(),
	status: z.enum(["draft", "published", "cancelled", "completed"]).optional(),
	visibility: z.boolean().optional(),
	use_ticket: z.boolean().optional(),
	use_wedding: z.boolean().optional(),
	auto_approve_wishes: z.boolean().optional(),
	extra_guest_limit: z.number().int().min(0).nullable().optional(),
	use_seat_ticketing: z.boolean().optional(),
	use_exhibitor_kit: z.boolean().optional(),
	enable_exhibitor_management: z.boolean().optional(),
	exhibitor_reservation_ttl_hours: z.number().int().nullable().optional(),
	exhibitor_tags_per_kit: z.number().int().min(0).max(50).optional(),
	allow_contractor_printing_services: z.boolean().optional(),
	use_business_matching: z.boolean().optional(),
	business_matching_linked_exhibitor_enabled: z.boolean().optional(),
	use_voucher: z.boolean().optional(),
	use_sponsorship: z.boolean().optional(),
	// photo_booth_enabled: z.boolean().optional(),
	use_event_leads: z.boolean().optional(),
	use_certificate: z.boolean().optional(),
	use_rfid: z.boolean().optional(),
	use_people_counter: z.boolean().optional(),
	use_ticket_groups: z.boolean().optional(),
	use_rsvp: z.boolean().optional(),
	auto_assign_ticket_groups: z.boolean().optional(),
	ticket_group_fill_mode: z.enum(["mixed", "ordered"]).optional(),
	ticket_group_excluded_type_ids: z.array(z.number()).optional(),
	use_feedback: z.boolean().optional(),
	use_api_access: z.boolean().optional(),
	vehicles_enabled: z.boolean().optional(),
	reminders_enabled: z.boolean().optional(),
	reminder_7_day: z.boolean().optional(),
	reminder_1_day: z.boolean().optional(),
	payment_receipt_email: z
		.string()
		.email()
		.optional()
		.or(z.literal(""))
		.or(z.null()),
	start_date: z.string().optional(),
	end_date: z.string().optional(),
	venue_name: z.string().optional(),
	venue_address: z.string().optional(),
	multiple_scans: z.boolean().optional(),
	multiple_scan_mode: z
		.enum(["unlimited", "per_location", "per_day"])
		.optional(),
	webhook_url: z.string().url().optional().or(z.literal("")),
	business_matching_webhook_url: z.string().url().optional().or(z.literal("")),
	public_registration_url: z.string().url().optional().or(z.literal("")),
	registration_path_template: z.string().optional().or(z.literal("")),
	labels_data: z.record(z.string(), z.any()).optional(),
	exhibitor_labels_data: z.record(z.string(), z.any()).optional(),
	allow_multiple_tickets_per_email: z.boolean().optional(),
	require_unique_membership_numbers: z.boolean().optional(),
	booth_types: z.array(z.string()).optional(),
	event_email_setting_attributes: z
		.object({
			sender_name: z.string().optional().or(z.literal("")).or(z.null()),
			sender_address: z
				.string()
				.email()
				.endsWith("@updates.eventzflow.com")
				.optional()
				.or(z.literal(""))
				.or(z.null()),
			contact_email: z
				.string()
				.email()
				.optional()
				.or(z.literal(""))
				.or(z.null()),
			payment_receipt_email: z
				.string()
				.email()
				.optional()
				.or(z.literal(""))
				.or(z.null()),
			emails_enabled: z.boolean().optional(),
			disabled_categories: z.array(z.string()).optional(),
			business_matching_ticket_type_ids: z.array(z.number()).optional(),
			thank_you_include_feedback: z.boolean().optional(),
			thank_you_exhibitors: z.boolean().optional(),
			thank_you_delay_minutes: z.number().optional(),
			business_matching_sender_name: z
				.string()
				.optional()
				.or(z.literal(""))
				.or(z.null()),
			business_matching_host_label: z
				.string()
				.optional()
				.or(z.literal(""))
				.or(z.null()),
			business_matching_host_invite_subject: z
				.string()
				.optional()
				.or(z.literal(""))
				.or(z.null()),
			business_matching_host_invite_message: z
				.string()
				.optional()
				.or(z.literal(""))
				.or(z.null()),
			business_matching_reminder_enabled: z.boolean().optional(),
			business_matching_reminder_2_day: z.boolean().optional(),
			business_matching_reminder_1_day: z.boolean().optional(),
			business_matching_reminder_1_hour: z.boolean().optional(),
		})
		.optional(),
	wish_wall_setting_attributes: z
		.object({
			display_mode: z.enum(["cards", "animation"]),
			animation_shape: z
				.enum(["heart", "names", "infinity", "butterfly"])
				.nullable()
				.optional(),
			animation_text: z.string().max(24).nullable().optional(),
			accent_color: z.string().nullable().optional(),
			header_text_color: z.string().nullable().optional(),
			card_background_color: z.string().nullable().optional(),
		})
		.optional(),
});

// Export types for form data
export type CreateEventRequest = z.input<typeof createEventSchema>;
export type UpdateEventRequest = z.input<typeof updateEventSchema>;
