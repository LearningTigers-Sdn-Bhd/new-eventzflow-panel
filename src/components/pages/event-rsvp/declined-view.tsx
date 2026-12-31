"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useMemo } from "react";
import { ErrorState, LoadingState } from "@/components/data-state";
import { Button } from "@/components/ui/button";
import type {
	RsvpCustomField,
	RsvpInvitation,
} from "@/lib/api/rsvp-invitation";
import { formatDateTime } from "@/lib/date-utils";
import { ExportButton } from "./export-button";
import {
	CustomFieldLines,
	customFieldColumns,
	DeclinedTicket,
	viaLabel,
} from "./rsvp-labels";
import { RsvpTable } from "./rsvp-table";
import { useRsvpList } from "./use-rsvp-list";

const NO_FIELDS: RsvpCustomField[] = [];

const columns: ColumnDef<RsvpInvitation>[] = [
	{
		accessorKey: "email",
		header: "Email",
		cell: ({ row }) => <span className="text-sm">{row.original.email}</span>,
	},
	{
		accessorKey: "name",
		header: "Name",
		cell: ({ row }) => (
			<span className="font-medium">{row.original.name ?? "-"}</span>
		),
	},
	{
		accessorKey: "decline_reason",
		header: "Reason",
		cell: ({ row }) => (
			<p className="max-w-[18rem] whitespace-normal text-sm">
				{row.original.decline_reason ?? "-"}
			</p>
		),
	},
	{
		id: "ticket",
		header: "Ticket",
		cell: ({ row }) => <DeclinedTicket ticket={row.original.ticket} />,
	},
	{
		accessorKey: "responded_at",
		header: "Declined on",
		cell: ({ row }) => formatDateTime(row.original.responded_at),
	},
	{
		accessorKey: "responded_via",
		header: "Answered by",
		cell: ({ row }) => viaLabel(row.original),
	},
	{
		accessorKey: "phone",
		header: "Phone",
		cell: ({ row }) => row.original.phone ?? "-",
	},
];

function DeclinedCard({
	invitation,
	fields,
}: {
	invitation: RsvpInvitation;
	fields: RsvpCustomField[];
}) {
	return (
		<>
			<div>
				<p className="font-medium text-sm">{invitation.name ?? "-"}</p>
				<p className="break-all text-muted-foreground text-xs">
					{[invitation.email, invitation.phone].filter(Boolean).join(" · ")}
				</p>
				<CustomFieldLines fields={fields} invitation={invitation} />
			</div>
			{invitation.decline_reason && (
				<p className="text-sm">{invitation.decline_reason}</p>
			)}
			<DeclinedTicket ticket={invitation.ticket} />
			<p className="text-muted-foreground text-xs">
				{formatDateTime(invitation.responded_at)} by {viaLabel(invitation)}
			</p>
		</>
	);
}

export function DeclinedView({ eventId }: { eventId: string }) {
	const { query, exportReport, tableProps } = useRsvpList(eventId, "declined");
	const total = query.data?.summary.declined ?? 0;
	const customFields = query.data?.custom_fields ?? NO_FIELDS;
	const allColumns = useMemo(
		() => [...columns, ...customFieldColumns(customFields)],
		[customFields],
	);

	if (query.isLoading) return <LoadingState title="Loading declined list..." />;
	if (query.error) {
		return (
			<ErrorState
				title="Failed to load the declined list"
				description="Please try again."
				action={<Button onClick={() => query.refetch()}>Retry</Button>}
			/>
		);
	}

	return (
		<div>
			<div className="mb-4 flex flex-wrap items-center justify-between gap-2">
				<p className="text-muted-foreground text-sm">
					<span className="font-semibold text-foreground">{total}</span>{" "}
					{total === 1 ? "person" : "people"} declined, including those who
					never registered.
				</p>
				<ExportButton
					disabled={total === 0}
					pending={exportReport.isPending}
					onClick={() => exportReport.mutate()}
				/>
			</div>
			<RsvpTable
				{...tableProps}
				columns={allColumns}
				renderCard={(invitation) => (
					<DeclinedCard invitation={invitation} fields={customFields} />
				)}
				empty={{
					title: "Nobody declined",
					description: "People who decline their invitation show up here.",
				}}
			/>
		</div>
	);
}
