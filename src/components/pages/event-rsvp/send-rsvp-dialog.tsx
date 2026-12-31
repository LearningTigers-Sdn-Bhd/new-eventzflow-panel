"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
	deliverRsvp,
	previewRsvpSend,
	type RsvpChannel,
	type RsvpGroup,
} from "@/lib/api/rsvp-invitation";

const CHANNELS: { value: RsvpChannel; label: string }[] = [
	{ value: "email", label: "Email" },
	{ value: "whatsapp", label: "WhatsApp (people with a phone number)" },
];

const REMINDERS: { value: RsvpGroup; label: string }[] = [
	{ value: "no_reply", label: "never replied" },
	{ value: "accepted", label: "accepted but never registered" },
	{ value: "registered", label: "already registered" },
	{ value: "declined", label: "declined" },
];

const people = (count: number) =>
	`${count} ${count === 1 ? "person" : "people"}`;

/** Mounted only while open, so it always starts from the current selection. */
export function SendRsvpDialog({
	eventId,
	selectedIds,
	onClose,
	onSent,
}: {
	eventId: string;
	selectedIds: number[];
	onClose: () => void;
	onSent: () => void;
}) {
	const [channels, setChannels] = useState<RsvpChannel[]>(["email"]);
	const [remind, setRemind] = useState<RsvpGroup[]>([]);
	const [confirming, setConfirming] = useState(false);
	const ids = selectedIds.length > 0 ? selectedIds : undefined;
	const preview = useQuery({
		queryKey: ["rsvp", eventId, "send-preview", ids],
		queryFn: () => previewRsvpSend(eventId, ids),
		// Who was already messaged changes with every send.
		staleTime: 0,
		gcTime: 0,
	});
	const invitations = preview.data?.invitations ?? 0;
	const remindable = preview.data?.reminders ?? {};
	const reminders = remind.reduce(
		(total, group) => total + (remindable[group] ?? 0),
		0,
	);
	const summaryText = [
		invitations > 0 && `${invitations} new`,
		reminders > 0 &&
			`${reminders} ${reminders === 1 ? "reminder" : "reminders"}`,
	]
		.filter(Boolean)
		.join(" + ");

	const send = useMutation({
		mutationFn: () =>
			deliverRsvp(eventId, {
				channels,
				ids,
				remind,
			}),
		onSuccess: (queued) => {
			const parts = [
				channels.includes("email") && `${queued.email} by email`,
				channels.includes("whatsapp") && `${queued.whatsapp} by WhatsApp`,
			].filter(Boolean);
			toast.success(`Sending: ${parts.join(", ")}.`, {
				description: queued.without_phone
					? `${queued.without_phone} have no phone number for WhatsApp.`
					: undefined,
			});
			onSent();
			onClose();
		},
		onError: (error: Error) => toast.error(error.message),
	});

	if (confirming) {
		return (
			<Dialog open onOpenChange={(open) => !open && onClose()}>
				<DialogContent className="rounded-none sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Send a reminder to {people(reminders)}?</DialogTitle>
						<DialogDescription>
							{reminders === 1 ? "This person has" : "These people have"}{" "}
							already been invited or replied. This sends them another message.
							{invitations > 0 &&
								` ${people(invitations)} will also get a first invitation.`}
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button
							variant="outline"
							className="rounded-none"
							disabled={send.isPending}
							onClick={() => setConfirming(false)}
						>
							Go back
						</Button>
						<Button
							className="rounded-none"
							disabled={send.isPending}
							onClick={() => send.mutate()}
						>
							{send.isPending && <Loader2 className="size-4 animate-spin" />}
							Yes, send {summaryText}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		);
	}

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="rounded-none sm:max-w-md">
				<DialogHeader>
					<DialogTitle>
						{ids
							? `Send to ${people(ids.length)} you selected`
							: "Send invitations"}
					</DialogTitle>
					<DialogDescription>
						New people get an invitation. Nobody gets a second message unless
						you tick a reminder.
					</DialogDescription>
				</DialogHeader>
				<fieldset className="space-y-3">
					<legend className="mb-2 font-medium text-sm">Send by</legend>
					{CHANNELS.map(({ value, label }) => (
						<div key={value} className="flex items-center gap-3">
							<Checkbox
								id={`rsvp-channel-${value}`}
								className="rounded-none"
								checked={channels.includes(value)}
								onCheckedChange={(checked) =>
									setChannels(
										checked
											? [...channels, value]
											: channels.filter((channel) => channel !== value),
									)
								}
							/>
							<Label htmlFor={`rsvp-channel-${value}`} className="font-normal">
								{label}
							</Label>
						</div>
					))}
				</fieldset>
				<div className="space-y-3 border border-dashed p-3 text-sm">
					{preview.isError ? (
						<div className="flex items-center justify-between gap-3">
							<p role="alert" className="text-destructive">
								Could not check who was already invited.
							</p>
							<Button
								variant="outline"
								size="sm"
								className="rounded-none"
								onClick={() => preview.refetch()}
							>
								Try again
							</Button>
						</div>
					) : (
						<p role="status" className="font-medium">
							{preview.isPending
								? "Checking who was already invited..."
								: invitations > 0
									? `${people(invitations)} will be invited`
									: "No new people to invite"}
						</p>
					)}
					{Object.keys(remindable).length > 0 && (
						<fieldset className="space-y-3">
							<legend className="mb-2 text-muted-foreground">
								Also send a reminder to (optional)
							</legend>
							{REMINDERS.filter(({ value }) => remindable[value]).map(
								({ value, label }) => (
									<div key={value} className="flex items-start gap-3">
										<Checkbox
											id={`rsvp-remind-${value}`}
											className="mt-0.5 rounded-none"
											checked={remind.includes(value)}
											onCheckedChange={(checked) =>
												setRemind(
													checked
														? [...remind, value]
														: remind.filter((group) => group !== value),
												)
											}
										/>
										<Label
											htmlFor={`rsvp-remind-${value}`}
											className="font-normal leading-normal"
										>
											{remindable[value]} who {label}
										</Label>
									</div>
								),
							)}
						</fieldset>
					)}
				</div>
				<DialogFooter>
					<Button variant="outline" className="rounded-none" onClick={onClose}>
						Cancel
					</Button>
					<Button
						className="rounded-none"
						disabled={
							channels.length === 0 ||
							invitations + reminders === 0 ||
							preview.isFetching ||
							send.isPending
						}
						onClick={() =>
							reminders > 0 ? setConfirming(true) : send.mutate()
						}
					>
						{send.isPending ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<Send className="size-4" />
						)}
						{summaryText ? `Send ${summaryText}` : "Send"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
