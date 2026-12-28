import { Loader2, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RegistrationNotice } from "../RegistrationNotice";
import { PRIMARY_BUTTON_CLASS, StepActions, StepFrame } from "./StepFrame";

export function PaymentStep({
	amount,
	ticketName,
	detail,
	referenceId,
	error,
	isProcessing,
	canPay,
	onPay,
	onStartOver,
}: {
	amount: string | null;
	ticketName?: string;
	/** How the amount adds up, for groups. */
	detail: string | null;
	referenceId: string | null;
	error: string | null;
	isProcessing: boolean;
	canPay: boolean;
	onPay: () => void;
	/** Given when there is no registration to pay for. */
	onStartOver?: () => void;
}) {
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
								{amount ?? "Shown at checkout"}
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

				{!onStartOver && (
					<p className="flex items-center gap-2 text-muted-foreground text-sm">
						<LockKeyhole aria-hidden className="size-4 shrink-0" />
						Payment via Razorpay
					</p>
				)}
			</div>

			<StepActions>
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
						onClick={onPay}
						disabled={!canPay}
						className={PRIMARY_BUTTON_CLASS}
					>
						{isProcessing ? (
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
