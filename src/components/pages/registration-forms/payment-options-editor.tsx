import { useId } from "react";
import { InputLabel } from "@/components/admin-ui/form/input-label";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { PaymentOptions } from "@/lib/public-registration/payment-options";

const SWITCHES = [
	{
		key: "online",
		label: "Online payment",
		hint: "Card, FPX and e-wallet through Razorpay. Tickets are confirmed automatically.",
	},
	{
		key: "manual",
		label: "Bank transfer",
		hint: "People transfer to your account and upload a receipt. You confirm each one in Pending Tickets.",
	},
	{
		key: "pay_later",
		label: "Allow pay later",
		hint: "People can register first and pay afterwards with any method above. A place isn't held until payment is confirmed.",
	},
] as const;

const BANK_FIELDS = [
	{ key: "bank_name", label: "Bank name", placeholder: "Maybank" },
	{ key: "account_name", label: "Account name", placeholder: "Acme Sdn Bhd" },
	{
		key: "account_number",
		label: "Account number",
		placeholder: "514012345678",
	},
] as const;

export function PaymentOptionsEditor({
	value,
	errors,
	onChange,
	disabled,
}: {
	value: PaymentOptions;
	errors: Partial<Record<keyof PaymentOptions, string>>;
	onChange: (value: PaymentOptions) => void;
	disabled: boolean;
}) {
	const id = useId();

	return (
		<div className="space-y-4 rounded-none border bg-muted/20 p-4 md:p-5">
			<div>
				<Label className="font-medium text-sm">Payment</Label>
				<p className="text-muted-foreground text-xs">
					How people pay for tickets that have a price.
				</p>
			</div>
			{SWITCHES.map(({ key, label, hint }) => (
				<div key={key} className="space-y-3">
					<div className="flex items-start gap-2">
						<Checkbox
							id={`${id}-${key}`}
							aria-describedby={`${id}-${key}-hint`}
							checked={value[key]}
							onCheckedChange={(next) =>
								onChange({ ...value, [key]: next === true })
							}
							disabled={disabled}
							className="mt-0.5"
						/>
						<div>
							<label
								htmlFor={`${id}-${key}`}
								className="cursor-pointer font-medium text-sm"
							>
								{label}
							</label>
							<p
								id={`${id}-${key}-hint`}
								className="text-muted-foreground text-xs"
							>
								{hint}
							</p>
						</div>
					</div>
					{key === "manual" && value.manual ? (
						<div className="grid grid-cols-1 gap-3 md:grid-cols-3">
							{BANK_FIELDS.map((field) => (
								<InputLabel
									key={field.key}
									label={field.label}
									htmlFor={`${id}-${field.key}`}
									value={value[field.key] ?? ""}
									onChange={(text) => onChange({ ...value, [field.key]: text })}
									placeholder={field.placeholder}
									errors={
										errors[field.key]
											? [{ message: errors[field.key] }]
											: undefined
									}
									isInvalid={Boolean(errors[field.key])}
									required
									disabled={disabled}
								/>
							))}
						</div>
					) : null}
				</div>
			))}
			{errors.online ? (
				<p role="alert" className="text-destructive text-sm">
					{errors.online}
				</p>
			) : null}
		</div>
	);
}
