"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import QRCode from "react-qr-code";
import { Button } from "@/components/ui/button";
import { TicketDownloadButton } from "./TicketDownloadButton";

interface RegistrationTicketSummaryProps {
	eventSlug: string;
	email: string;
	publicIds: string[];
	isPending: boolean;
}

export function RegistrationTicketSummary({
	eventSlug,
	email,
	publicIds,
	isPending,
}: RegistrationTicketSummaryProps) {
	const [index, setIndex] = useState(0);
	const id = publicIds[index];
	const multiple = publicIds.length > 1;
	if (isPending || !id) {
		return email ? (
			<div className="rounded-xl border bg-card p-5">
				<p className="text-muted-foreground text-sm">Registration email</p>
				<p className="mt-1 font-semibold">{email}</p>
			</div>
		) : null;
	}
	return (
		<div className="rounded-2xl border bg-card shadow-xs">
			<div className="flex flex-col items-center gap-3 p-4 text-center sm:p-6">
				{multiple && (
					<div className="flex w-full items-center justify-between">
						<Button
							type="button"
							variant="outline"
							size="icon"
							className="size-11"
							aria-label="Previous ticket"
							disabled={index === 0}
							onClick={() => setIndex(index - 1)}
						>
							<ChevronLeft />
						</Button>
						<p aria-live="polite" className="font-semibold tabular-nums">
							Ticket {index + 1} of {publicIds.length}
						</p>
						<Button
							type="button"
							variant="outline"
							size="icon"
							className="size-11"
							aria-label="Next ticket"
							disabled={index === publicIds.length - 1}
							onClick={() => setIndex(index + 1)}
						>
							<ChevronRight />
						</Button>
					</div>
				)}
				<div className="max-w-full rounded-xl bg-white p-5">
					<QRCode
						value={id}
						role="img"
						aria-label={`Ticket QR code for ${id}`}
						size={184}
						level="H"
						className="h-auto max-w-full"
					/>
				</div>
				<p className="font-mono text-muted-foreground text-sm">{id}</p>
				<p className="font-semibold">
					{multiple
						? "Show each QR code at the entrance"
						: "Show this QR code at the entrance"}
				</p>
				{email && <p className="text-muted-foreground text-sm">{email}</p>}
			</div>
			<div className="border-t border-dashed p-4 sm:px-6">
				<TicketDownloadButton eventSlug={eventSlug} publicIds={publicIds} />
			</div>
		</div>
	);
}
