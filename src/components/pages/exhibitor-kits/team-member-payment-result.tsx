"use client";

import { AlertCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function getExtraTeamMemberPaymentFeedback(
	searchParams: URLSearchParams,
) {
	if (searchParams.get("source") !== "extra-team-member") {
		return null;
	}

	if (searchParams.get("payment") === "success") {
		return {
			variant: "success" as const,
			title: "Payment successful",
			message: "Your extra team member payment was completed successfully.",
		};
	}

	if (searchParams.get("payment") === "error") {
		return {
			variant: "error" as const,
			title: "Payment not completed",
			message:
				"We could not confirm the payment. Please try again from the booth's team page.",
		};
	}

	return null;
}

/** The outcome the payment gateway left in the URL, if any. */
export function TeamMemberPaymentResult() {
	const searchParams = useSearchParams();
	const paymentFeedback = getExtraTeamMemberPaymentFeedback(
		new URLSearchParams(searchParams.toString()),
	);
	if (!paymentFeedback) return null;

	return (
		<Alert
			className={
				paymentFeedback.variant === "success"
					? "rounded-none border-green-500 bg-green-50"
					: "rounded-none border-red-500 bg-red-50"
			}
		>
			<AlertCircle
				className={
					paymentFeedback.variant === "success"
						? "h-4 w-4 text-green-600"
						: "h-4 w-4 text-red-600"
				}
			/>
			<AlertDescription
				className={
					paymentFeedback.variant === "success"
						? "text-green-700"
						: "text-red-700"
				}
			>
				<span className="block font-medium">{paymentFeedback.title}</span>
				<span>{paymentFeedback.message}</span>
			</AlertDescription>
		</Alert>
	);
}
