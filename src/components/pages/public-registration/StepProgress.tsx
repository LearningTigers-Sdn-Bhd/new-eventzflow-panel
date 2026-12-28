import type { PublicRegistrationStep } from "@/lib/public-registration/steps";
import { cn } from "@/lib/utils";

export function StepProgress({
	steps,
	currentStep,
}: {
	steps: PublicRegistrationStep[];
	currentStep: number;
}) {
	const currentIndex = steps.findIndex((step) => step.id === currentStep);

	return (
		<nav aria-label="Registration progress" className="flex items-center gap-4">
			<span className="shrink-0 font-semibold text-primary text-xs tracking-wide">
				Step {currentIndex + 1} of {steps.length}
			</span>
			<ol className="flex flex-1 gap-1.5">
				{steps.map((step, index) => (
					<li
						key={step.id}
						aria-current={index === currentIndex ? "step" : undefined}
						className={cn(
							"h-1 flex-1 rounded-full",
							index <= currentIndex ? "bg-primary" : "bg-border",
						)}
					>
						<span className="sr-only">{step.label}</span>
					</li>
				))}
			</ol>
		</nav>
	);
}
