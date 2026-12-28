import { CircleCheck, Clock3, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "../CopyButton";
import { RegistrationTicketSummary } from "../RegistrationTicketSummary";
import { StepFrame } from "./StepFrame";

const COPY = {
	unconfirmed: {
		title: "Payment status unavailable",
		description:
			"We couldn’t verify this payment. Check again or contact the organizer with your reference before paying again.",
	},
	existing: {
		title: "You're already registered",
		description: "We found a confirmed registration for this email.",
	},
	paid: {
		title: "Payment received",
		description: "Your registration is confirmed.",
	},
	registered: {
		title: "You're registered",
		description: "Your place is confirmed. See you there.",
	},
	pay_offline: {
		title: "Registration received",
		description:
			"This bundle hasn't been paid for yet. Your ticket is confirmed once the organizer receives the payment.",
	},
	pay_later: {
		title: "You're registered",
		description:
			"Payment is still due. Your ticket is confirmed once it's paid, and your place isn't held until then.",
	},
	receipt: {
		title: "Receipt received",
		description:
			"The organizer will check your transfer. Your ticket is confirmed once they approve it.",
	},
	review: {
		title: "Registration received",
		description: "The organizer will review it and get back to you.",
	},
	waiting_list: {
		title: "You're on the waiting list",
		description: "The organizer will contact you if a place opens up.",
	},
};

export interface RegistrationResult {
	kind: keyof typeof COPY;
	publicIds: string[];
}

export function CompleteStep({
	result,
	eventSlug,
	email,
	payUrl,
	onPay,
	onGetAnother,
	onUseAnotherEmail,
}: {
	result: RegistrationResult;
	eventSlug: string;
	email: string;
	/** Reopens the payment step later, from any device. */
	payUrl: string | null;
	onPay: () => void;
	/** Given when one email may hold several tickets. */
	onGetAnother?: () => void;
	onUseAnotherEmail: () => void;
}) {
	const pending = [
		"pay_offline",
		"pay_later",
		"receipt",
		"review",
		"waiting_list",
		"unconfirmed",
	].includes(result.kind);
	const StatusIcon = pending ? Clock3 : CircleCheck;
	return (
		<div className="text-center">
			<div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
				<StatusIcon aria-hidden className="size-7" />
			</div>
			<StepFrame {...COPY[result.kind]}>
				{result.kind === "unconfirmed" ? (
					<div className="space-y-5">
						<p className="rounded-xl border bg-card p-4 text-muted-foreground text-sm">
							Reference{" "}
							<span className="ml-1 break-all font-mono text-foreground">
								{result.publicIds[0]}
							</span>
						</p>
						<Button
							type="button"
							className="h-12 w-full rounded-xl text-base"
							onClick={() => window.location.reload()}
						>
							<RefreshCw aria-hidden />
							Check payment status
						</Button>
					</div>
				) : (
					<RegistrationTicketSummary
						eventSlug={eventSlug}
						email={email}
						publicIds={result.publicIds}
						isPending={pending}
					/>
				)}

				{result.kind === "pay_later" && payUrl ? (
					<div className="mt-4 space-y-4 text-left">
						<div className="rounded-xl border bg-card p-5">
							<p className="font-semibold">Your payment link</p>
							<p className="mt-1 text-muted-foreground text-sm">
								Save it to pay later.
								{email ? " We've emailed it to you too." : ""}
							</p>
							<div className="mt-3 flex items-center gap-3">
								<p className="min-w-0 flex-1 break-all font-mono text-sm">
									{payUrl}
								</p>
								<CopyButton value={payUrl} label="Copy payment link" />
							</div>
						</div>
						<Button
							type="button"
							onClick={onPay}
							className="h-12 w-full rounded-xl text-base"
						>
							Pay now
						</Button>
					</div>
				) : null}

				{result.kind === "receipt" ? (
					<Button
						type="button"
						variant="outline"
						onClick={onPay}
						className="mt-4 h-12 w-full rounded-lg text-base"
					>
						Change receipt
					</Button>
				) : null}

				{result.kind === "existing" ? (
					<div className="mt-4 space-y-3">
						{onGetAnother ? (
							<Button
								type="button"
								variant="outline"
								onClick={onGetAnother}
								className="h-12 w-full rounded-lg text-base"
							>
								Get another ticket
							</Button>
						) : null}
						<Button
							type="button"
							variant="outline"
							onClick={onUseAnotherEmail}
							className="h-12 w-full rounded-lg text-base"
						>
							Use another email
						</Button>
					</div>
				) : null}
				<p className="mt-6 text-balance text-muted-foreground text-sm">
					Need help? Contact the event organizer.
				</p>
			</StepFrame>
		</div>
	);
}
