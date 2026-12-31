"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, KeyRound, Loader2, Mail, MessageCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { FormGroupContainer } from "@/components/admin-ui/form/form-group-container";
import { ErrorState, LoadingState } from "@/components/data-state";
import { Button } from "@/components/ui/button";
import { DateTimePicker } from "@/components/ui/datetime-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useConfirmDialog } from "@/hooks/use-confirm-dialog";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import {
	generateRsvpSecret,
	getRsvpSetting,
	type RsvpSetting,
	updateRsvpSetting,
} from "@/lib/api/rsvp-invitation";
import { API_BASE_URL } from "@/utils/rest-api";

export function RsvpSettingsForm({ eventId }: { eventId: string }) {
	const { data, error, refetch } = useQuery({
		queryKey: ["rsvp", eventId, "setting"],
		queryFn: () => getRsvpSetting(eventId),
		// A refetch must not replace what is being typed.
		refetchOnWindowFocus: false,
	});

	if (error) {
		return (
			<ErrorState
				title="Failed to load RSVP settings"
				description="Please try again."
				action={<Button onClick={() => refetch()}>Retry</Button>}
			/>
		);
	}
	if (!data) return <LoadingState title="Loading RSVP settings..." />;
	return <SettingsFields eventId={eventId} setting={data} />;
}

