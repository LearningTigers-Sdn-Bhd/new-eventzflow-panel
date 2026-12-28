import type { CustomField } from "@/lib/public-registration/fields";

export interface CustomLabelInput {
	id: string;
	value: string;
	required: boolean;
	/** The field as last saved, absent for a new one. */
	saved?: CustomField;
}

export const newCustomLabel = (): CustomLabelInput => ({
	id: crypto.randomUUID(),
	value: "",
	required: false,
});

/** A saved field keeps its key until it is renamed; answers are stored by key. */
function savedKey({ value, saved }: CustomLabelInput) {
	return saved && saved.label.trim() === value.trim() ? saved.key : undefined;
}

export function buildCustomLabelsData(
	labels: CustomLabelInput[],
): CustomField[] {
	const result: CustomField[] = [];
	const usedKeys = new Set(labels.map(savedKey));

	for (const label of labels) {
		const value = label.value.trim();
		if (!value) continue;

		let key = savedKey(label);
		if (!key) {
			const baseKey =
				value
					.toLowerCase()
					.replace(/[^a-z0-9]+/g, "_")
					.replace(/^_+|_+$/g, "") || "field";
			key = baseKey;
			for (let n = 2; usedKeys.has(key); n++) key = `${baseKey}_${n}`;
			usedKeys.add(key);
		}

		result.push({ key, label: value, required: label.required });
	}

	return result;
}

export function getInitialCustomLabels(
	customLabelsData?: CustomField[] | null,
): CustomLabelInput[] {
	return (customLabelsData ?? []).map((entry) => ({
		id: crypto.randomUUID(),
		value: entry.label,
		required: entry.required ?? false,
		saved: entry,
	}));
}
