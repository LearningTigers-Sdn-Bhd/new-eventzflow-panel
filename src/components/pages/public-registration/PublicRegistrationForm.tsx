"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import {
	type FormEvent,
	type ReactNode,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublicRegistrationForm } from "@/hooks/use-public-registration-form";
import {
	createPublicPaymentOrder,
	getPublicRegistrationStatus,
	getPublicTicketDetails,
	type PublicTicketTypeItem,
	registrationEmailSchema,
	simpleRegistrationSchema,
	uploadPublicPaymentReceipt,
	verifyPublicPayment,
} from "@/lib/api/public-registration";
import {
	type AttendeeFormRow,
	fillBlankSeats,
	getDuplicateAttendeeEmailIndexes,
	normalizeAttendeesForMode,
	syncAttendeeCustomFieldKeys,
} from "@/lib/public-registration/attendee-state";
import { hasRoom, lowestLimit } from "@/lib/public-registration/availability";
import {
	attendeeFieldId,
	buildRegistrationFields,
	fillRequiredFields,
	getMissingFieldErrors,
	mergeCustomFields,
} from "@/lib/public-registration/fields";
import { formatTicketPrice } from "@/lib/public-registration/format";
import {
	getOutstandingPayment,
	readCheckout,
	type SavedCheckout,
	saveCheckout,
} from "@/lib/public-registration/outstanding-payment";
import {
	buildPayLaterUrl,
	withPaymentDefaults,
} from "@/lib/public-registration/payment-options";
import {
	getPaymentReturnError,
	paymentReturnState,
	ticketPaymentState,
} from "@/lib/public-registration/payment-return";
import { openRazorpayCheckout } from "@/lib/public-registration/razorpay";
import { buildPublicRegistrationSteps } from "@/lib/public-registration/steps";
import { buildPublicRegistrationTypeTitle } from "@/lib/public-registration/title";
import { EventPass } from "./EventPass";
import { RegistrationNotice } from "./RegistrationNotice";
import { RegistrationShell } from "./RegistrationShell";
import { StepProgress } from "./StepProgress";
import { AttendeesStep } from "./steps/AttendeesStep";
import { CompleteStep, type RegistrationResult } from "./steps/CompleteStep";
import { type EmailProblem, EmailStep } from "./steps/EmailStep";
import { PaymentStep } from "./steps/PaymentStep";
import { ReviewStep } from "./steps/ReviewStep";
import { TicketStep } from "./steps/TicketStep";

const FORM_STATUS_WAITING_LIST = 1;
const FORM_STATUS_CLOSED = 2;
const NO_TICKET_TYPES: PublicTicketTypeItem[] = [];

/** `ticketPublicId` is null when the payment return couldn't name a ticket. */
type Checkout = SavedCheckout & { ticketPublicId: string | null };

const emptyAttendee = (customLabelKeys: string[] = []): AttendeeFormRow => ({
	row_id: crypto.randomUUID(),
	attendee_name: "",
	attendee_email: "",
	attendee_phone: "",
	custom_fields_data: Object.fromEntries(
		customLabelKeys.map((key) => [key, ""]),
	),
});

function errorMessage(error: unknown, fallback: string) {
	return error instanceof Error ? error.message : fallback;
}

