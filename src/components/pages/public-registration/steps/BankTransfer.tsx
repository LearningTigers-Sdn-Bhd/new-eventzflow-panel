import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	type PaymentOptions,
	RECEIPT_ACCEPT,
} from "@/lib/public-registration/payment-options";
import { CopyButton } from "../CopyButton";

/** Where to transfer to, and the receipt that proves it. */
export function BankTransfer({
	options,
	receiptError,
	disabled,
	onReceiptChange,
}: {
	options: PaymentOptions;
	receiptError: string | null;
	disabled: boolean;
	onReceiptChange: (file: File | null) => void;
}) {
	const id = useId();
	const rows = [
		{ label: "Bank", value: options.bank_name },
		{ label: "Account name", value: options.account_name },
		{ label: "Account number", value: options.account_number, canCopy: true },
	];

	return (
		<div className="space-y-5 rounded-2xl border bg-card p-5 shadow-xs sm:p-6">
			<dl className="space-y-3">
				{rows.map(({ label, value, canCopy }) => (
					<div key={label} className="flex items-center justify-between gap-3">
						<div className="min-w-0">
							<dt className="text-muted-foreground text-sm">{label}</dt>
							<dd className="break-words font-semibold">{value}</dd>
						</div>
						{canCopy && value ? (
							<CopyButton value={value} label="Copy account number" />
						) : null}
					</div>
				))}
			</dl>
			<div className="space-y-2 border-t pt-5">
				<Label htmlFor={id}>Transfer receipt</Label>
				<Input
					id={id}
					type="file"
					accept={RECEIPT_ACCEPT}
					disabled={disabled}
					aria-invalid={receiptError ? true : undefined}
					aria-describedby={`${id}-hint${receiptError ? ` ${id}-error` : ""}`}
					onChange={(event) => onReceiptChange(event.target.files?.[0] ?? null)}
					className="h-auto min-h-[3.25rem] cursor-pointer rounded-xl bg-card px-4 py-3 text-base file:mr-3 md:text-base dark:bg-card"
				/>
				<p id={`${id}-hint`} className="text-muted-foreground text-sm">
					Photo, screenshot or PDF, up to 10 MB.
				</p>
				{receiptError ? (
					<p
						id={`${id}-error`}
						role="alert"
						className="text-destructive text-sm"
					>
						{receiptError}
					</p>
				) : null}
			</div>
		</div>
	);
}
