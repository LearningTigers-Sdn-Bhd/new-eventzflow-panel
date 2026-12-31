import { z } from "zod";
import type { RsvpGroup } from "./response";

export interface RsvpListRequest {
	eventId: string;
	group?: RsvpGroup;
	search?: string;
	page: number;
	perPage: number;
}

export interface InviteeRow {
	email: string;
	name?: string;
	phone?: string;
	custom_fields_data?: Record<string, string>;
}

export const updateInviteeSchema = z.object({
	email: z.string().trim().email("Enter a valid email address"),
	name: z.string().trim(),
	phone: z.string().trim(),
	custom_fields_data: z.record(z.string(), z.string()),
});
export type UpdateInviteeRequest = z.infer<typeof updateInviteeSchema>;

export type RsvpChannel = "email" | "whatsapp";

export interface DeliverRsvpRequest {
	channels: RsvpChannel[];
	/** Leave out for everyone. */
	ids?: number[];
	/** People already invited are only messaged if their group is listed here. */
	remind: RsvpGroup[];
}

export interface UpdateRsvpSettingRequest {
	registration_url: string;
	rsvp_page_url: string;
	reply_deadline: string | null;
	email_subject: string;
	email_message: string;
	whatsapp_webhook_url: string;
}

export interface RsvpAnswerRequest {
	answer: "accept" | "decline";
	reason?: string;
	name?: string;
	via?: string;
}