export function PublicRegistrationForm({
	eventSlug,
	formSlug,
	bundleToken,
	rsvpToken,
}: {
	eventSlug: string;
	formSlug: string;
	bundleToken?: string;
	rsvpToken?: string;
}) {
	// 1 ticket type, 2 email, 3 attendees, 4 review, 5 payment, 6 complete
	const [currentStep, setCurrentStep] = useState(1);
	const [email, setEmail] = useState("");
	const [emailProblem, setEmailProblem] = useState<EmailProblem | null>(null);
	const [isCheckingEmail, setIsCheckingEmail] = useState(false);
	// Already checked, or someone chose to get another ticket with it.
	const [clearedEmail, setClearedEmail] = useState("");
	const [selectedTicketTypeId, setSelectedTicketTypeId] = useState<
		number | null
	>(null);
	const [attendees, setAttendees] = useState<AttendeeFormRow[]>([
		emptyAttendee(),
	]);
	const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
	const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
	// A ticket made earlier: an unpaid one, or the one just paid for.
	const [existingTicket, setExistingTicket] = useState<{
		attendee_name: string;
		attendee_phone: string | null;
		ticket_type: string;
	} | null>(null);
	const [checkout, setCheckout] = useState<Checkout | null>(null);
	const [paymentError, setPaymentError] = useState<string | null>(null);
	const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
	const [isPaymentProcessing, setIsPaymentProcessing] = useState(false);
	const [result, setResult] = useState<RegistrationResult | null>(null);

	const {
		eventQuery,
		ticketTypesQuery,
		registrationFormsQuery,
		registrationForm,
		isSubmitting,
		submitError,
		registered,
		clearRegistered,
		bundleData,
		bundleError,
		invitee,
		checkExistingRegistration,
		submit,
	} = usePublicRegistrationForm({
		eventSlug,
		formSlug,
		bundleToken,
		rsvpToken,
	});

	const loading =
		eventQuery.isLoading ||
		ticketTypesQuery.isLoading ||
		registrationFormsQuery.isLoading ||
		(Boolean(bundleToken) && !bundleData && !bundleError);

	const bundleTicketTypeId = bundleData?.ticket_type.id;
	const ticketTypes = useMemo(() => {
		const all = ticketTypesQuery.data ?? NO_TICKET_TYPES;
		return bundleTicketTypeId
			? all.filter((ticketType) => ticketType.id === bundleTicketTypeId)
			: all;
	}, [ticketTypesQuery.data, bundleTicketTypeId]);
	const hasMultipleTicketTypes = ticketTypes.length > 1;
	const selectedTicketType =
		ticketTypes.find((ticketType) => ticketType.id === selectedTicketTypeId) ??
		null;

	const isClosed =
		registrationForm?.status === FORM_STATUS_CLOSED ||
		(eventQuery.data !== undefined && eventQuery.data.status !== "published");
	const isWaitingList = registrationForm?.status === FORM_STATUS_WAITING_LIST;
	const blockedReason = eventQuery.data?.ended
		? "ended"
		: isClosed
			? "closed"
			: ticketTypes.some(hasRoom)
				? null
				: "sold_out";

	const fields = useMemo(
		() =>
			buildRegistrationFields(
				registrationForm?.base_fields_data,
				mergeCustomFields(
					registrationForm?.custom_labels_data,
					selectedTicketType?.custom_labels_data,
				),
			),
		[registrationForm, selectedTicketType],
	);
	// Without a new registration to make, an email is the only way in.
	const skipsEmailStep = !fields.email.required && !blockedReason;
	const firstStep = skipsEmailStep ? 3 : 2;
	const customLabelKeys = useMemo(
		() => fields.custom.map(({ key }) => key),
		[fields],
	);

	const registrationMode = selectedTicketType?.registration_mode ?? "single";
	const isGroup = registrationMode === "group";
	const minAttendees = selectedTicketType?.min_attendees ?? 1;
	const configuredMax = selectedTicketType?.max_attendees ?? null;
	const maxAttendees = lowestLimit(
		configuredMax,
		selectedTicketType?.remaining_slots,
		bundleData?.remaining_count,
	);
	const canAddAttendee =
		isGroup && (maxAttendees === null || attendees.length < maxAttendees);
	const allowMultipleTicketsPerEmail =
		selectedTicketType?.allow_multiple_tickets_per_email ?? false;
	const duplicateEmailIndexes = getDuplicateAttendeeEmailIndexes(
		attendees,
		registrationMode,
		allowMultipleTicketsPerEmail,
	);
	const registeredIds = new Set(Object.keys(registered));

	// Bundles are free or settled with the organizer, never paid for here.
	const isCoveredByBundle = Boolean(bundleData);
	const isBundleUnpaid = bundleData?.payment_status === "unpaid";
	const unitPrice = isCoveredByBundle
		? 0
		: Number(selectedTicketType?.price ?? 0);
	const paymentOptions = withPaymentDefaults(registrationForm?.payment_options);
	const requiresPayment =
		checkout !== null || (unitPrice > 0 && !isWaitingList);
	const priceLabel = isWaitingList
		? "No payment due"
		: isCoveredByBundle
			? "Included"
			: formatTicketPrice(unitPrice * attendees.length);
	const priceDetail =
		attendees.length > 1 && unitPrice > 0 && !isWaitingList
			? `${attendees.length} × ${formatTicketPrice(unitPrice)}`
			: null;

	// Someone who accepted an invitation doesn't type what the organizer already
	// entered. Only fills what is still empty.
	useEffect(() => {
		if (!invitee) return;
		setEmail((current) => current || invitee.email);
		setAttendees(([first, ...others]) => [
			{
				...first,
				attendee_name: first.attendee_name || (invitee.name ?? ""),
				attendee_email: first.attendee_email || invitee.email,
				attendee_phone: first.attendee_phone || (invitee.phone ?? ""),
			},
			...others,
		]);
	}, [invitee]);

	// Skip ticket selection when there is nothing to choose.
	useEffect(() => {
		if (loading || currentStep !== 1 || ticketTypes.length === 0) return;
		if (hasMultipleTicketTypes && !blockedReason) return;

		setSelectedTicketTypeId(hasMultipleTicketTypes ? null : ticketTypes[0].id);
		setCurrentStep(firstStep);
	}, [
		loading,
		currentStep,
		ticketTypes,
		hasMultipleTicketTypes,
		blockedReason,
		firstStep,
	]);

	// Only the configured maximum trims rows. Places left can drop while someone
	// is typing, and that must not delete what they entered.
	useEffect(() => {
		setAttendees((current) =>
			normalizeAttendeesForMode(current, {
				registrationMode,
				minAttendees,
				maxAttendees: configuredMax,
				createAttendee: () => emptyAttendee(customLabelKeys),
			}),
		);
	}, [registrationMode, minAttendees, configuredMax, customLabelKeys]);

	useEffect(() => {
		setAttendees((current) =>
			syncAttendeeCustomFieldKeys(current, customLabelKeys),
		);
	}, [customLabelKeys]);

	// The invited person's custom answers. Which fields exist depends on the
	// ticket, so this follows the sync above.
	useEffect(() => {
		if (!invitee) return;
		setAttendees(([first, ...others]) => [
			{
				...first,
				custom_fields_data: Object.fromEntries(
					customLabelKeys.map((key) => [
						key,
						first.custom_fields_data[key] ||
							(invitee.custom_fields_data[key] ?? ""),
					]),
				),
			},
			...others,
		]);
	}, [invitee, customLabelKeys]);

	useEffect(() => {
		document.title = buildPublicRegistrationTypeTitle(
			eventQuery.data?.title,
			registrationForm?.name ?? formSlug,
		);
	}, [eventQuery.data?.title, registrationForm?.name, formSlug]);

	// The payment gateway sends the visitor back here with the outcome in the URL.
	useEffect(() => {
		const search = new URLSearchParams(window.location.search);
		const step = search.get("step");
		if (step !== "success" && step !== "payment" && step !== "pay") return;

		const ticketPublicId = search.get("ticket");
		const urlEmail = search.get("email") ?? "";
		const saved = ticketPublicId ? readCheckout(ticketPublicId) : null;
		const publicIds =
			saved?.publicIds ?? (ticketPublicId ? [ticketPublicId] : []);

		function showPaymentError(code: string | null) {
			setPaymentError(getPaymentReturnError(code));
			setCurrentStep(5);
		}

		async function loadTicket(publicId: string) {
			const ticket = await getPublicTicketDetails(eventSlug, publicId);
			setExistingTicket(ticket);
			const due = ticket.payment_due;
			if (due) {
				setCheckout(
					(current) =>
						current && {
							...current,
							total: current.total ?? Number(due.amount),
							people: due.people,
						},
				);
			}
			setEmail((current) => current || (ticket.attendee_email ?? ""));
			return ticket;
		}

		// The status API caps each list. Absence from the pending list alone
		// cannot confirm that a returning guest has paid.
		async function confirmPaid(publicId: string) {
			function unconfirmed() {
				setResult({ kind: "unconfirmed", publicIds: [publicId] });
				setCurrentStep(6);
			}
			setIsConfirmingPayment(true);
			try {
				const ticket = await loadTicket(publicId);
				const ticketEmail = ticket.attendee_email || urlEmail;
				const state = ticketEmail
					? paymentReturnState(
							await getPublicRegistrationStatus(
								eventSlug,
								ticketEmail,
								formSlug,
							),
							publicId,
						)
					: ticketPaymentState(ticket.payment_status);
				if (state === "unconfirmed") return unconfirmed();
				if (state === "pending") return showPaymentError(null);
			} catch (error) {
				if (errorMessage(error, "") === "Ticket not found") {
					setCheckout({ ticketPublicId: null, publicIds: [], total: null });
					showPaymentError("not_found");
					return;
				}
				return unconfirmed();
			} finally {
				setIsConfirmingPayment(false);
			}
			setResult({ kind: "paid", publicIds });
			setCurrentStep(6);
		}

		function complete(next: RegistrationResult) {
			setResult(next);
			setCurrentStep(6);
		}

		// The link from the payment email, or saved after choosing to pay later.
		async function openPayLink(publicId: string) {
			setIsConfirmingPayment(true);
			try {
				const ticket = await loadTicket(publicId);
				const due = ticket.payment_due;
				if (ticket.payment_status === "paid") {
					complete({ kind: "registered", publicIds: [publicId] });
				} else if (!due) {
					complete({ kind: "review", publicIds: [publicId] });
				} else {
					setCheckout({
						ticketPublicId: publicId,
						publicIds: [publicId],
						total: Number(due.amount),
						people: due.people,
					});
					if (due.proof_uploaded) {
						complete({ kind: "receipt", publicIds: [publicId] });
					} else {
						setCurrentStep(5);
					}
				}
			} catch (error) {
				console.error(error);
				if (errorMessage(error, "") === "Ticket not found") {
					setCheckout({ ticketPublicId: null, publicIds: [], total: null });
					showPaymentError("not_found");
				} else {
					complete({ kind: "unconfirmed", publicIds: [publicId] });
				}
			} finally {
				setIsConfirmingPayment(false);
			}
		}

		if (step === "pay" && ticketPublicId) {
			openPayLink(ticketPublicId);
			return;
		}

		setEmail(urlEmail);
		setCheckout({ ticketPublicId, publicIds, total: saved?.total ?? null });
		if (step === "payment") {
			showPaymentError(search.get("error"));
			// Only fills in the summary; paying again needs just the reference.
			if (ticketPublicId) loadTicket(ticketPublicId).catch(console.error);
		} else if (ticketPublicId) {
			confirmPaid(ticketPublicId);
		} else {
			showPaymentError("not_found");
		}
	}, [eventSlug, formSlug]);

	// Going back from the bank can restore this page exactly as it was left.
	useEffect(() => {
		const stopProcessing = () => setIsPaymentProcessing(false);
		window.addEventListener("pageshow", stopProcessing);
		return () => window.removeEventListener("pageshow", stopProcessing);
	}, []);

	// On a step change, bring the new step into view and move focus to it.
	const stepAreaRef = useRef<HTMLDivElement>(null);
	const previousStepRef = useRef(currentStep);
	useEffect(() => {
		const previousStep = previousStepRef.current;
		previousStepRef.current = currentStep;
		const isAutomaticSkip = previousStep === 1 && !hasMultipleTicketTypes;
		if (previousStep === currentStep || isAutomaticSkip) return;

		stepAreaRef.current?.scrollIntoView({ block: "start" });
		stepAreaRef.current
			?.querySelector<HTMLElement>("[data-step-focus]")
			?.focus({ preventScroll: true });
	}, [currentStep, hasMultipleTicketTypes]);

	function finish(next: RegistrationResult) {
		setResult(next);
		setCurrentStep(6);
	}

	function goToAttendees(leaderEmail: string) {
		setAttendees((current) =>
			current.map((attendee, index) =>
				index === 0 ? { ...attendee, attendee_email: leaderEmail } : attendee,
			),
		);
		setCurrentStep(3);
	}

	function resetTo(step: number) {
		setResult(null);
		setCheckout(null);
		setExistingTicket(null);
		setPaymentError(null);
		setEmailProblem(null);
		clearRegistered();
		// Drop the payment outcome so a refresh doesn't bring it back.
		window.history.replaceState(null, "", window.location.pathname);
		setCurrentStep(step);
	}

	/**
	 * Whether this email can start a new registration. If not, it reports why or
	 * moves to the registration that already exists.
	 */
	async function checkEmail(
		checkedEmail: string,
		report: (problem: EmailProblem) => void,
	): Promise<boolean> {
		setIsCheckingEmail(true);
		try {
			const status = await checkExistingRegistration(
				checkedEmail.toLowerCase(),
			);

			if (status.blocked_exhibitor_upgrade) {
				report({
					title: "Registration blocked",
					message:
						status.blocked_message ??
						"Please complete your previous payment first.",
				});
				return false;
			}

			const outstanding = getOutstandingPayment(
				status.pending_tickets,
				checkedEmail,
			);
			const isBuyingAnother =
				outstanding !== null &&
				ticketTypes.some((item) => item.allow_multiple_tickets_per_email);

			if (status.has_paid_ticket && !isBuyingAnother) {
				finish({
					kind: "existing",
					publicIds: status.paid_tickets.map((ticket) => ticket.public_id),
				});
				return false;
			}

			if (status.has_rejected_application) {
				report({
					title: "Application not approved",
					message: status.rejected_message ?? "Thank you for your interest.",
				});
				return false;
			}

			if (
				outstanding &&
				isBundleUnpaid &&
				outstanding.ticket.ticket_type_id === bundleTicketTypeId
			) {
				finish({ kind: "pay_offline", publicIds: outstanding.publicIds });
				return false;
			}

			if (outstanding) {
				// The email may have registered more than one group; each is paid alone.
				const { payment_due: due } = await getPublicTicketDetails(
					eventSlug,
					outstanding.ticket.public_id,
				);
				const publicIds =
					due && due.people !== outstanding.publicIds.length
						? [outstanding.ticket.public_id]
						: outstanding.publicIds;
				setExistingTicket(outstanding.ticket);
				setCheckout({
					ticketPublicId: outstanding.ticket.public_id,
					publicIds,
					total: due ? Number(due.amount) : outstanding.total,
					people: due?.people,
				});
				setPaymentError(null);
				if (
					outstanding.ticket.payment_proof_uploaded &&
					outstanding.ticket.payment_status !== "failed"
				) {
					finish({ kind: "receipt", publicIds });
					return false;
				}
				setCurrentStep(5);
				return false;
			}

			if (status.has_pending_payment) {
				finish({
					kind: status.pending_tickets[0]?.waiting_list
						? "waiting_list"
						: "review",
					publicIds: status.pending_tickets.map((ticket) => ticket.public_id),
				});
				return false;
			}

			if (blockedReason) {
				report({
					title: "No registration found",
					message:
						"Nothing is registered under this email. Try another one, or contact the event organizer.",
				});
				return false;
			}

			return true;
		} catch (error) {
			report({
				title: "Couldn't check this email",
				message: errorMessage(error, "Please try again."),
				canRetry: true,
			});
			return false;
		} finally {
			setIsCheckingEmail(false);
		}
	}

	async function handleEmailStepContinue() {
		const parsedEmail = registrationEmailSchema.safeParse(email);
		if (!parsedEmail.success) {
			setEmailProblem({
				title: "Check your email address",
				message: parsedEmail.error.issues[0].message,
			});
			return;
		}
		setEmail(parsedEmail.data);
		setEmailProblem(null);
		if (await checkEmail(parsedEmail.data, setEmailProblem)) {
			goToAttendees(parsedEmail.data);
		}
	}

	function patchAttendee(index: number, patch: Partial<AttendeeFormRow>) {
		setAttendees((current) =>
			current.map((attendee, i) =>
				i === index ? { ...attendee, ...patch } : attendee,
			),
		);
		setFieldErrors({});
	}

	function addAttendee() {
		if (!canAddAttendee) return;
		setAttendees((current) => [
			...current,
			{
				...emptyAttendee(customLabelKeys),
				attendee_email: allowMultipleTicketsPerEmail
					? (current[0]?.attendee_email ?? "")
					: "",
			},
		]);
	}

	function removeAttendee(index: number) {
		if (attendees.length <= minAttendees) return;
		setAttendees((current) => current.filter((_, i) => i !== index));
		setFieldErrors({});
	}

	async function goToReview(event: FormEvent) {
		event.preventDefault();

		const seats = allowMultipleTicketsPerEmail
			? fillRequiredFields(fillBlankSeats(attendees), fields)
			: attendees;
		const parsed = simpleRegistrationSchema.safeParse({ attendees: seats });
		const errors = getMissingFieldErrors(seats, fields);
		for (const issue of parsed.error?.issues ?? []) {
			const [, index, field] = issue.path;
			const id = attendeeFieldId(
				String(field).replace("attendee_", ""),
				seats[Number(index)].row_id,
			);
			errors[id] ??= issue.message;
		}
		if (Object.keys(errors).length > 0) {
			setFieldErrors(errors);
			document.getElementById(Object.keys(errors)[0])?.focus();
			return;
		}

		setAttendees(seats);
		if (skipsEmailStep) {
			const leader = seats[0];
			const leaderEmail = leader.attendee_email.trim();
			setEmail(leaderEmail);
			if (leaderEmail && leaderEmail !== clearedEmail) {
				const canContinue = await checkEmail(leaderEmail, ({ message }) => {
					const id = attendeeFieldId("email", leader.row_id);
					setFieldErrors({ [id]: message });
					document.getElementById(id)?.focus();
				});
				if (!canContinue) return;
				setClearedEmail(leaderEmail);
			}
		}
		setCurrentStep(4);
	}

	async function confirmInformation() {
		if (!selectedTicketType) return;

		const tickets = await submit({
			attendees,
			ticketType: selectedTicketType,
			leaderEmail: (isGroup && email) || undefined,
		});
		if (!tickets) return;

		const publicIds = tickets.map((ticket) => ticket.public_id);
		const unpaid = tickets.filter((ticket) => ticket.payment_status !== "paid");

		if (tickets.some((ticket) => ticket.waiting_list)) {
			finish({ kind: "waiting_list", publicIds });
		} else if (unpaid.length === 0) {
			finish({ kind: "registered", publicIds });
		} else if (requiresPayment) {
			setCheckout({
				ticketPublicId: unpaid[0].public_id,
				publicIds,
				total: unpaid.reduce((sum, ticket) => sum + Number(ticket.price), 0),
			});
			setPaymentError(null);
			setCurrentStep(5);
		} else {
			finish({ kind: isBundleUnpaid ? "pay_offline" : "review", publicIds });
		}
	}

	async function handleProceedPayment() {
		if (!checkout?.ticketPublicId) return;
		const { ticketPublicId, publicIds } = checkout;
		const finishPayment = () => finish({ kind: "paid", publicIds });

		setIsPaymentProcessing(true);
		setPaymentError(null);

		try {
			const order = await createPublicPaymentOrder(eventSlug, {
				ticket_public_id: ticketPublicId,
			});

			if (order.already_paid) {
				finishPayment();
				setIsPaymentProcessing(false);
				return;
			}

			// The order is what gets charged, so it has the last word on the total.
			const total = order.amount ? order.amount / 100 : checkout.total;
			setCheckout({ ...checkout, total });
			saveCheckout(ticketPublicId, { publicIds, total });

			await openRazorpayCheckout({
				order,
				eventTitle: eventQuery.data?.title || "Event Registration",
				prefill: {
					email,
					name: existingTicket?.attendee_name ?? attendees[0]?.attendee_name,
					contact:
						existingTicket?.attendee_phone ?? attendees[0]?.attendee_phone,
				},
				onPaid: async (response) => {
					try {
						await verifyPublicPayment(eventSlug, {
							ticket_public_id: ticketPublicId,
							...response,
						});
						finishPayment();
						toast.success("Payment verified.");
					} catch (error) {
						setPaymentError(
							errorMessage(error, "Payment verification failed."),
						);
					} finally {
						setIsPaymentProcessing(false);
					}
				},
				onDismiss: () => setIsPaymentProcessing(false),
			});
		} catch (error) {
			setPaymentError(errorMessage(error, "Unable to start payment."));
			setIsPaymentProcessing(false);
		}
	}

	async function handleSubmitReceipt(receipt: File) {
		if (!checkout?.ticketPublicId) return;
		setIsPaymentProcessing(true);
		setPaymentError(null);
		try {
			await uploadPublicPaymentReceipt(
				eventSlug,
				checkout.ticketPublicId,
				checkout.publicIds.filter((id) => id !== checkout.ticketPublicId),
				receipt,
			);
			finish({ kind: "receipt", publicIds: checkout.publicIds });
		} catch (error) {
			setPaymentError(errorMessage(error, "Couldn't send your receipt."));
		} finally {
			setIsPaymentProcessing(false);
		}
	}

	function renderLayout(content: ReactNode) {
		return (
			<RegistrationShell>
				<div className="registration-layout">
					<EventPass
						navigation={
							bundleToken ? null : (
								<Link
									href={`/events/${encodeURIComponent(eventSlug)}/register`}
									className="inline-flex min-h-11 items-center gap-2 rounded-md font-medium text-sm text-white hover:underline"
								>
									<ArrowLeft aria-hidden className="size-4" />
									All options
								</Link>
							)
						}
						event={eventQuery.data}
						isLoading={eventQuery.isLoading}
						stub={
							currentStep === 6
								? null
								: {
										ticketName:
											existingTicket?.ticket_type ??
											selectedTicketType?.name ??
											null,
										price: checkout
											? checkout.total === null
												? null
												: formatTicketPrice(checkout.total)
											: selectedTicketType
												? priceLabel
												: null,
										attendeeName:
											existingTicket?.attendee_name ??
											attendees[0]?.attendee_name.trim() ??
											"",
										extraAttendees:
											(existingTicket && checkout
												? (checkout.people ?? checkout.publicIds.length)
												: attendees.length) - 1,
									}
						}
					/>

					<div className="registration-panel">{content}</div>
				</div>
			</RegistrationShell>
		);
	}

	if (loading || isConfirmingPayment) {
		return renderLayout(
			<div role="status" className="space-y-6">
				<span className="sr-only">Loading registration form</span>
				<Skeleton className="h-1 w-full" />
				<Skeleton className="h-9 w-2/3" />
				<Skeleton className="h-12 w-full" />
				<Skeleton className="h-12 w-full" />
			</div>,
		);
	}

	if (
		eventQuery.isError ||
		ticketTypesQuery.isError ||
		registrationFormsQuery.isError
	) {
		return renderLayout(
			<RegistrationNotice title="This form couldn't load">
				Refresh the page to try again. If it keeps happening, contact the event
				organizer.
			</RegistrationNotice>,
		);
	}

	if (bundleError) {
		return renderLayout(
			<RegistrationNotice title="This bundle link doesn't work">
				{bundleError.message}
			</RegistrationNotice>,
		);
	}

	// Someone back from paying still needs their outcome if tickets were hidden since.
	if (ticketTypes.length === 0 && !checkout) {
		return renderLayout(
			<RegistrationNotice tone="info" title="This form isn't open">
				No tickets are available here right now. Contact the event organizer for
				help.
			</RegistrationNotice>,
		);
	}

	const steps = buildPublicRegistrationSteps({
		hasMultipleTicketTypes,
		requiresPayment,
		skipsEmailStep,
	});
	const isLookupOnly = blockedReason !== null && currentStep === 2;

	return renderLayout(
		<>
			{bundleData ? (
				<div className="mb-6">
					<RegistrationNotice tone="info" title={bundleData.name}>
						{bundleData.remaining_count} of {bundleData.pass_limit} passes left
						in this bundle.
					</RegistrationNotice>
				</div>
			) : null}
			{invitee?.status === "accepted" && currentStep < 6 ? (
				<div className="mb-6">
					<RegistrationNotice
						tone="info"
						title="Thank you, your answer is recorded"
					>
						Complete your registration below to get your ticket.
					</RegistrationNotice>
				</div>
			) : null}
			{isWaitingList && currentStep < 5 ? (
				<div className="mb-6">
					<RegistrationNotice tone="info" title="Join the waiting list">
						This event is full for now. Register and the organizer will contact
						you if a place opens up. There is nothing to pay today.
					</RegistrationNotice>
				</div>
			) : null}

			<div ref={stepAreaRef} className="scroll-mt-4">
				{isLookupOnly || currentStep === 6 ? null : (
					<div className="mb-4 sm:mb-6">
						<StepProgress steps={steps} currentStep={currentStep} />
					</div>
				)}

				{currentStep === 1 && hasMultipleTicketTypes ? (
					<TicketStep
						ticketTypes={ticketTypes}
						selectedId={selectedTicketTypeId}
						onSelect={setSelectedTicketTypeId}
						onContinue={() => setCurrentStep(firstStep)}
					/>
				) : null}

				{currentStep === 2 ? (
					<EmailStep
						label={fields.email.label}
						email={email}
						onEmailChange={(value) => {
							setEmail(value);
							setEmailProblem(null);
						}}
						ticket={
							selectedTicketType && !blockedReason
								? { name: selectedTicketType.name, price: priceLabel }
								: null
						}
						blockedReason={blockedReason}
						problem={emailProblem}
						isChecking={isCheckingEmail}
						onBack={
							hasMultipleTicketTypes && !blockedReason
								? () => setCurrentStep(1)
								: undefined
						}
						onContinue={handleEmailStepContinue}
					/>
				) : null}

				{currentStep === 3 ? (
					<AttendeesStep
						attendees={attendees}
						isGroup={isGroup}
						minAttendees={minAttendees}
						maxAttendees={maxAttendees}
						canAddAttendee={canAddAttendee}
						allowMultipleTicketsPerEmail={allowMultipleTicketsPerEmail}
						duplicateEmailIndexes={duplicateEmailIndexes}
						fieldErrors={fieldErrors}
						registeredIds={registeredIds}
						fields={fields}
						isEmailFixed={!skipsEmailStep}
						hasAcceptedTerms={hasAcceptedTerms}
						canSubmit={
							selectedTicketType !== null &&
							duplicateEmailIndexes.size === 0 &&
							hasAcceptedTerms &&
							!isCheckingEmail
						}
						onAcceptTerms={setHasAcceptedTerms}
						onUpdate={(index, key, value) =>
							patchAttendee(index, { [key]: value })
						}
						onUpdateCustomField={(index, key, value) =>
							patchAttendee(index, {
								custom_fields_data: {
									...attendees[index].custom_fields_data,
									[key]: value,
								},
							})
						}
						onAdd={addAttendee}
						onRemove={removeAttendee}
						// The email and ticket type are fixed once someone is registered.
						onBack={
							registeredIds.size > 0 ||
							(skipsEmailStep && !hasMultipleTicketTypes)
								? undefined
								: () => setCurrentStep(skipsEmailStep ? 1 : 2)
						}
						onSubmit={goToReview}
					/>
				) : null}

				{currentStep === 4 ? (
					<ReviewStep
						waitingList={isWaitingList}
						ticketType={selectedTicketType}
						price={priceLabel}
						priceDetail={priceDetail}
						error={submitError}
						attendees={attendees}
						isGroup={isGroup}
						fields={fields}
						isSubmitting={isSubmitting}
						onBack={() => setCurrentStep(3)}
						onSubmit={confirmInformation}
					/>
				) : null}

				{currentStep === 5 && checkout ? (
					<PaymentStep
						options={paymentOptions}
						ticketName={existingTicket?.ticket_type ?? selectedTicketType?.name}
						amount={
							checkout.total === null ? null : formatTicketPrice(checkout.total)
						}
						detail={
							(checkout.people ?? checkout.publicIds.length) > 1
								? `${checkout.people ?? checkout.publicIds.length} people`
								: null
						}
						referenceId={checkout.ticketPublicId}
						error={paymentError}
						isProcessing={isPaymentProcessing}
						canPay={!isPaymentProcessing}
						onPay={handleProceedPayment}
						onSubmitReceipt={handleSubmitReceipt}
						onPayLater={
							paymentOptions.pay_later
								? () =>
										finish({
											kind: "pay_later",
											publicIds: checkout.publicIds,
										})
								: undefined
						}
						onStartOver={checkout.ticketPublicId ? undefined : () => resetTo(1)}
					/>
				) : null}

				{currentStep === 6 && result ? (
					<CompleteStep
						result={result}
						eventSlug={eventSlug}
						email={email}
						payUrl={
							checkout?.ticketPublicId
								? buildPayLaterUrl(
										window.location.origin,
										eventSlug,
										formSlug,
										checkout.ticketPublicId,
									)
								: null
						}
						onPay={() => {
							setPaymentError(null);
							setCurrentStep(5);
						}}
						onGetAnother={
							allowMultipleTicketsPerEmail && !blockedReason
								? () => {
										resetTo(3);
										setClearedEmail(email);
										goToAttendees(email);
									}
								: undefined
						}
						onUseAnotherEmail={() => resetTo(firstStep)}
					/>
				) : null}
			</div>
		</>,
	);
}
