"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { LoadingState } from "@/components/data-state";
import { useEventSidebarContext } from "@/components/sidebars/features/events/event-sidebar-provider";

/** Only org owners and event admins, and only while the event's RSVP switch is on. */
export function RsvpPageGuard({
	eventId,
	children,
}: {
	eventId: string;
	children: (canManage: boolean) => ReactNode;
}) {
	const router = useRouter();
	const { permissions, currentEvent, isLoading } = useEventSidebarContext();
	const canView =
		currentEvent?.use_rsvp === true &&
		(permissions.isOrgOwner || permissions.isEventAdmin);

	useEffect(() => {
		if (!isLoading && !canView)
			router.replace(`/event/${eventId}/details` as Route);
	}, [isLoading, canView, eventId, router]);

	if (isLoading || !canView) {
		return <LoadingState title="Loading..." description="" />;
	}
	return children(permissions.isOrgOwner ?? false);
}
