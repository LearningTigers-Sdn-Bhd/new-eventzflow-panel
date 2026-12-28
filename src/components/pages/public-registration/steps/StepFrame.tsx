import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export const PRIMARY_BUTTON_CLASS =
	"h-auto min-h-12 min-w-0 whitespace-normal rounded-xl border border-transparent px-3 py-2 font-semibold text-base leading-tight disabled:border-input disabled:bg-primary/15 disabled:text-foreground/75 disabled:opacity-100 sm:px-6";

export const FIELD_CLASS =
	"h-[3.25rem] rounded-xl bg-card px-4 text-base text-foreground placeholder:text-muted-foreground disabled:opacity-100 md:text-base dark:bg-card";

/** `data-step-focus` marks what receives focus when the visitor changes step. */
export function StepFrame({
	title,
	description,
	children,
	focusTitle = true,
}: {
	title: string;
	description?: string;
	children: ReactNode;
	focusTitle?: boolean;
}) {
	return (
		<div className="fade-in slide-in-from-right-2 animate-in duration-200 motion-reduce:animate-none">
			<h2
				tabIndex={-1}
				data-step-focus={focusTitle ? "" : undefined}
				className="text-balance font-bold text-2xl tracking-tight outline-none sm:text-3xl"
			>
				{title}
			</h2>
			{description ? (
				<p className="mt-2 text-muted-foreground">{description}</p>
			) : null}
			<div className="mt-5">{children}</div>
		</div>
	);
}

export function StepActions({
	onBack,
	backDisabled,
	children,
}: {
	onBack?: () => void;
	backDisabled?: boolean;
	children: ReactNode;
}) {
	return (
		<div className="bottom-0 z-10 mt-5 grid auto-cols-fr grid-flow-col gap-3 border-t bg-background pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:mt-8 lg:pb-0 max-lg:[@media(min-height:30rem)]:sticky">
			{onBack ? (
				<Button
					type="button"
					variant="ghost"
					onClick={onBack}
					disabled={backDisabled}
					className="h-auto min-h-12 rounded-xl border border-input bg-card px-4 text-base"
				>
					Back
				</Button>
			) : null}
			{children}
		</div>
	);
}
