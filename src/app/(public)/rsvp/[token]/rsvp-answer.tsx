"use client";

import { useMutation } from "@tanstack/react-query";
import { CalendarDays, Clock, Loader2, MapPin } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { answerPublicRsvp, type PublicRsvp } from "@/lib/api/rsvp-invitation";

// A fixed zone, so the server and the browser print the same text.
const formatEventTime = (value: string) =>
	new Intl.DateTimeFormat("en-GB", {
		dateStyle: "full",
		timeStyle: "short",
		hour12: true,
		timeZone: "Asia/Kuala_Lumpur",
	}).format(new Date(value));

const FIELD =
	"rounded-none border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 dark:bg-white";
// Equal widths on the right, main action last; on phones it stacks with the main action on top.
const ACTIONS =
	"grid gap-3 sm:ml-auto sm:w-fit sm:auto-cols-fr sm:grid-flow-col";
const PRIMARY =
	"-order-1 h-12 px-6 sm:order-last rounded-none bg-brand-green text-black hover:bg-brand-green/80";
const SECONDARY =
	"h-12 px-6 rounded-none border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-300 dark:bg-white dark:hover:bg-zinc-100";

function heading(data: PublicRsvp, declining: boolean) {
	const firstName = data.name?.split(" ")[0];
	if (declining) return "You can't make it?";
	if (data.status === "registered") return "You're registered";
	if (data.status === "accepted") return "One more step";
	if (data.status === "declined") return "You declined";
	if (data.closed) return "Replies are closed";
	return firstName ? `${firstName}, will you join us?` : "Will you join us?";
}

function explanation(data: PublicRsvp, declining: boolean) {
	if (declining)
		return data.ticket_public_id
			? "Your ticket may be cancelled when you confirm."
			: "Let the organizer know, so your place can go to someone else.";
	if (data.status === "registered")
		return "Your ticket was sent to your email. We look forward to seeing you.";
	if (data.closed)
		return "This invitation no longer takes replies. Please contact the organizer.";
	if (data.status === "accepted")
		return "You accepted, but you still need to register to get your ticket.";
	if (data.status === "declined")
		return data.ticket_public_id
			? "Your answer is recorded. Your ticket is still active, so please contact the organizer about it."
			: "Thank you for letting us know. If your plans change, you can still accept.";
	return "If you accept, we take you to the registration form to get your ticket.";
}

export function RsvpAnswer({
	token,
	initial,
	initialAnswer,
	via,
}: {
	token: string;
	initial: PublicRsvp;
	/** From the button in the message. Never sent by itself: the person confirms here. */
	initialAnswer: "accept" | "decline" | null;
	via?: string;
}) {
	const [data, setData] = useState(initial);
	const [declining, setDeclining] = useState(
		initialAnswer === "decline" &&
			initial.status !== "declined" &&
			!initial.closed,
	);
	const [reason, setReason] = useState("");
	const [name, setName] = useState("");

	const reply = useMutation({
		mutationFn: (answer: "accept" | "decline") =>
			answerPublicRsvp(token, {
				answer,
				via,
				...(answer === "decline" ? { reason, name } : {}),
			}),
		onSuccess: (next) => {
			setData(next);
			setDeclining(false);
			if (next.status === "accepted" && next.registration_url) {
				window.location.assign(next.registration_url);
			}
		},
	});

	const { event } = data;
	const venue = [event.venue_name, event.venue_address]
		.filter(Boolean)
		.join(", ");
	const spinner = reply.isPending && (
		<Loader2 className="size-4 animate-spin" aria-hidden />
	);

	return (
		<div className="w-full max-w-lg space-y-8">
			<div className="space-y-3" aria-live="polite">
				<h2 className="break-words font-serif text-3xl leading-tight sm:text-4xl">
					{heading(data, declining)}
				</h2>
				<p className="text-zinc-600">{explanation(data, declining)}</p>
			</div>

			<ul className="space-y-3 border-zinc-200 border-y py-5 text-sm">
				{event.start_date && (
					<li className="flex gap-3">
						<CalendarDays className="size-5 shrink-0 text-zinc-500" />
						{formatEventTime(event.start_date)}
					</li>
				)}
				{venue && (
					<li className="flex gap-3">
						<MapPin className="size-5 shrink-0 text-zinc-500" />
						{venue}
					</li>
				)}
				{data.reply_deadline && !data.closed && (
					<li className="flex gap-3">
						<Clock className="size-5 shrink-0 text-zinc-500" />
						Reply by {formatEventTime(data.reply_deadline)}
					</li>
				)}
			</ul>

			{reply.error && (
				<p role="alert" className="border border-red-600 p-3 text-red-700">
					{reply.error.message}
				</p>
			)}

			{declining ? (
				<form
					className="space-y-5"
					onSubmit={(submitEvent) => {
						submitEvent.preventDefault();
						reply.mutate("decline");
					}}
				>
					{!data.name && (
						<div className="space-y-1.5">
							<Label htmlFor="rsvp-name">Your name (optional)</Label>
							<Input
								id="rsvp-name"
								autoComplete="name"
								maxLength={255}
								className={FIELD}
								value={name}
								onChange={(change) => setName(change.target.value)}
							/>
						</div>
					)}
					<div className="space-y-1.5">
						<Label htmlFor="rsvp-reason">Reason (optional)</Label>
						<Textarea
							id="rsvp-reason"
							maxLength={1000}
							className={FIELD}
							value={reason}
							onChange={(change) => setReason(change.target.value)}
						/>
					</div>
					<div className={ACTIONS}>
						<Button
							type="button"
							variant="outline"
							className={SECONDARY}
							disabled={reply.isPending}
							onClick={() => setDeclining(false)}
						>
							Go back
						</Button>
						<Button
							type="submit"
							className={PRIMARY}
							disabled={reply.isPending}
						>
							{spinner}
							Confirm I can't attend
						</Button>
					</div>
				</form>
			) : (
				!data.closed && (
					<div className={ACTIONS}>
						{data.status !== "registered" && (
							<Button
								type="button"
								className={PRIMARY}
								disabled={reply.isPending}
								onClick={() => reply.mutate("accept")}
							>
								{spinner}
								{
									{
										no_reply: "Yes, I'll attend",
										accepted: "Continue to registration",
										declined: "I can attend after all",
									}[data.status]
								}
							</Button>
						)}
						{data.status !== "declined" && (
							<Button
								type="button"
								variant="outline"
								className={SECONDARY}
								disabled={reply.isPending}
								onClick={() => setDeclining(true)}
							>
								I can't attend
							</Button>
						)}
					</div>
				)
			)}
		</div>
	);
}
