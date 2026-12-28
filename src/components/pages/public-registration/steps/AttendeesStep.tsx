import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AttendeeFormRow } from "@/lib/public-registration/attendee-state";
import {
	attendeeFieldId,
	customFieldId,
	type RegistrationFields,
} from "@/lib/public-registration/fields";
import { cn } from "@/lib/utils";
import {
	FIELD_CLASS,
	PRIMARY_BUTTON_CLASS,
	StepActions,
	StepFrame,
} from "./StepFrame";

const LEGAL_LINK_CLASS =
	"font-medium text-primary underline underline-offset-2";

function RequiredMark() {
	return (
		<span aria-hidden className="text-destructive">
			*
		</span>
	);
}

function errorProps(id: string, message: string | undefined) {
	return {
		"aria-invalid": Boolean(message),
		"aria-describedby": message ? `${id}-error` : undefined,
	};
}

function FieldError({ id, message }: { id: string; message?: string }) {
	return message ? (
		<p id={`${id}-error`} className="text-destructive text-sm">
			{message}
		</p>
	) : null;
}

export function AttendeesStep({
	attendees,
	isGroup,
	minAttendees,
	maxAttendees,
	canAddAttendee,
	allowMultipleTicketsPerEmail,
	duplicateEmailIndexes,
	fieldErrors,
	registeredIds,
	fields,
	isEmailFixed,
	hasAcceptedTerms,
	canSubmit,
	onAcceptTerms,
	onUpdate,
	onUpdateCustomField,
	onAdd,
	onRemove,
	onBack,
	onSubmit,
}: {
	attendees: AttendeeFormRow[];
	isGroup: boolean;
	minAttendees: number;
	maxAttendees: number | null;
	canAddAttendee: boolean;
	allowMultipleTicketsPerEmail: boolean;
	duplicateEmailIndexes: Set<number>;
	/** Keyed by input id. */
	fieldErrors: Record<string, string>;
	/** Rows that already have a ticket after a partly failed submission. */
	registeredIds: Set<string>;
	fields: RegistrationFields;
	/** The first email was entered, and checked, on the email step. */
	isEmailFixed: boolean;
	hasAcceptedTerms: boolean;
	canSubmit: boolean;
	onAcceptTerms: (accepted: boolean) => void;
	onUpdate: (index: number, key: keyof AttendeeFormRow, value: string) => void;
	onUpdateCustomField: (index: number, key: string, value: string) => void;
	onAdd: () => void;
	onRemove: (index: number) => void;
	onBack?: () => void;
	onSubmit: (event: FormEvent) => void;
}) {
	return (
		<StepFrame
			title={isGroup ? "Who's coming?" : "Your details"}
			description={
				isGroup
					? `Add ${minAttendees}${maxAttendees ? ` to ${maxAttendees}` : " or more"} people to this registration.`
					: "This is how you'll appear on your ticket."
			}
		>
			<form onSubmit={onSubmit}>
				<div className="divide-y">
					{attendees.map((attendee, index) => {
						const isRequired = index === 0 || !allowMultipleTicketsPerEmail;
						const isPhoneRequired = isRequired && fields.phone.required;
						const fieldId = (name: string) =>
							attendeeFieldId(name, attendee.row_id);
						const isRegistered = registeredIds.has(attendee.row_id);
						const emailError = duplicateEmailIndexes.has(index)
							? "Another person already uses this email."
							: fieldErrors[fieldId("email")];
						const nameError = fieldErrors[fieldId("name")];
						const phoneError = fieldErrors[fieldId("phone")];

						return (
							<fieldset
								key={attendee.row_id}
								disabled={isRegistered}
								className={cn("min-w-0", isGroup && "py-8 first:pt-0")}
							>
								<legend className="sr-only">Person {index + 1}</legend>
								{isGroup ? (
									<div className="mb-4 flex h-9 items-center justify-between">
										<p aria-hidden className="font-semibold text-lg">
											Person {index + 1}
										</p>
										{isRegistered ? (
											<p className="font-medium text-primary">Registered</p>
										) : attendees.length > minAttendees ? (
											<Button
												type="button"
												variant="ghost"
												aria-label={`Remove person ${index + 1}`}
												onClick={() => onRemove(index)}
												className="text-destructive hover:text-destructive"
											>
												Remove
											</Button>
										) : null}
									</div>
								) : null}

								<div className="grid gap-5 sm:grid-cols-2">
									<div className="space-y-2 sm:col-span-2">
										<Label htmlFor={fieldId("name")}>
											{fields.name.label}{" "}
											{isRequired && fields.name.required ? (
												<RequiredMark />
											) : null}
										</Label>
										<Input
											id={fieldId("name")}
											autoComplete={index === 0 ? "name" : "off"}
											value={attendee.attendee_name}
											onChange={(event) =>
												onUpdate(index, "attendee_name", event.target.value)
											}
											{...errorProps(fieldId("name"), nameError)}
											className={FIELD_CLASS}
											required={isRequired && fields.name.required}
										/>
										<FieldError id={fieldId("name")} message={nameError} />
									</div>

									<div className="space-y-2">
										<Label htmlFor={fieldId("email")}>
											{fields.email.label}{" "}
											{isRequired && fields.email.required ? (
												<RequiredMark />
											) : null}
										</Label>
										<Input
											id={fieldId("email")}
											type="email"
											autoComplete={index === 0 ? "email" : "off"}
											value={attendee.attendee_email}
											readOnly={isEmailFixed && index === 0}
											onChange={(event) =>
												onUpdate(index, "attendee_email", event.target.value)
											}
											{...errorProps(fieldId("email"), emailError)}
											className={cn(
												FIELD_CLASS,
												isEmailFixed &&
													index === 0 &&
													"border-input bg-primary/15 text-foreground shadow-none dark:bg-primary/15",
											)}
											required={isRequired && fields.email.required}
										/>
										<FieldError id={fieldId("email")} message={emailError} />
									</div>

									<div className="space-y-2">
										<Label htmlFor={fieldId("phone")}>
											{fields.phone.label}{" "}
											{isPhoneRequired ? <RequiredMark /> : null}
										</Label>
										<Input
											id={fieldId("phone")}
											type="tel"
											autoComplete={index === 0 ? "tel" : "off"}
											placeholder="+60 12 345 6789"
											value={attendee.attendee_phone}
											onChange={(event) =>
												onUpdate(index, "attendee_phone", event.target.value)
											}
											{...errorProps(fieldId("phone"), phoneError)}
											className={FIELD_CLASS}
											required={isPhoneRequired}
										/>
										<FieldError id={fieldId("phone")} message={phoneError} />
									</div>

									{fields.custom.map(({ key, label, required }) => {
										const id = customFieldId(key, attendee.row_id);
										const isFieldRequired = isRequired && Boolean(required);
										return (
											<div key={key} className="flex flex-col gap-2">
												<Label htmlFor={id} className="leading-snug">
													{label} {isFieldRequired ? <RequiredMark /> : null}
												</Label>
												<Input
													id={id}
													value={attendee.custom_fields_data[key] ?? ""}
													onChange={(event) =>
														onUpdateCustomField(index, key, event.target.value)
													}
													{...errorProps(id, fieldErrors[id])}
													className={cn(FIELD_CLASS, "mt-auto")}
													required={isFieldRequired}
												/>
												<FieldError id={id} message={fieldErrors[id]} />
											</div>
										);
									})}
								</div>
							</fieldset>
						);
					})}
				</div>

				{canAddAttendee ? (
					<Button
						type="button"
						variant="outline"
						onClick={onAdd}
						className="h-12 w-full rounded-lg text-base"
					>
						Add another person
					</Button>
				) : null}

				<div className="mt-8 flex items-start gap-3 border-t pt-6">
					<Checkbox
						id="registration-legal-consent"
						checked={hasAcceptedTerms}
						onCheckedChange={(checked) => onAcceptTerms(checked === true)}
						aria-required="true"
						className="mt-0.5 size-5"
					/>
					<label
						htmlFor="registration-legal-consent"
						className="cursor-pointer text-sm leading-relaxed"
					>
						I agree to the{" "}
						<a
							href="/terms-and-conditions"
							target="_blank"
							rel="noopener noreferrer"
							className={LEGAL_LINK_CLASS}
						>
							Terms &amp; Conditions
						</a>{" "}
						and{" "}
						<a
							href="/privacy-policy"
							target="_blank"
							rel="noopener noreferrer"
							className={LEGAL_LINK_CLASS}
						>
							Privacy Policy
						</a>
						. <RequiredMark />
					</label>
				</div>

				<StepActions onBack={onBack}>
					<Button
						type="submit"
						disabled={!canSubmit}
						className={PRIMARY_BUTTON_CLASS}
					>
						Review details
					</Button>
				</StepActions>
			</form>
		</StepFrame>
	);
}
