import { CalendarDays, Clock, Expand, MapPin } from "lucide-react";
import Image from "next/image";
import { type ReactNode, useState } from "react";
import {
	Dialog,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import type { PublicEventInfo } from "@/lib/api/event/endpoints";
import {
	formatEventDateRange,
	formatEventTimeRange,
} from "@/lib/public-registration/format";
import { cn } from "@/lib/utils";
import { API_BASE_URL } from "@/utils/rest-api";

const coverArt = (
	<div className="registration-art" aria-hidden="true">
		<svg viewBox="0 0 420 420" fill="none" aria-hidden="true">
			{Array.from({ length: 48 }, (_, i) => {
				const angle = i * 3.3;
				return (
					<ellipse
						key={angle}
						cx={210 + i * 1.6}
						cy={210 - i * 1.2}
						rx={173 - i * 1.2}
						ry={62 + i * 0.55}
						transform={`rotate(${angle} 210 210)`}
						stroke={`hsl(${162 - i * 0.95} 96% ${62 + i * 0.3}%)`}
						strokeWidth="3.5"
					/>
				);
			})}
		</svg>
	</div>
);

function EventPoster({
	src,
	title,
	compact,
}: {
	src: string;
	title: string;
	compact: boolean;
}) {
	const [failed, setFailed] = useState(false);
	if (failed) return null;
	return (
		<Dialog>
			<DialogTrigger
				className={cn(
					"relative min-h-11 w-fit max-w-full shrink-0 cursor-zoom-in rounded-lg outline-offset-4",
					compact
						? "max-lg:order-last max-lg:max-w-[36%]"
						: "max-lg:self-center",
				)}
				aria-label="Enlarge event poster"
			>
				<Image
					src={src}
					alt={`${title} poster`}
					width={800}
					height={1000}
					unoptimized
					onError={() => setFailed(true)}
					className={cn(
						"h-auto w-auto max-w-full rounded-lg object-contain shadow-lg lg:max-h-[32dvh]",
						compact ? "max-h-32" : "max-h-[34svh]",
					)}
				/>
				<Expand
					aria-hidden
					className="absolute right-1 bottom-1 size-6 rounded-md bg-black/75 p-1 text-white lg:size-8 lg:p-1.5"
				/>
			</DialogTrigger>
			<DialogContent
				aria-describedby={undefined}
				className="w-fit max-w-[96vw] gap-0 overflow-hidden border-none bg-black p-0 pt-12 text-white sm:max-w-[96vw] [&>button]:top-0.5 [&>button]:right-1 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center"
			>
				<DialogTitle className="sr-only">{title} poster</DialogTitle>
				<Image
					src={src}
					alt={`${title} poster`}
					width={1200}
					height={1500}
					className="h-auto max-h-[calc(94dvh-3rem)] w-auto max-w-[96vw] object-contain"
					unoptimized
				/>
			</DialogContent>
		</Dialog>
	);
}

export interface EventPassStub {
	ticketName: string | null;
	price: string | null;
	attendeeName: string;
	extraAttendees: number;
}

export function EventPass({
	event,
	isLoading,
	stub,
	navigation,
}: {
	event: PublicEventInfo | undefined;
	isLoading: boolean;
	/** Omitted on the landing page, null after checkout. */
	stub?: EventPassStub | null;
	navigation?: ReactNode;
}) {
	const facts = [
		{
			icon: CalendarDays,
			label: "Date",
			value: formatEventDateRange(event?.start_date, event?.end_date),
		},
		{
			icon: Clock,
			label: "Time",
			value: formatEventTimeRange(event?.start_date, event?.end_date),
		},
		{ icon: MapPin, label: "Venue", value: event?.venue_name?.trim() },
	].filter((fact) => fact.value);

	return (
		<div className="registration-cover">
			{event?.poster_url ? null : coverArt}
			<div className="relative">
				{navigation ? <div className="mb-1 lg:mb-6">{navigation}</div> : null}
				<div
					className={cn(
						"flex gap-4 lg:gap-6",
						stub !== undefined
							? "items-center justify-between lg:flex-col lg:items-start"
							: "flex-col items-start",
					)}
				>
					{event?.poster_url ? (
						<EventPoster
							key={event.poster_url}
							compact={stub !== undefined}
							src={`${API_BASE_URL}${event.poster_url}`}
							title={event.title}
						/>
					) : null}
					<div className="min-w-0">
						{event?.logo_url ? (
							<div className="mb-3 w-fit max-w-full rounded-lg bg-white p-1.5 sm:mb-5">
								<Image
									src={`${API_BASE_URL}${event.logo_url}`}
									alt=""
									width={160}
									height={80}
									className="h-7 w-auto object-contain sm:h-10"
									unoptimized
								/>
							</div>
						) : null}

						{isLoading ? (
							<Skeleton className="h-9 w-3/4 bg-muted" />
						) : (
							<h1 className="text-balance font-bold text-[clamp(1.375rem,6.7vw,1.75rem)] leading-[1.1] tracking-[-0.035em] sm:text-4xl lg:max-w-full lg:text-[2.6rem]">
								{event?.title?.trim() || "Event registration"}
							</h1>
						)}
					</div>
				</div>
				{facts.length > 0 ? (
					<dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.8125rem] text-emerald-50 sm:text-sm lg:mt-6 lg:flex-col lg:gap-3 lg:text-base">
						{facts.map(({ icon: Icon, label, value }) => (
							<div
								key={label}
								className={
									label === "Venue"
										? "flex basis-full items-start gap-2"
										: "flex items-start gap-2"
								}
							>
								<dt>
									<Icon
										aria-hidden
										className="mt-0.5 size-4 shrink-0 text-green-200 lg:size-5"
									/>
									<span className="sr-only">{label}</span>
								</dt>
								<dd>{value}</dd>
							</div>
						))}
					</dl>
				) : null}
			</div>

			{stub?.ticketName ? (
				<div className="relative mt-8 hidden border-white/25 border-t pt-6 lg:block">
					<h2 className="font-medium text-green-100 text-sm">Your selection</h2>
					<div className="mt-2 flex items-baseline justify-between gap-4 font-semibold text-lg">
						<p>{stub.ticketName}</p>
						<p className="shrink-0 tabular-nums">{stub.price}</p>
					</div>
					{stub.attendeeName ? (
						<p className="mt-1 text-green-100">
							{stub.attendeeName}
							{stub.extraAttendees > 0 ? ` + ${stub.extraAttendees} more` : ""}
						</p>
					) : null}
				</div>
			) : null}
		</div>
	);
}
