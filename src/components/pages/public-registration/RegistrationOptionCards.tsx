import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { PublicRegistrationFormItem } from "@/lib/api/public-registration";

const FORM_STATUS_CLOSED = 2;
const STATUS_LABELS: Record<number, string> = {
	1: "Waiting list open",
	2: "Registration closed",
};

export function RegistrationOptionCards({
	eventSlug,
	forms,
	hasEnded,
}: {
	eventSlug: string;
	forms: PublicRegistrationFormItem[];
	hasEnded: boolean;
}) {
	return (
		<ul className="space-y-3">
			{forms.map((form) => (
				<li key={form.slug}>
					<Link
						href={`/events/${encodeURIComponent(eventSlug)}/register/${encodeURIComponent(form.slug)}`}
						className="group flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-xs outline-none transition-colors hover:border-primary/60 focus-visible:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:p-5"
					>
						<span className="min-w-0 flex-1">
							<span className="block font-semibold text-lg tracking-tight sm:text-xl">
								{form.name}
							</span>
							{hasEnded || form.status in STATUS_LABELS ? (
								<span className="mt-1 block font-medium text-primary">
									{STATUS_LABELS[hasEnded ? FORM_STATUS_CLOSED : form.status]}
								</span>
							) : null}
							{form.description ? (
								<span className="mt-1 block text-muted-foreground text-sm leading-relaxed sm:text-base">
									{form.description}
								</span>
							) : null}
						</span>
						<ArrowRight
							aria-hidden
							className="size-9 shrink-0 rounded-full bg-muted p-2 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground group-focus-visible:bg-primary group-focus-visible:text-primary-foreground sm:size-10 sm:p-2.5"
						/>
					</Link>
				</li>
			))}
		</ul>
	);
}
