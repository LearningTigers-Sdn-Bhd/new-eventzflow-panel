import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyButton({ value, label }: { value: string; label: string }) {
	const [isCopied, setIsCopied] = useState(false);
	const Icon = isCopied ? Check : Copy;

	async function copy() {
		try {
			await navigator.clipboard.writeText(value);
			setIsCopied(true);
			setTimeout(() => setIsCopied(false), 2000);
		} catch {
			toast.error("Couldn't copy. Select the text and copy it instead.");
		}
	}

	return (
		<Button
			type="button"
			variant="outline"
			aria-label={label}
			onClick={copy}
			className="h-11 rounded-lg px-3"
		>
			<Icon aria-hidden />
			<span aria-live="polite">{isCopied ? "Copied" : "Copy"}</span>
		</Button>
	);
}
