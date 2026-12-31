"use client";

import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	type RsvpCustomField,
	type RsvpInvitation,
	updateInvitee,
	updateInviteeSchema,
} from "@/lib/api/rsvp-invitation";
import { InviteeFields, type InviteeValues } from "./invitee-fields";

/** Mount with `key={invitation.id}` so the fields start from that person. */
export function EditInviteeDialog({
	eventId,
	customFields,
	invitation,
	onClose,
	onSaved,
}: {
	eventId: string;
	customFields: RsvpCustomField[];
	invitation: RsvpInvitation;
	onClose: () => void;
	onSaved: () => void;
}) {
	const [values, setValues] = useState<InviteeValues>({
		email: invitation.email,
		name: invitation.name ?? "",
		phone: invitation.phone ?? "",
		custom_fields_data: invitation.custom_fields_data,
	});
	const save = useMutation({
		mutationFn: () => updateInvitee(eventId, invitation.id, values),
		onSuccess: () => {
			toast.success("Saved.");
			onSaved();
			onClose();
		},
		onError: (error: Error) => toast.error(error.message),
	});

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="max-h-[90dvh] overflow-y-auto rounded-none sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle>Edit invitee</DialogTitle>
					<DialogDescription>
						If you change the email address or phone number, the link already
						sent there stops working. Send a new invitation afterwards.
					</DialogDescription>
				</DialogHeader>
				<form
					className="space-y-6"
					onSubmit={(event) => {
						event.preventDefault();
						const problem = updateInviteeSchema.safeParse(values).error;
						if (problem) return toast.error(problem.issues[0].message);
						save.mutate();
					}}
				>
					<InviteeFields
						customFields={customFields}
						values={values}
						onChange={setValues}
					/>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							className="rounded-none"
							onClick={onClose}
						>
							Cancel
						</Button>
						<Button
							type="submit"
							className="rounded-none"
							disabled={save.isPending}
						>
							{save.isPending && <Loader2 className="size-4 animate-spin" />}
							Save
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
