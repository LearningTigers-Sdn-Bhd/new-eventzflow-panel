import { format, isSameDay, isValid, parseISO } from "date-fns";

export function formatTicketPrice(price: number | string | null | undefined) {
	const normalizedPrice = Number(price ?? 0);
	if (normalizedPrice <= 0) return "Free";
	return `RM ${normalizedPrice.toLocaleString("en-MY", {
		minimumFractionDigits: Number.isInteger(normalizedPrice) ? 0 : 2,
	})}`;
}

function parseEventDate(value: string | null | undefined) {
	if (!value) return null;
	// Drop the UTC offset: visitors abroad must still see the venue's local time.
	const date = parseISO(value.slice(0, 19));
	return isValid(date) ? date : null;
}

export function formatEventDateRange(
	startDate: string | null | undefined,
	endDate: string | null | undefined,
) {
	const start = parseEventDate(startDate);
	const end = parseEventDate(endDate);

	if (start && end) {
		if (isSameDay(start, end)) {
			return format(start, "EEEE, d MMMM yyyy");
		}

		const sameYear = format(start, "yyyy") === format(end, "yyyy");
		return `${format(start, sameYear ? "d MMM" : "d MMM yyyy")} – ${format(end, "d MMM yyyy")}`;
	}

	if (start) return `Starts ${format(start, "EEEE, d MMMM yyyy")}`;
	if (end) return `Until ${format(end, "EEEE, d MMMM yyyy")}`;
	return null;
}

export function formatEventTimeRange(
	startDate: string | null | undefined,
	endDate: string | null | undefined,
) {
	const times = [parseEventDate(startDate), parseEventDate(endDate)]
		.filter((date): date is Date => date !== null)
		.map((date) => format(date, "h:mm a"));

	// Midnight on every date means the organizer never set a time.
	if (times.every((time) => time === "12:00 AM")) return null;
	return [...new Set(times)].join(" – ");
}
