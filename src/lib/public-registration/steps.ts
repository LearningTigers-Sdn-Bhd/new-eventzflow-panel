interface BuildPublicRegistrationStepsOptions {
	hasMultipleTicketTypes: boolean;
	requiresPayment: boolean;
	/** Nobody has to give an email, so it is only asked for with the details. */
	skipsEmailStep?: boolean;
}

export interface PublicRegistrationStep {
	id: 1 | 2 | 3 | 4 | 5;
	label: string;
}

export function buildPublicRegistrationSteps({
	hasMultipleTicketTypes,
	requiresPayment,
	skipsEmailStep = false,
}: BuildPublicRegistrationStepsOptions): PublicRegistrationStep[] {
	const steps: PublicRegistrationStep[] = [];

	if (hasMultipleTicketTypes) {
		steps.push({ id: 1, label: "Ticket Type" });
	}

	if (!skipsEmailStep) {
		steps.push({ id: 2, label: "Email" });
	}

	steps.push({ id: 3, label: "Details" }, { id: 4, label: "Confirm" });

	if (requiresPayment) {
		steps.push({ id: 5, label: "Payment" });
	}

	return steps;
}
