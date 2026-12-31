"use client";

import { useMutation } from "@tanstack/react-query";
import type { ColumnDef, RowSelectionState } from "@tanstack/react-table";
import {
	Copy,
	type LucideIcon,
	Pencil,
	Send,
	Trash2,
	UserPlus,
} from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { toast } from "sonner";
import { ErrorState, LoadingState } from "@/components/data-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { useConfirmDialog } from "@/hooks/use-confirm-dialog";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import {
	deleteInvitee,
	type RsvpCustomField,
	type RsvpGroup,
	type RsvpInvitation,
} from "@/lib/api/rsvp-invitation";
import { formatDateTime } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import { AddInviteesDialog } from "./add-invitees-dialog";
import { EditInviteeDialog } from "./edit-invitee-dialog";
import { ExportButton } from "./export-button";
import {
	CustomFieldLines,
	customFieldColumns,
	RSVP_GROUPS,
	RsvpBadge,
	viaLabel,
} from "./rsvp-labels";
import { RsvpTable } from "./rsvp-table";
import { SendRsvpDialog } from "./send-rsvp-dialog";
import { useRsvpList } from "./use-rsvp-list";

const NO_FIELDS: RsvpCustomField[] = [];

const EMAIL_PROBLEMS: Partial<
	Record<NonNullable<RsvpInvitation["email_status"]>, string>
> = {
	failed: "Email failed",
	bounced: "Email bounced: check the address",
	suppressed: "Email blocked: this address refused earlier emails",
	skipped: "Email not sent: turned off in email settings",
};

function EmailStatus({
	invitation: { email_status, email_sent_at },
}: {
	invitation: RsvpInvitation;
}) {
	if (!email_status) return null;
	const problem = EMAIL_PROBLEMS[email_status];
	if (problem)
		return (
			<p className="max-w-[16rem] whitespace-normal text-destructive">
				{problem}
			</p>
		);
	const sending = email_status === "queued" || email_status === "sending";
	return <p>Email: {sending ? "sending" : formatDateTime(email_sent_at)}</p>;
}

function SentStatus({ invitation }: { invitation: RsvpInvitation }) {
	const { email_status, whatsapp_status, whatsapp_sent_at, whatsapp_error } =
		invitation;
	if (!email_status && !whatsapp_status)
		return <span className="text-muted-foreground text-xs">Not sent</span>;
	return (
		<div className="space-y-0.5 text-xs">
			<EmailStatus invitation={invitation} />
			{whatsapp_status === "failed" ? (
				<p className="max-w-[16rem] whitespace-normal text-destructive">
					WhatsApp failed{whatsapp_error ? `: ${whatsapp_error}` : ""}
				</p>
			) : (
				whatsapp_status && (
					<p>
						WhatsApp:{" "}
						{whatsapp_status === "queued"
							? "sending"
							: formatDateTime(whatsapp_sent_at)}
					</p>
				)
			)}
		</div>
	);
}

function Answer({ invitation }: { invitation: RsvpInvitation }) {
	return (
		<div className="space-y-1">
			<RsvpBadge group={invitation.group} />
			{invitation.responded_at && (
				<p className="text-muted-foreground text-xs">
					{formatDateTime(invitation.responded_at)} by {viaLabel(invitation)}
				</p>
			)}
		</div>
	);
}

function Person({ invitation }: { invitation: RsvpInvitation }) {
	return (
		<div className="min-w-0">
			<p className="font-medium text-sm">{invitation.name ?? "-"}</p>
			<p className="break-all text-muted-foreground text-xs">
				{[invitation.email, invitation.phone].filter(Boolean).join(" · ")}
			</p>
		</div>
	);
}

