interface BuildPublicRegistrationStepsOptions {
	hasMultipleTicketTypes: boolean;
	requiresPayment: boolean;
}

export interface PublicRegistrationStep {
	id: 1 | 2 | 3 | 4 | 5;
	label: string;
}

export function buildPublicRegistrationSteps({
	hasMultipleTicketTypes,
	requiresPayment,
}: BuildPublicRegistrationStepsOptions): PublicRegistrationStep[] {
	const steps: PublicRegistrationStep[] = [];

	if (hasMultipleTicketTypes) {
		steps.push({ id: 1, label: "Ticket Type" });
	}

	steps.push(
		{ id: 2, label: "Email" },
		{ id: 3, label: "Details" },
		{ id: 4, label: "Confirm" },
	);

	if (requiresPayment) {
		steps.push({ id: 5, label: "Payment" });
	}

	return steps;
}
