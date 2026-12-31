/** "accepted" said yes but has no ticket yet; "registered" has one. */
export type RsvpGroup = "no_reply" | "accepted" | "registered" | "declined";

/** A detail this event asks for besides name, email and phone. */
export interface RsvpCustomField {
	key: string;
	label: string;
	/** The ticket types that ask for it. Null when everyone is asked. */
	only_for: string | null;
}

export interface RsvpInvitation {
	id: number;
	email: string;
	name: string | null;
	phone: string | null;
	custom_fields_data: Record<string, string>;
	group: RsvpGroup;
	responded_at: string | null;
	responded_via: "email" | "whatsapp" | "registration" | null;
	decline_reason: string | null;
	/** What became of the newest email. Null when none was sent. */
	email_status:
		| "queued"
		| "sending"
		| "sent"
		| "delivered"
		| "complained"
		| "failed"
		| "bounced"
		| "suppressed"
		| "skipped"
		| null;
	email_sent_at: string | null;
	whatsapp_status: "queued" | "sent" | "failed" | null;
	whatsapp_sent_at: string | null;
	whatsapp_error: string | null;
	/** Only for org owners: whoever holds it can answer for the person. */
	link?: string;
	/** `still_valid` on a declined person: the organizer has to deal with the ticket. */
	ticket: { public_id: string; status: string; still_valid: boolean } | null;
}

export interface RsvpListResponse {
	data: RsvpInvitation[];
	custom_fields: RsvpCustomField[];
	summary: Record<RsvpGroup | "total", number>;
	pagination: { total_pages: number; total_count: number };
}

export interface AddInviteesResponse {
	created: number;
	skipped: number;
	errors: { row: number; email: string; error: string }[];
	ids: number[];
}

/** How many people are new, and how many could be reminded in each group. */
export interface RsvpSendPreview {
	invitations: number;
	reminders: Partial<Record<RsvpGroup, number>>;
}

export interface DeliverRsvpResponse {
	email: number;
	whatsapp: number;
	without_phone: number;
}

export interface RsvpSetting {
	registration_url: string | null;
	/** The event website's own yes/no page. Null uses EventzFlow's. */
	rsvp_page_url: string | null;
	default_registration_url: string;
	reply_deadline: string | null;
	email_subject: string | null;
	email_message: string | null;
	whatsapp_webhook_url: string | null;
	secret_prefix: string | null;
	reply_webhook_path: string;
	/** Only present right after generating it. */
	webhook_secret?: string;
}

export interface PublicRsvp {
	name: string | null;
	email: string;
	phone: string | null;
	custom_fields_data: Record<string, string>;
	status: RsvpGroup;
	closed: boolean;
	reply_deadline: string | null;
	registration_url: string | null;
	ticket_public_id: string | null;
	event: {
		title: string;
		slug: string;
		start_date: string | null;
		end_date: string | null;
		venue_name: string | null;
		venue_address: string | null;
	};
}