function SettingsFields({
	eventId,
	setting,
}: {
	eventId: string;
	setting: RsvpSetting;
}) {
	const queryClient = useQueryClient();
	const { openConfirm, closeDialog } = useConfirmDialog();
	const { copyToClipboard } = useCopyToClipboard();
	const [secret, setSecret] = useState<string | null>(null);
	const [values, setValues] = useState({
		registration_url: setting.registration_url ?? "",
		rsvp_page_url: setting.rsvp_page_url ?? "",
		email_subject: setting.email_subject ?? "",
		email_message: setting.email_message ?? "",
		whatsapp_webhook_url: setting.whatsapp_webhook_url ?? "",
	});
	const [deadline, setDeadline] = useState(
		setting.reply_deadline ? new Date(setting.reply_deadline) : undefined,
	);
	const set = (key: keyof typeof values) => (value: string) =>
		setValues((current) => ({ ...current, [key]: value }));
	const store = ({ webhook_secret: _, ...saved }: RsvpSetting) =>
		queryClient.setQueryData(["rsvp", eventId, "setting"], saved);

	const save = useMutation({
		mutationFn: () =>
			updateRsvpSetting(eventId, {
				...values,
				reply_deadline: deadline?.toISOString() ?? null,
			}),
		onSuccess: (saved) => {
			store(saved);
			toast.success("RSVP settings saved.");
		},
		onError: (error: Error) => toast.error(error.message),
	});
	const generate = useMutation({
		mutationFn: () => generateRsvpSecret(eventId),
		onSuccess: (saved) => {
			store(saved);
			setSecret(saved.webhook_secret ?? null);
		},
		onError: (error: Error) => toast.error(error.message),
	});

	function requestSecret() {
		if (!setting.secret_prefix) return generate.mutate();
		openConfirm({
			title: "Generate a new secret?",
			message:
				"The current secret stops working straight away. WhatsApp replies are refused until the new one is saved in your WhatsApp service.",
			confirmLabel: "Generate",
			type: "warning",
			rounded: "no-rounded",
			onConfirm: () => {
				generate.mutate();
				closeDialog();
			},
		});
	}

	const replyUrl = `${API_BASE_URL?.replace(/\/$/, "")}${setting.reply_webhook_path}`;

	return (
		<form
			className="space-y-8"
			onSubmit={(event) => {
				event.preventDefault();
				save.mutate();
			}}
		>
			<FormGroupContainer
				title={{
					icon: Mail,
					label: "Invitation",
					description: "What people receive, and where Accept takes them.",
				}}
			>
				<div className="space-y-5">
					<div className="space-y-1.5">
						<Label htmlFor="rsvp-subject">Email subject</Label>
						<Input
							id="rsvp-subject"
							className="rounded-none"
							maxLength={200}
							placeholder="You are invited to ..."
							value={values.email_subject}
							onChange={(event) => set("email_subject")(event.target.value)}
						/>
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="rsvp-message">Email message</Label>
						<Textarea
							id="rsvp-message"
							className="min-h-32 rounded-none"
							maxLength={5000}
							placeholder="You are invited to join us. Please let us know if you can make it."
							value={values.email_message}
							onChange={(event) => set("email_message")(event.target.value)}
						/>
						<p className="text-muted-foreground text-xs">
							The event date, venue and the Accept and Decline buttons are added
							for you.
						</p>
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="rsvp-page-url">Reply page</Label>
						<Input
							id="rsvp-page-url"
							type="url"
							className="rounded-none"
							placeholder="EventzFlow page (default)"
							value={values.rsvp_page_url}
							onChange={(event) => set("rsvp_page_url")(event.target.value)}
						/>
						<p className="text-muted-foreground text-xs">
							Where people accept or decline. Leave empty to use the EventzFlow
							page. If your event website has its own reply page, enter its
							address, such as https://your-event.com/rsvp. Links already sent
							keep their old address.
						</p>
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="rsvp-registration-url">Registration page</Label>
						<Input
							id="rsvp-registration-url"
							type="url"
							className="rounded-none"
							placeholder={setting.default_registration_url}
							value={values.registration_url}
							onChange={(event) => set("registration_url")(event.target.value)}
						/>
						<p className="text-muted-foreground text-xs">
							People who accept on the EventzFlow page go here to register. A
							reply page on your website uses its own registration. Leave empty
							to use{" "}
							<span className="break-all">
								{setting.default_registration_url}
							</span>
						</p>
					</div>
					<div className="space-y-1.5">
						<Label>Reply deadline</Label>
						<div className="flex flex-wrap gap-2">
							<DateTimePicker
								// Remounts when cleared: the picker keeps its own copy of the date.
								key={deadline ? "set" : "empty"}
								date={deadline}
								onDateChange={setDeadline}
								placeholder="No deadline"
							/>
							{deadline && (
								<Button
									type="button"
									variant="ghost"
									className="rounded-none"
									onClick={() => setDeadline(undefined)}
								>
									Clear
								</Button>
							)}
						</div>
						<p className="text-muted-foreground text-xs">
							After this, nobody can accept or decline. Without one, replies
							close when the event ends.
						</p>
					</div>
				</div>
			</FormGroupContainer>

			<FormGroupContainer
				title={{
					icon: MessageCircle,
					label: "WhatsApp",
					description:
						"Connects your WhatsApp service (SalesCatalyst), which sends the messages.",
				}}
			>
				<div className="space-y-5">
					<div className="space-y-1.5">
						<Label htmlFor="rsvp-webhook">Webhook address for sending</Label>
						<Input
							id="rsvp-webhook"
							type="url"
							className="rounded-none"
							placeholder="https://"
							value={values.whatsapp_webhook_url}
							onChange={(event) =>
								set("whatsapp_webhook_url")(event.target.value)
							}
						/>
						<p className="text-muted-foreground text-xs">
							EventzFlow calls this address once per person to be messaged.
						</p>
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="rsvp-reply-url">Address for replies</Label>
						<div className="flex gap-2">
							<Input
								id="rsvp-reply-url"
								readOnly
								className="rounded-none"
								value={replyUrl}
							/>
							<Button
								type="button"
								variant="outline"
								size="icon"
								className="shrink-0 rounded-none"
								aria-label="Copy the address for replies"
								onClick={() => copyToClipboard(replyUrl)}
							>
								<Copy className="size-4" />
							</Button>
						</div>
						<p className="text-muted-foreground text-xs">
							Your WhatsApp service sends each accept or decline here.
						</p>
					</div>
					<div className="space-y-1.5">
						<p className="font-medium text-sm">Signing secret</p>
						{secret ? (
							<div className="space-y-2 border border-amber-500 p-3">
								<p className="text-sm">
									Copy it now. It will not be shown again.
								</p>
								<div className="flex items-center gap-2">
									<code className="min-w-0 break-all text-xs">{secret}</code>
									<Button
										type="button"
										variant="outline"
										size="icon"
										className="shrink-0 rounded-none"
										aria-label="Copy the secret"
										onClick={() => copyToClipboard(secret)}
									>
										<Copy className="size-4" />
									</Button>
								</div>
							</div>
						) : (
							<p className="text-muted-foreground text-xs">
								{setting.secret_prefix
									? `Current secret starts with ${setting.secret_prefix}.`
									: "No secret yet. Replies are refused until there is one."}
							</p>
						)}
						<Button
							type="button"
							variant="outline"
							className="rounded-none"
							disabled={generate.isPending}
							onClick={requestSecret}
						>
							<KeyRound className="size-4" />
							{setting.secret_prefix
								? "Generate new secret"
								: "Generate secret"}
						</Button>
					</div>
				</div>
			</FormGroupContainer>

			<div className="flex justify-end border-t pt-4">
				<Button
					type="submit"
					className="rounded-none"
					disabled={save.isPending}
				>
					{save.isPending && <Loader2 className="size-4 animate-spin" />}
					Save settings
				</Button>
			</div>
		</form>
	);
}
