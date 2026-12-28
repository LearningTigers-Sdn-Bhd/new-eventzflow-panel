import { CircleAlert, Info } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function RegistrationNotice({
	title,
	children,
	tone = "error",
}: {
	title: string;
	children?: ReactNode;
	tone?: "error" | "info";
}) {
	const isError = tone === "error";
	const Icon = isError ? CircleAlert : Info;

	return (
		<div
			role={isError ? "alert" : "status"}
			className={cn(
				"flex gap-3 rounded-lg border p-4 text-sm",
				isError
					? "border-destructive/40 bg-destructive/10"
					: "border-primary/30 bg-primary/10",
			)}
		>
			<Icon
				aria-hidden
				className={cn(
					"mt-0.5 size-4 shrink-0",
					isError ? "text-destructive" : "text-primary",
				)}
			/>
			<div>
				<p className="font-semibold">{title}</p>
				{children ? (
					<div className="mt-1 text-muted-foreground">{children}</div>
				) : null}
			</div>
		</div>
	);
}
