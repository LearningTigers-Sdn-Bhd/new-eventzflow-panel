import { describe, expect, test } from "bun:test";
import {
	formatEventDateRange,
	formatEventTimeRange,
	formatTicketPrice,
} from "./format";

describe("public registration formatting", () => {
	test("collapses a same-day event to one date", () => {
		expect(
			formatEventDateRange("2026-09-03T09:00:00", "2026-09-03T17:00:00"),
		).toBe("Thursday, 3 September 2026");
	});

	test("shows a range for a multi-day event", () => {
		expect(
			formatEventDateRange("2026-08-11T00:00:00", "2026-08-12T00:00:00"),
		).toBe("11 Aug – 12 Aug 2026");
	});

	test("hides the time when none was set", () => {
		expect(
			formatEventTimeRange("2026-09-03T00:00:00", "2026-09-03T00:00:00"),
		).toBeNull();
		expect(formatEventTimeRange(null, null)).toBeNull();
	});

	test("shows the time when one was set", () => {
		expect(
			formatEventTimeRange("2026-09-03T09:00:00", "2026-09-03T17:30:00"),
		).toBe("9:00 AM – 5:30 PM");
		expect(
			formatEventTimeRange("2026-09-03T09:00:00", "2026-09-04T09:00:00"),
		).toBe("9:00 AM");
	});

	test("keeps the venue's date and time for visitors in other timezones", () => {
		for (const offset of ["+08:00", "-11:00"]) {
			expect(
				formatEventDateRange(`2026-09-03T00:00:00.000${offset}`, null),
			).toBe("Starts Thursday, 3 September 2026");
			expect(
				formatEventTimeRange(`2026-09-03T09:00:00.000${offset}`, null),
			).toBe("9:00 AM");
		}
	});

	test("labels zero-priced tickets as free", () => {
		expect(formatTicketPrice(0)).toBe("Free");
		expect(formatTicketPrice(1200)).toBe("RM 1,200");
		expect(formatTicketPrice("10.5")).toBe("RM 10.50");
	});
});
