import { Loader2, LockKeyhole } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
	getReceiptError,
	type PaymentMethod,
	type PaymentOptions,
} from "@/lib/public-registration/payment-options";
import { RegistrationNotice } from "../RegistrationNotice";
import { BankTransfer } from "./BankTransfer";
import { PRIMARY_BUTTON_CLASS, StepActions, StepFrame } from "./StepFrame";

const METHODS: { id: PaymentMethod; label: string; hint: string }[] = [
	{ id: "online", label: "Pay online", hint: "Confirmed right away" },
	{
		id: "manual",
		label: "Bank transfer",
		hint: "Confirmed after the organizer checks your receipt",
	},
];

export function PaymentStep({
	options,
	amount,
	ticketName,
	detail,
	referenceId,
	error,
	isProcessing,
	canPay,
	onPay,
	onSubmitReceipt,
	onPayLater,
	onStartOver,
}: {
	options: PaymentOptions;
	amount: string | null;
	ticketName?: string;
	/** How the amount adds up, for groups. */
	detail: string | null;
	referenceId: string | null;
	error: string | null;
	isProcessing: boolean;
	canPay: boolean;
	onPay: () => void;
	onSubmitReceipt: (receipt: File) => void;
	/** Given when the organizer lets people pay afterwards. */
	onPayLater?: () => void;
	/** Given when there is no registration to pay for. */
	onStartOver?: () => void;
}) {
	const [chosen, setChosen] = useState<PaymentMethod>("online");
	const [receipt, setReceipt] = useState<File | null>(null);
	const [receiptError, setReceiptError] = useState<string | null>(null);
	const methods = METHODS.filter(({ id }) => options[id]);
	const method = options[chosen] ? chosen : (methods[0]?.id ?? "online");

	function submitReceipt() {
		const problem = getReceiptError(receipt);
		setReceiptError(problem);
		if (receipt && !problem) onSubmitReceipt(receipt);
	}

	return (
		<StepFrame
			title={onStartOver ? "Registration not found" : "Complete payment"}
			description={
				onStartOver
					? undefined
					: "We’ll confirm your registration after payment."
			}
		>
			<div className="space-y-4">
				{!onStartOver && (
					<dl className="overflow-hidden rounded-2xl border bg-card shadow-xs">
						<div className="bg-primary/5 p-5 sm:p-6">
							<dt className="font-medium text-muted-foreground text-sm">
								Amount due{detail ? ` for ${detail}` : ""}
							</dt>
							<dd className="mt-1 font-bold text-3xl text-primary tabular-nums tracking-tight">
								{amount ??
									(method === "manual"
										? "Ask the organizer"
										: "Shown at checkout")}
							</dd>
						</div>
						{ticketName && (
							<div className="flex flex-wrap justify-between gap-2 px-5 pt-5 sm:px-6">
								<dt className="text-muted-foreground">Ticket</dt>
								<dd className="font-semibold">{ticketName}</dd>
							</div>
						)}
						{referenceId && (
							<div className="flex flex-wrap items-baseline justify-between gap-2 p-5 text-sm sm:px-6">
								<dt className="text-muted-foreground">Reference</dt>
								<dd className="break-all font-mono">{referenceId}</dd>
							</div>
						)}
					</dl>
				)}

				{error ? (
					<RegistrationNotice title="Payment not confirmed">
						{error}
					</RegistrationNotice>
				) : null}

				{!onStartOver && methods.length > 1 ? (
					<RadioGroup
						aria-label="How to pay"
						value={method}
						disabled={isProcessing}
						onValueChange={(value) => setChosen(value as PaymentMethod)}
					>
						{methods.map(({ id, label, hint }) => (
							<label
								key={id}
								htmlFor={`payment-method-${id}`}
								className="flex cursor-pointer items-center gap-3 rounded-2xl border bg-card p-4 transition-colors hover:border-primary/60 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/5 has-data-[state=checked]:ring-1 has-data-[state=checked]:ring-primary"
							>
								<RadioGroupItem
									id={`payment-method-${id}`}
									value={id}
									className="size-5 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:data-[state=checked]:bg-primary [&_[data-slot=radio-group-indicator]>div]:size-2.5 [&_[data-slot=radio-group-indicator]>div]:rounded-full"
								/>
								<span>
									<span className="block font-semibold text-base">{label}</span>
									<span className="block text-muted-foreground text-sm">
										{hint}
									</span>
								</span>
							</label>
						))}
					</RadioGroup>
				) : null}

				{onStartOver ? null : method === "manual" ? (
					<BankTransfer
						options={options}
						receiptError={receiptError}
						disabled={isProcessing}
						onReceiptChange={(file) => {
							setReceipt(file);
							setReceiptError(null);
						}}
					/>
				) : (
					<p className="flex items-center gap-2 text-muted-foreground text-sm">
						<LockKeyhole aria-hidden className="size-4 shrink-0" />
						Payment via Razorpay
					</p>
				)}
			</div>

			<StepActions>
				{onPayLater && !onStartOver ? (
					<Button
						type="button"
						variant="ghost"
						onClick={onPayLater}
						disabled={isProcessing}
						className="h-auto min-h-12 rounded-xl border border-input bg-card px-4 text-base"
					>
						Pay later
					</Button>
				) : null}
				{onStartOver ? (
					<Button
						type="button"
						onClick={onStartOver}
						className={PRIMARY_BUTTON_CLASS}
					>
						Start again
					</Button>
				) : (
					<Button
						type="button"
						onClick={method === "manual" ? submitReceipt : onPay}
						disabled={!canPay}
						className={PRIMARY_BUTTON_CLASS}
					>
						{method === "manual" ? (
							isProcessing ? (
								<>
									<Loader2 aria-hidden className="animate-spin" />
									Sending receipt…
								</>
							) : (
								"Submit receipt"
							)
						) : isProcessing ? (
							<>
								<Loader2 aria-hidden className="animate-spin" />
								Opening checkout…
							</>
						) : amount ? (
							`Pay ${amount}`
						) : (
							"Continue to checkout"
						)}
					</Button>
				)}
			</StepActions>
		</StepFrame>
	);
}
