import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { PublicTicketTypeItem } from "@/lib/api/public-registration";
import { hasRoom } from "@/lib/public-registration/availability";
import { formatTicketPrice } from "@/lib/public-registration/format";
import { cn } from "@/lib/utils";
import { PRIMARY_BUTTON_CLASS, StepActions, StepFrame } from "./StepFrame";

function attendeeCopy(ticketType: PublicTicketTypeItem) {
	if (ticketType.registration_mode !== "group") return "1 person";
	return ticketType.max_attendees
		? `For a group of ${ticketType.min_attendees} to ${ticketType.max_attendees}`
		: `For a group of ${ticketType.min_attendees} or more`;
}

export function TicketStep({
	ticketTypes,
	selectedId,
	onSelect,
	onContinue,
}: {
	ticketTypes: PublicTicketTypeItem[];
	selectedId: number | null;
	onSelect: (id: number) => void;
	onContinue: () => void;
}) {
	const canContinue = ticketTypes.some(
		(ticketType) => ticketType.id === selectedId && hasRoom(ticketType),
	);

	return (
		<StepFrame title="Choose your ticket">
			<RadioGroup
				aria-label="Ticket"
				value={selectedId === null ? "" : String(selectedId)}
				onValueChange={(value) => onSelect(Number(value))}
			>
				{ticketTypes.map((ticketType) => (
					<label
						key={ticketType.id}
						htmlFor={`ticket-type-${ticketType.id}`}
						className={cn(
							"flex items-center gap-3 rounded-2xl border bg-card p-4 transition-colors sm:p-5",
							hasRoom(ticketType)
								? "cursor-pointer hover:border-primary/60 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/5 has-data-[state=checked]:ring-1 has-data-[state=checked]:ring-primary"
								: "cursor-not-allowed bg-muted text-muted-foreground",
						)}
					>
						<RadioGroupItem
							id={`ticket-type-${ticketType.id}`}
							value={String(ticketType.id)}
							disabled={!hasRoom(ticketType)}
							className="size-5 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:data-[state=checked]:bg-primary [&_[data-slot=radio-group-indicator]>div]:size-2.5 [&_[data-slot=radio-group-indicator]>div]:rounded-full"
						/>
						<span className="min-w-0 flex-1">
							<span className="block font-semibold text-base">
								{ticketType.name}
							</span>
							<span className="mt-0.5 block text-muted-foreground text-sm">
								{attendeeCopy(ticketType)}
								{hasRoom(ticketType) &&
								ticketType.remaining_slots !== null &&
								ticketType.remaining_slots !== undefined ? (
									<span> · {ticketType.remaining_slots} left</span>
								) : null}
							</span>
						</span>
						<span className="max-w-[42%] text-right">
							<span className="block font-semibold text-base tabular-nums">
								{hasRoom(ticketType)
									? formatTicketPrice(ticketType.price)
									: "Sold out"}
							</span>
							{ticketType.current_tier ? (
								<span className="block text-muted-foreground text-sm">
									{ticketType.current_tier}
								</span>
							) : null}
						</span>
					</label>
				))}
			</RadioGroup>

			<StepActions>
				<Button
					type="button"
					onClick={onContinue}
					disabled={!canContinue}
					className={PRIMARY_BUTTON_CLASS}
				>
					Continue <ArrowRight aria-hidden className="size-5" />
				</Button>
			</StepActions>
		</StepFrame>
	);
}
