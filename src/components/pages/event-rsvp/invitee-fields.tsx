import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { RsvpCustomField } from "@/lib/api/rsvp-invitation";

export interface InviteeValues {
	email: string;
	name: string;
	phone: string;
	custom_fields_data: Record<string, string>;
}

export const BLANK_INVITEE: InviteeValues = {
	email: "",
	name: "",
	phone: "",
	custom_fields_data: {},
};

const BASE_FIELDS = [
	{ key: "email", label: "Email", type: "email", hint: null },
	{ key: "name", label: "Full name", type: "text", hint: null },
	{ key: "phone", label: "Phone", type: "tel", hint: "Needed for WhatsApp" },
] as const;

function Field({
	id,
	label,
	hint,
	type = "text",
	required,
	value,
	onChange,
}: {
	id: string;
	label: string;
	hint: string | null;
	type?: string;
	required?: boolean;
	value: string;
	onChange: (value: string) => void;
}) {
	return (
		<div className="space-y-1.5">
			<Label htmlFor={id}>
				{label}
				{required && <span className="text-destructive">*</span>}
			</Label>
			<Input
				id={id}
				type={type}
				required={required}
				className="rounded-none"
				aria-describedby={hint ? `${id}-hint` : undefined}
				value={value}
				onChange={(event) => onChange(event.target.value)}
			/>
			{hint && (
				<p id={`${id}-hint`} className="text-muted-foreground text-xs">
					{hint}
				</p>
			)}
		</div>
	);
}

/** Everything known about one invitee: the basics, then the event's own fields. */
export function InviteeFields({
	customFields,
	values,
	onChange,
}: {
	customFields: RsvpCustomField[];
	values: InviteeValues;
	onChange: (values: InviteeValues) => void;
}) {
	return (
		<div className="grid gap-4 sm:grid-cols-2">
			{BASE_FIELDS.map(({ key, ...field }) => (
				<Field
					key={key}
					id={`rsvp-${key}`}
					required={key === "email"}
					{...field}
					value={values[key]}
					onChange={(value) => onChange({ ...values, [key]: value })}
				/>
			))}
			{customFields.map(({ key, label, only_for }) => (
				<Field
					key={key}
					id={`rsvp-custom-${key}`}
					label={label}
					hint={only_for && `Only asked for: ${only_for}`}
					value={values.custom_fields_data[key] ?? ""}
					onChange={(value) =>
						onChange({
							...values,
							custom_fields_data: {
								...values.custom_fields_data,
								[key]: value,
							},
						})
					}
				/>
			))}
		</div>
	);
}
