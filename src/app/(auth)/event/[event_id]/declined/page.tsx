"use client";

import { use } from "react";
import { DeclinedView } from "@/components/pages/event-rsvp/declined-view";
import { RsvpPageGuard } from "@/components/pages/event-rsvp/rsvp-page-guard";

export default function DeclinedPage({
	params,
}: {
	params: Promise<{ event_id: string }>;
}) {
	const { event_id } = use(params);
	return (
		<RsvpPageGuard eventId={event_id}>
			{() => <DeclinedView eventId={event_id} />}
		</RsvpPageGuard>
	);
}
