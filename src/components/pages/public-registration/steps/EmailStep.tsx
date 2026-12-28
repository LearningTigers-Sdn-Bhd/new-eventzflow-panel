import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RegistrationNotice } from "../RegistrationNotice";
import {
	FIELD_CLASS,
	PRIMARY_BUTTON_CLASS,
	StepActions,
	StepFrame,
} from "./StepFrame";

export interface EmailProblem {
	title: string;
	message: string;
	/** Trying the same email again could work, e.g. after a network error. */
	canRetry?: boolean;
}

const BLOCKED_TITLES = {
	ended: "This event has ended",
	closed: "Registration is closed",
	sold_out: "Tickets are sold out",
};

export function EmailStep({
	label,
	email,
	onEmailChange,
	ticket,
	blockedReason,
	problem,
	isChecking,
	onBack,
	onContinue,
}: {
	label: string;
	email: string;
	onEmailChange: (email: string) => void;
	ticket: { name: string; price: string } | null;
	/** No new registrations, but people can still find the one they made. */
	blockedReason: keyof typeof BLOCKED_TITLES | null;
	problem: EmailProblem | null;
	isChecking: boolean;
	onBack?: () => void;
	onContinue: () => void;
}) {
	function handleSubmit(event: FormEvent) {
		event.preventDefault();
		onContinue();
	}

	return (
		<StepFrame
			title={
				blockedReason ? BLOCKED_TITLES[blockedReason] : "What's your email?"
			}
			description={
				blockedReason
					? "Already registered? Enter your email to find your registration."
					: "We'll send your ticket and event updates here."
			}
			focusTitle={false}
		>
			<form onSubmit={handleSubmit}>
				<div className="space-y-5">
					<div className="space-y-2">
						<Label htmlFor="registration-email">{label}</Label>
						<Input
							id="registration-email"
							type="email"
							autoComplete="email"
							placeholder="name@company.com"
							value={email}
							onChange={(event) => onEmailChange(event.target.value)}
							className={FIELD_CLASS}
							data-step-focus=""
							required
						/>
					</div>

					{/* On large screens the event pass already shows the ticket. */}
					{ticket ? (
						<div className="flex items-baseline justify-between gap-4 border-t pt-4 lg:hidden">
							<p className="font-medium">{ticket.name}</p>
							<p className="font-semibold tabular-nums">{ticket.price}</p>
						</div>
					) : null}

					{problem ? (
						<RegistrationNotice title={problem.title}>
							{problem.message}
						</RegistrationNotice>
					) : null}
				</div>

				<StepActions onBack={onBack}>
					<Button
						type="submit"
						disabled={
							!email.trim() ||
							isChecking ||
							(problem !== null && !problem.canRetry)
						}
						className={PRIMARY_BUTTON_CLASS}
					>
						{isChecking
							? "Checking..."
							: blockedReason
								? "Find my registration"
								: "Continue"}
					</Button>
				</StepActions>
			</form>
		</StepFrame>
	);
}