/** An icon button that names itself on hover and keyboard focus. */
function RowAction({
	label,
	who,
	icon: Icon,
	className,
	onClick,
}: {
	label: string;
	who: string;
	icon: LucideIcon;
	className?: string;
	onClick: () => void;
}) {
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<Button
					variant="ghost"
					size="icon"
					className={cn("rounded-none", className)}
					aria-label={`${label}: ${who}`}
					onClick={onClick}
				>
					<Icon className="size-4" />
				</Button>
			</TooltipTrigger>
			<TooltipContent className="rounded-none">{label}</TooltipContent>
		</Tooltip>
	);
}

function buildColumns(
	canManage: boolean,
	customFields: RsvpCustomField[],
	renderActions: (invitation: RsvpInvitation) => ReactNode,
): ColumnDef<RsvpInvitation>[] {
	const select: ColumnDef<RsvpInvitation> = {
		id: "select",
		size: 40,
		enableHiding: false,
		header: ({ table }) => (
			<Checkbox
				className="rounded-none"
				aria-label="Select everyone on this page"
				checked={
					table.getIsAllPageRowsSelected() ||
					(table.getIsSomePageRowsSelected() && "indeterminate")
				}
				onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
			/>
		),
		cell: ({ row }) => (
			<Checkbox
				className="rounded-none"
				aria-label={`Select ${row.original.email}`}
				checked={row.getIsSelected()}
				onCheckedChange={(value) => row.toggleSelected(!!value)}
			/>
		),
	};
	return [
		...(canManage ? [select] : []),
		{
			accessorKey: "email",
			header: "Person",
			cell: ({ row }) => <Person invitation={row.original} />,
		},
		{
			accessorKey: "group",
			header: "Answer",
			cell: ({ row }) => <Answer invitation={row.original} />,
		},
		{
			accessorKey: "email_sent_at",
			header: "Sent",
			cell: ({ row }) => <SentStatus invitation={row.original} />,
		},
		...customFieldColumns(customFields),
		{
			id: "actions",
			size: 150,
			enableHiding: false,
			meta: { sticky: "right" },
			header: "Actions",
			cell: ({ row }) => renderActions(row.original),
		},
	];
}

