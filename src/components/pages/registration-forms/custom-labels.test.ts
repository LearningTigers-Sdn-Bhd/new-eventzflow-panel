import { describe, expect, test } from "bun:test";
import {
	buildCustomLabelsData,
	getInitialCustomLabels,
	newCustomLabel,
} from "./custom-labels";

describe("custom labels", () => {
	test("marking a saved field required keeps its key", () => {
		const [label] = getInitialCustomLabels([
			{ key: "no_ic", label: "IC number" },
		]);
		expect(buildCustomLabelsData([{ ...label, required: true }])).toEqual([
			{ key: "no_ic", label: "IC number", required: true },
		]);
	});

	test("new and renamed fields get a key no other field uses", () => {
		const [saved] = getInitialCustomLabels([
			{ key: "company", label: "Company" },
		]);
		const added = { ...newCustomLabel(), value: "Company" };
		const keys = (labels: Parameters<typeof buildCustomLabelsData>[0]) =>
			buildCustomLabelsData(labels).map(({ key }) => key);

		expect(keys([added, saved])).toEqual(["company_2", "company"]);
		expect(keys([added, added])).toEqual(["company", "company_2"]);
		expect(keys([{ ...saved, value: "Employer" }])).toEqual(["employer"]);
	});
});
