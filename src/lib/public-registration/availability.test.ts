import { describe, expect, test } from "bun:test";
import { hasRoom, lowestLimit } from "./availability";

describe("registration availability", () => {
	const group = {
		available: true,
		registration_mode: "group" as const,
		min_attendees: 3,
	};

	test("a group ticket needs room for its smallest group", () => {
		expect(hasRoom({ ...group, remaining_slots: 2 })).toBe(false);
		expect(hasRoom({ ...group, remaining_slots: 3 })).toBe(true);
		expect(hasRoom({ ...group, remaining_slots: null })).toBe(true);
		expect(hasRoom({ ...group, available: false })).toBe(false);
	});

	test("uses the tightest limit that is set", () => {
		expect(lowestLimit(10, null, 4)).toBe(4);
		expect(lowestLimit(null, undefined)).toBeNull();
	});
});
