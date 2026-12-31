import { extractErrorMessage } from "@/utils/error-handler";
import { kyClient, publicRestClient, restClient } from "@/utils/rest-api";
import {
	type DeliverRsvpRequest,
	type InviteeRow,
	type RsvpAnswerRequest,
	type RsvpListRequest,
	type UpdateInviteeRequest,
	type UpdateRsvpSettingRequest,
	updateInviteeSchema,
} from "./request";
import type {
	AddInviteesResponse,
	DeliverRsvpResponse,
	PublicRsvp,
	RsvpGroup,
	RsvpInvitation,
	RsvpListResponse,
	RsvpSendPreview,
	RsvpSetting,
} from "./response";

const base = (eventId: string) => `v1/events/${eventId}/rsvp_invitations`;

export function getRsvpInvitations({
	eventId,
	group,
	search,
	page,
	perPage,
}: RsvpListRequest) {
	const query = new URLSearchParams({
		page: String(page),
		per_page: String(perPage),
	});
	if (group) query.set("group", group);
	if (search) query.set("q", search);
	return restClient.get<RsvpListResponse>(`${base(eventId)}?${query}`);
}

export function addInvitees(eventId: string, invitations: InviteeRow[]) {
	return restClient.post<AddInviteesResponse>(base(eventId), { invitations });
}

export function updateInvitee(
	eventId: string,
	id: number,
	data: UpdateInviteeRequest,
) {
	return restClient.patch<RsvpInvitation>(
		`${base(eventId)}/${id}`,
		updateInviteeSchema.parse(data),
	);
}

export async function deleteInvitee(eventId: string, id: number) {
	await kyClient.delete(`${base(eventId)}/${id}`);
}

export function previewRsvpSend(eventId: string, ids?: number[]) {
	return restClient.post<RsvpSendPreview>(`${base(eventId)}/deliver`, {
		ids,
		preview: true,
	});
}

export function deliverRsvp(eventId: string, data: DeliverRsvpRequest) {
	return restClient.post<DeliverRsvpResponse>(`${base(eventId)}/deliver`, data);
}

export async function downloadRsvpReport(eventId: string, group?: RsvpGroup) {
	const query = group ? `?group=${group}` : "";
	const response = await kyClient.get(`${base(eventId)}/export${query}`);
	return response.blob();
}

export function getRsvpSetting(eventId: string) {
	return restClient.get<RsvpSetting>(`v1/events/${eventId}/rsvp_setting`);
}

export function updateRsvpSetting(
	eventId: string,
	data: UpdateRsvpSettingRequest,
) {
	return restClient.put<RsvpSetting>(`v1/events/${eventId}/rsvp_setting`, data);
}

export function generateRsvpSecret(eventId: string) {
	return restClient.post<RsvpSetting>(
		`v1/events/${eventId}/rsvp_setting/secret`,
	);
}

const publicPath = (token: string) =>
	`v1/public/rsvp_invitations/${encodeURIComponent(token)}`;

export async function getPublicRsvp(token: string): Promise<PublicRsvp> {
	try {
		const response = await publicRestClient.get<{ data: PublicRsvp }>(
			publicPath(token),
		);
		return response.data;
	} catch (error: unknown) {
		throw new Error(await extractErrorMessage(error));
	}
}

export async function answerPublicRsvp(
	token: string,
	data: RsvpAnswerRequest,
): Promise<PublicRsvp> {
	try {
		const response = await publicRestClient.post<{ data: PublicRsvp }>(
			`${publicPath(token)}/respond`,
			data,
		);
		return response.data;
	} catch (error: unknown) {
		throw new Error(await extractErrorMessage(error));
	}
}
