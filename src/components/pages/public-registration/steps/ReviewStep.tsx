import { Button } from "@/components/ui/button";
import type { PublicTicketTypeItem } from "@/lib/api/public-registration";
import type { AttendeeFormRow } from "@/lib/public-registration/attendee-state";
import type { RegistrationFields } from "@/lib/public-registration/fields";
import { RegistrationNotice } from "../RegistrationNotice";
import { PRIMARY_BUTTON_CLASS, StepActions, StepFrame } from "./StepFrame";

function ReviewRow({ label, value }: { label: string; value: string }) {
	return (
		<div className="grid gap-0.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4">
			<dt className="text-muted-foreground text-sm sm:text-base">{label}</dt>
			<dd className="break-words font-medium">{value || "–"}</dd>
		</div>
	);
}

export function ReviewStep({
	ticketType,
	waitingList,
	price,
	priceDetail,
	error,
	attendees,
	isGroup,
	fields,
	isSubmitting,
	onBack,
	onSubmit,
}: {
	ticketType: PublicTicketTypeItem | null;
	waitingList: boolean;
	price: string;
	priceDetail: string | null;
	error: string | null;
	attendees: AttendeeFormRow[];
	isGroup: boolean;
	fields: RegistrationFields;
	isSubmitting: boolean;
	onBack: () => void;
	onSubmit: () => void;
}) {
	return (
		<StepFrame
			title="Check your details"
			description="Check the names and email addresses before you submit."
		>
			<div className="divide-y overflow-hidden rounded-2xl border bg-card shadow-xs">
				<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-primary/5 p-4 sm:p-6">
					<div className="min-w-0">
						<p className="text-muted-foreground text-sm">
							{attendees.length} {attendees.length === 1 ? "ticket" : "tickets"}
						</p>
						<p className="font-semibold text-lg">{ticketType?.name ?? "–"}</p>
						{priceDetail ? (
							<p className="text-muted-foreground">{priceDetail}</p>
						) : null}
					</div>
					<div className="ml-auto text-right">
						{!waitingList && (
							<p className="text-muted-foreground text-sm">Total</p>
						)}
						<p className="font-bold text-lg text-primary tabular-nums">
							{price}
						</p>
					</div>
				</div>

				{attendees.map((attendee, index) => (
					<div key={attendee.row_id} className="p-4 sm:p-6">
						{isGroup ? (
							<h3 className="mb-3 font-semibold">Person {index + 1}</h3>
						) : null}
						<dl className="space-y-3">
							<ReviewRow
								label={fields.name.label}
								value={attendee.attendee_name}
							/>
							<ReviewRow
								label={fields.email.label}
								value={attendee.attendee_email}
							/>
							{attendee.attendee_phone && (
								<ReviewRow
									label={fields.phone.label}
									value={attendee.attendee_phone}
								/>
							)}
							{fields.custom.map(({ key, label }) => (
								<ReviewRow
									key={key}
									label={label}
									value={attendee.custom_fields_data[key] ?? ""}
								/>
							))}
						</dl>
					</div>
				))}
			</div>

			{error ? (
				<div className="mt-6">
					<RegistrationNotice title="Registration not finished">
						{error}
					</RegistrationNotice>
				</div>
			) : null}

			<StepActions onBack={onBack} backDisabled={isSubmitting}>
				<Button
					type="button"
					onClick={onSubmit}
					disabled={isSubmitting || !ticketType}
					className={PRIMARY_BUTTON_CLASS}
				>
					{isSubmitting
						? "Submitting…"
						: waitingList
							? "Join waiting list"
							: "Submit registration"}
				</Button>
			</StepActions>
		</StepFrame>
	);
}