export function RsvpInvitationsView({
	eventId,
	canManage,
}: {
	eventId: string;
	/** Org owners add, send, edit and delete. Event admins look and export. */
	canManage: boolean;
}) {
	const [group, setGroup] = useState<RsvpGroup | undefined>();
	const [selection, setSelection] = useState<RowSelectionState>({});
	const [dialog, setDialog] = useState<"add" | "send" | null>(null);
	const [editing, setEditing] = useState<RsvpInvitation | null>(null);
	const { query, exportReport, toFirstPage, refresh, tableProps } = useRsvpList(
		eventId,
		group,
	);
	const { openConfirm, closeDialog } = useConfirmDialog();
	const { copyToClipboard } = useCopyToClipboard({
		successMessage: "Personal link copied",
	});
	const selectedIds = Object.keys(selection)
		.filter((id) => selection[id])
		.map(Number);

	const remove = useMutation({
		mutationFn: (id: number) => deleteInvitee(eventId, id),
		onSuccess: (_, id) => {
			toast.success("Removed from the list.");
			setSelection(({ [id]: _removed, ...rest }) => rest);
			refresh();
		},
		onError: (error: Error) => toast.error(error.message),
	});

	function renderActions(invitation: RsvpInvitation) {
		const who = invitation.name ?? invitation.email;
		return (
			<div className="flex items-center gap-1">
				<RowAction
					label="Copy personal RSVP link"
					who={who}
					icon={Copy}
					onClick={() => copyToClipboard(invitation.link)}
				/>
				{canManage && (
					<>
						<RowAction
							label="Edit details"
							who={who}
							icon={Pencil}
							onClick={() => setEditing(invitation)}
						/>
						<RowAction
							label="Remove from list"
							who={who}
							icon={Trash2}
							className="text-destructive"
							onClick={() =>
								openConfirm({
									title: "Remove this person?",
									message: `${who} and their answer are deleted, and their personal link stops working. Any ticket they have stays valid.`,
									confirmLabel: "Remove",
									type: "destructive",
									rounded: "no-rounded",
									onConfirm: () => {
										remove.mutate(invitation.id);
										closeDialog();
									},
								})
							}
						/>
					</>
				)}
			</div>
		);
	}

	const customFields = query.data?.custom_fields ?? NO_FIELDS;
	// biome-ignore lint/correctness/useExhaustiveDependencies: the actions only close over stable setters and hooks
	const columns = useMemo(
		() => buildColumns(canManage, customFields, renderActions),
		[canManage, customFields],
	);

	if (query.isLoading) return <LoadingState title="Loading invitations..." />;
	if (query.error || !query.data) {
		return (
			<ErrorState
				title="Failed to load invitations"
				description="Please try again."
				action={<Button onClick={() => query.refetch()}>Retry</Button>}
			/>
		);
	}
	const { summary } = query.data;

	function filterBy(next: RsvpGroup | undefined) {
		setGroup(next);
		toFirstPage();
	}

	return (
		<div>
			<div className="mb-4 flex flex-wrap items-center gap-2">
				{[{ value: undefined, label: "All" }, ...RSVP_GROUPS].map(
					({ value, label }) => (
						<Button
							key={label}
							variant={group === value ? "default" : "outline"}
							size="sm"
							className="rounded-none"
							aria-pressed={group === value}
							onClick={() => filterBy(value)}
						>
							{label} · {summary[value ?? "total"]}
						</Button>
					),
				)}
				<div className="flex flex-wrap items-center gap-2 sm:ml-auto">
					<ExportButton
						disabled={summary.total === 0}
						pending={exportReport.isPending}
						onClick={() => exportReport.mutate()}
					/>
					{canManage && (
						<>
							<Button
								variant="outline"
								size="sm"
								className="rounded-none"
								onClick={() => setDialog("add")}
							>
								<UserPlus className="size-4" />
								Add people
							</Button>
							<Button
								size="sm"
								className="rounded-none"
								disabled={summary.total === 0}
								onClick={() => setDialog("send")}
							>
								<Send className="size-4" />
								Send{selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}
							</Button>
						</>
					)}
				</div>
			</div>

			<RsvpTable
				{...tableProps}
				columns={columns}
				selection={selection}
				onSelectionChange={canManage ? setSelection : undefined}
				renderCard={(invitation) => (
					<>
						<div className="flex items-start gap-3">
							{canManage && (
								<Checkbox
									className="mt-0.5 rounded-none"
									aria-label={`Select ${invitation.email}`}
									checked={Boolean(selection[invitation.id])}
									onCheckedChange={(checked) =>
										setSelection({ ...selection, [invitation.id]: !!checked })
									}
								/>
							)}
							<Person invitation={invitation} />
						</div>
						<CustomFieldLines fields={customFields} invitation={invitation} />
						<Answer invitation={invitation} />
						<SentStatus invitation={invitation} />
						{renderActions(invitation)}
					</>
				)}
				empty={{
					title: "No one here yet",
					description: canManage
						? "Add people, then send them an invitation."
						: "Invited people show up here.",
				}}
			/>

			{dialog === "add" && (
				<AddInviteesDialog
					eventId={eventId}
					customFields={customFields}
					onClose={() => setDialog(null)}
					onAdded={refresh}
				/>
			)}
			{dialog === "send" && (
				<SendRsvpDialog
					eventId={eventId}
					selectedIds={selectedIds}
					onClose={() => setDialog(null)}
					onSent={() => {
						setSelection({});
						refresh();
						// Sending runs in the background, so look again for the result.
						setTimeout(refresh, 5000);
					}}
				/>
			)}
			{editing && (
				<EditInviteeDialog
					key={editing.id}
					customFields={customFields}
					eventId={eventId}
					invitation={editing}
					onClose={() => setEditing(null)}
					onSaved={refresh}
				/>
			)}
		</div>
	);
}
