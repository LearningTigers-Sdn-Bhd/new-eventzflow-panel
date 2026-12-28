import { useId } from "react";
import { Checkbox } from "@/components/ui/checkbox";

export function RequiredCheckbox({
	fieldName,
	checked,
	onChange,
	disabled,
}: {
	fieldName: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
	disabled?: boolean;
}) {
	const id = useId();
	return (
		<div className="flex items-center gap-2">
			<Checkbox
				id={id}
				checked={checked}
				onCheckedChange={(next) => onChange(next === true)}
				disabled={disabled}
			/>
			<label htmlFor={id} className="cursor-pointer text-sm">
				Required<span className="sr-only">: {fieldName}</span>
			</label>
		</div>
	);
}
