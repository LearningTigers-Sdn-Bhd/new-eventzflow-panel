import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import type {
	RsvpCustomField,
	RsvpGroup,
	RsvpInvitation,
} from "@/lib/api/rsvp-invitation";
import { cn } from "@/lib/utils";

export const RSVP_GROUPS: { value: RsvpGroup; label: string; tone: string }[] =
	[
		{ value: "no_reply", label: "No reply", tone: "bg-slate-500" },
		{
			value: "accepted",
			label: "Accepted, not registered",
			tone: "bg-amber-600",
		},
		{ value: "registered", label: "Registered", tone: "bg-green-600" },
		{ value: "declined", label: "Declined", tone: "bg-red-600" },
	];

export function RsvpBadge({ group }: { group: RsvpGroup }) {
	const meta = RSVP_GROUPS.find(({ value }) => value === group);
	return (
		<Badge
			variant="outline"
			className={cn(
				"rounded-none border-transparent px-2 py-0.5 font-bold text-white text-xs",
				meta?.tone,
			)}
		>
			{meta?.label}
		</Badge>
	);
}

const VIA_LABELS = {
	email: "Email",
	whatsapp: "WhatsApp",
	registration: "Registration",
} as const;

export const viaLabel = ({ responded_via }: RsvpInvitation) =>
	responded_via ? VIA_LABELS[responded_via] : "-";

/** What happened to the ticket of someone who declined. */
export function DeclinedTicket({ ticket }: Pick<RsvpInvitation, "ticket">) {
	if (!ticket) return <span className="text-sm">Not registered</span>;
	if (!ticket.still_valid) return <span className="text-sm">Cancelled</span>;
	return (
		<div className="text-sm">
			<p className="font-semibold text-amber-700 dark:text-amber-400">
				Still valid
			</p>
			<p className="max-w-[14rem] whitespace-normal text-muted-foreground text-xs">
				Paid, or its email is on several tickets. Check it on the Tickets page.
			</p>
		</div>
	);
}

const customColumnId = (key: string) => `custom_${key}`;

export const customFieldColumns = (
	fields: RsvpCustomField[],
): ColumnDef<RsvpInvitation>[] =>
	fields.map(({ key, label }) => ({
		id: customColumnId(key),
		header: label,
		cell: ({ row }) => (
			<p className="max-w-[18rem] whitespace-normal text-sm">
				{row.original.custom_fields_data[key] ?? "-"}
			</p>
		),
	}));

/** Fields only some ticket types ask for start hidden; the Columns menu shows them. */
export const hiddenCustomColumns = (fields: RsvpCustomField[]) =>
	Object.fromEntries(
		fields
			.filter(({ only_for }) => only_for)
			.map(({ key }) => [customColumnId(key), false]),
	);

export function CustomFieldLines({
	fields,
	invitation,
}: {
	fields: RsvpCustomField[];
	invitation: RsvpInvitation;
}) {
	return fields
		.filter(({ key }) => invitation.custom_fields_data[key])
		.map(({ key, label }) => (
			<p key={key} className="text-muted-foreground text-xs">
				{label}: {invitation.custom_fields_data[key]}
			</p>
		));
}
