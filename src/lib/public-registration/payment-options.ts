export interface PaymentOptions {
	/** Card, FPX and e-wallet through the payment gateway. */
	online: boolean;
	/** Bank transfer, confirmed by the organizer from an uploaded receipt. */
	manual: boolean;
	/** People may register now and pay by either method afterwards. */
	pay_later: boolean;
	bank_name?: string;
	account_number?: string;
	account_name?: string;
}

export type PaymentMethod = "online" | "manual";

export const DEFAULT_PAYMENT_OPTIONS: PaymentOptions = {
	online: true,
	manual: false,
	pay_later: false,
};

/** Fills in what a form, or an API older than this panel, leaves out. */
export function withPaymentDefaults(
	options: Partial<PaymentOptions> | undefined,
): PaymentOptions {
	return { ...DEFAULT_PAYMENT_OPTIONS, ...options };
}

export function getPaymentOptionErrors(options: PaymentOptions) {
	const errors: Partial<Record<keyof PaymentOptions, string>> = {};
	if (!options.online && !options.manual) {
		errors.online = "Choose at least one way to pay.";
	}
	if (options.manual) {
		if (!options.bank_name?.trim()) errors.bank_name = "Bank name is required";
		if (!options.account_name?.trim())
			errors.account_name = "Account name is required";
		if (!options.account_number?.trim())
			errors.account_number = "Account number is required";
	}
	return errors;
}

/** Opens the payment step for a ticket that is already registered. */
export function buildPayLaterUrl(
	origin: string,
	eventSlug: string,
	formSlug: string,
	ticketPublicId: string,
) {
	const query = new URLSearchParams({ step: "pay", ticket: ticketPublicId });
	return `${origin}/events/${encodeURIComponent(eventSlug)}/register/${encodeURIComponent(formSlug)}?${query}`;
}

const RECEIPT_TYPES = [
	"image/jpeg",
	"image/png",
	"image/webp",
	"application/pdf",
];
export const RECEIPT_ACCEPT = RECEIPT_TYPES.join(",");
const MAX_RECEIPT_MB = 10;

/** Same limits as the API, checked before a slow upload. */
export function getReceiptError(file: { type: string; size: number } | null) {
	if (!file) return "Choose your receipt first.";
	if (!RECEIPT_TYPES.includes(file.type))
		return "Use a JPEG, PNG, WebP or PDF file.";
	if (file.size > MAX_RECEIPT_MB * 1024 * 1024)
		return `Use a file smaller than ${MAX_RECEIPT_MB} MB.`;
	return null;
}
