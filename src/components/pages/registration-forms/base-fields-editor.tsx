import { useId } from "react";
import { InputLabel } from "@/components/admin-ui/form/input-label";
import { Label } from "@/components/ui/label";
import {
	BASE_FIELD_DEFAULTS,
	type BaseFieldKey,
	type BaseFieldsData,
} from "@/lib/public-registration/fields";
import { RequiredCheckbox } from "./required-checkbox";

const BASE_FIELD_KEYS = Object.keys(BASE_FIELD_DEFAULTS) as BaseFieldKey[];

export function BaseFieldsEditor({
	value,
	onChange,
	disabled,
}: {
	value: BaseFieldsData;
	onChange: (value: BaseFieldsData) => void;
	disabled: boolean;
}) {
	const id = useId();
	const update = (key: BaseFieldKey, patch: BaseFieldsData[BaseFieldKey]) =>
		onChange({ ...value, [key]: { ...value[key], ...patch } });

	return (
		<div className="space-y-3 rounded-none border bg-muted/20 p-4 md:p-5">
			<div>
				<Label className="font-medium text-sm">Basic Fields</Label>
				<p className="text-muted-foreground text-xs">
					Type a name to change what people see on the public form. Leave it
					blank to keep the default.
				</p>
			</div>
			<div className="grid grid-cols-1 gap-3 md:grid-cols-3">
				{BASE_FIELD_KEYS.map((key) => {
					const defaults = BASE_FIELD_DEFAULTS[key];
					return (
						<div key={key} className="space-y-2">
							<InputLabel
								label={defaults.label}
								htmlFor={`${id}-${key}`}
								value={value[key]?.label ?? ""}
								onChange={(label) => update(key, { label })}
								placeholder={defaults.label}
								disabled={disabled}
							/>
							<RequiredCheckbox
								fieldName={defaults.label}
								checked={value[key]?.required ?? defaults.required}
								onChange={(required) => update(key, { required })}
								disabled={disabled}
							/>
						</div>
					);
				})}
			</div>
			{value.attendee_email?.required === false ? (
				<p className="text-sm">
					Email is optional, so people skip the email step. Anyone who leaves it
					blank gets no ticket email and must save their ticket at the end.
				</p>
			) : null}
		</div>
	);
}
