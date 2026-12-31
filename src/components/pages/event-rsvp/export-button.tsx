import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ExportButton({
	disabled,
	pending,
	onClick,
}: {
	disabled: boolean;
	pending: boolean;
	onClick: () => void;
}) {
	return (
		<Button
			variant="outline"
			size="sm"
			className="rounded-none"
			disabled={disabled || pending}
			onClick={onClick}
		>
			{pending ? (
				<Loader2 className="size-4 animate-spin" />
			) : (
				<Download className="size-4" />
			)}
			Export
		</Button>
	);
}
