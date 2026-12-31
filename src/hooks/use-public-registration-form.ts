"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { getPublicEventById } from "@/lib/api/event/endpoints";
import {
	type CreatedPublicRegistration,
	getPublicPassBundle,
	getPublicRegistrationForms,
	getPublicRegistrationStatus,
	getPublicTicketTypes,
	type PublicTicketTypeItem,
} from "@/lib/api/public-registration";
import {
	simpleRegistrationSchema,
	validateAttendeeCount,
} from "@/lib/api/public-registration/request";
import { submitGroupRegistrations } from "@/lib/api/public-registration/submit";
import { getPublicRsvp } from "@/lib/api/rsvp-invitation";
import type { AttendeeFormRow } from "@/lib/public-registration/attendee-state";

function compactCustomFields(fields: Record<string, string | undefined>) {
	return Object.entries(fields).reduce<Record<string, string>>(
		(result, [key, value]) => {
			if (value?.trim()) {
				result[key] = value;
			}
			return result;
		},
		{},
	);
}

export function usePublicRegistrationForm({
	eventSlug,
	formSlug,
	bundleToken,
	rsvpToken,
}: {
	eventSlug: string;
	formSlug: string;
	bundleToken?: string;
	/** Personal link of someone who accepted an RSVP invitation. */
	rsvpToken?: string;
}) {
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);
	// Tickets already created, by attendee row. Resubmitting after a partial
	// failure skips these so nobody is registered twice.
	const [registered, setRegistered] = useState<
		Record<string, CreatedPublicRegistration>
	>({});
	const [batchId, setBatchId] = useState(() => crypto.randomUUID());

	const eventQuery = useQuery({
		queryKey: ["public-event", eventSlug],
		queryFn: () => getPublicEventById(eventSlug),
	});

	const ticketTypesQuery = useQuery({
		queryKey: ["public-registration-ticket-types", eventSlug, formSlug],
		queryFn: () => getPublicTicketTypes(eventSlug, formSlug),
	});

	const registrationFormsQuery = useQuery({
		queryKey: ["public-registration-forms", eventSlug],
		queryFn: () => getPublicRegistrationForms(eventSlug),
	});

	const bundleQuery = useQuery({
		queryKey: ["public-pass-bundle", eventSlug, bundleToken],
		queryFn: () => getPublicPassBundle(eventSlug, bundleToken ?? ""),
		enabled: Boolean(bundleToken),
		retry: false,
	});

	const rsvpQuery = useQuery({
		queryKey: ["public-rsvp", rsvpToken],
		queryFn: () => getPublicRsvp(rsvpToken ?? ""),
		enabled: Boolean(rsvpToken),
		retry: false,
	});

	const selectedRegistrationForm = registrationFormsQuery.data?.find(
		(form) => form.slug === formSlug,
	);

	/** Returns every attendee's ticket, or null when someone is still missing one. */
	async function submit({
		attendees,
		ticketType,
		leaderEmail,
	}: {
		attendees: AttendeeFormRow[];
		ticketType: PublicTicketTypeItem;
		leaderEmail?: string;
	}): Promise<CreatedPublicRegistration[] | null> {
		setSubmitError(null);

		const parsed = simpleRegistrationSchema.safeParse({ attendees });
		const problem = parsed.success
			? validateAttendeeCount(attendees.length, ticketType)
			: (parsed.error.issues[0]?.message ?? "Check the details and try again.");
		if (!parsed.success || problem) {
			setSubmitError(problem);
			return null;
		}

		setIsSubmitting(true);
		try {
			const missing = attendees.flatMap(({ row_id }, index) =>
				registered[row_id]
					? []
					: [{ row_id, attendee: parsed.data.attendees[index] }],
			);
			const summary = await submitGroupRegistrations({
				eventSlug,
				ticketTypeId: ticketType.id,
				role: "delegate",
				formSlug,
				sharedCustomFields: { registration_mode: formSlug },
				registeredByEmail: leaderEmail,
				batchId: attendees.length > 1 ? batchId : undefined,
				bundle: bundleToken,
				attendees: missing.map(({ row_id, attendee }) => ({
					...attendee,
					// The invitation is for one person: the first attendee.
					rsvp_token: row_id === attendees[0].row_id ? rsvpToken : undefined,
					custom_fields_data: compactCustomFields(
						attendee.custom_fields_data ?? {},
					),
				})),
			});

			const nextRegistered = { ...registered };
			summary.rows.forEach((row, index) => {
				if (row.data) nextRegistered[missing[index].row_id] = row.data;
			});
			setRegistered(nextRegistered);

			const failed = summary.rows.find((row) => !row.ok);
			if (failed) {
				const reason = failed.error ?? "Submission failed";
				const doneCount = attendees.length - summary.failedCount;
				setSubmitError(
					doneCount > 0
						? `${doneCount} of ${attendees.length} people are registered. ${failed.attendee_name || "One person"}: ${reason}. Submit again to register only the people still missing.`
						: reason,
				);
				return null;
			}

			return attendees.map(({ row_id }) => nextRegistered[row_id]);
		} finally {
			setIsSubmitting(false);
		}
	}

	async function checkExistingRegistration(email: string) {
		return getPublicRegistrationStatus(eventSlug, email, formSlug);
	}

	return {
		eventQuery,
		ticketTypesQuery,
		registrationFormsQuery,
		registrationForm: selectedRegistrationForm,
		isSubmitting,
		submitError,
		registered,
		clearRegistered: () => {
			setRegistered({});
			setBatchId(crypto.randomUUID());
		},
		bundleData: bundleQuery.data ?? null,
		bundleError: bundleQuery.error,
		invitee: rsvpQuery.data ?? null,
		checkExistingRegistration,
		submit,
	};
}
