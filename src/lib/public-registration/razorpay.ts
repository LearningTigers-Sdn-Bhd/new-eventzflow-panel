import type {
	CreatePaymentOrderData,
	VerifyPaymentPayload,
} from "@/lib/api/public-registration";

declare global {
	interface Window {
		Razorpay?: new (
			options: Record<string, unknown>,
		) => {
			open: () => void;
			on?: (event: string, callback: () => void) => void;
		};
	}
}

async function loadCheckoutScript() {
	if (window.Razorpay) return true;

	return new Promise<boolean>((resolve) => {
		const script = document.createElement("script");
		script.src = "https://checkout.razorpay.com/v1/checkout.js";
		script.async = true;
		script.onload = () => resolve(true);
		script.onerror = () => resolve(false);
		document.body.appendChild(script);
	});
}

export async function openRazorpayCheckout({
	order,
	eventTitle,
	prefill,
	onPaid,
	onDismiss,
}: {
	order: CreatePaymentOrderData;
	eventTitle: string;
	prefill: { email: string; name?: string; contact?: string };
	onPaid: (response: Omit<VerifyPaymentPayload, "ticket_public_id">) => void;
	onDismiss: () => void;
}) {
	if (!order.key_id || !order.order_id || !order.amount) {
		throw new Error("Payment order response is incomplete.");
	}

	const isScriptLoaded = await loadCheckoutScript();
	if (!isScriptLoaded || !window.Razorpay) {
		throw new Error(
			"The payment page couldn't load. Check your connection and try again.",
		);
	}

	new window.Razorpay({
		key: order.key_id,
		amount: order.amount,
		currency: order.currency || "MYR",
		name: eventTitle,
		description: "Ticket payment",
		order_id: order.order_id,
		callback_url: order.callback_url,
		redirect: true,
		prefill,
		handler: onPaid,
		modal: { ondismiss: onDismiss },
	}).open();
}
