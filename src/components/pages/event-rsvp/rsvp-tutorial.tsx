"use client";

import { CircleHelp } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";

/** `start` is the second in public/videos/rsvp-tutorial.mp4 where the step begins. */
const STEPS = [
	{
		start: 4.0,
		title: "Add people",
		text: "Click Add people. Type one person's details, paste a list of emails, or upload the Excel template. Only the email is required. Nothing is sent yet.",
	},
	{
		start: 42.9,
		title: "Write your message",
		text: "Open the Settings tab. Write the email subject and message, choose the last day to reply, then click Save settings. The date, venue and buttons are added for you.",
	},
	{
		start: 60.0,
		title: "Send the invitations",
		text: "Go back to People and click Send. Check how many people will be invited, then confirm. Only people who were not invited yet get an email.",
	},
	{
		start: 74.5,
		title: "What your guest sees",
		text: "The email has an Accept and a Decline button. Accept opens your registration form with their details already filled in. Decline asks for a reason, which they can skip.",
	},
	{
		start: 109.1,
		title: "See who is coming",
		text: "The buttons above the list count each answer. Click one to see only those people. The Declined page shows the reasons, and Export downloads the list to Excel.",
	},
	{
		start: 126.2,
		title: "Remind people",
		text: "Click Send again and tick who to remind, such as people who never replied. You confirm before anything goes out.",
	},
	{
		start: 142.1,
		title: "Fix a wrong email",
		text: "Click the pencil, correct the email address and save. The old link stops working, so click Send to invite them at the new address.",
	},
];

function clock(seconds: number) {
	return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

/** The (?) button on the Invitations page: a video of every step, with the same steps in writing. */
export function RsvpTutorial() {
	const video = useRef<HTMLVideoElement>(null);

	function playFrom(start: number) {
		if (!video.current) return;
		video.current.currentTime = start;
		video.current.scrollIntoView({ block: "nearest" });
		// Browsers may refuse to play; the player's own button still works.
		video.current.play().catch(() => {});
	}

	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button variant="outline" size="sm" className="rounded-none">
					<CircleHelp className="size-4" />
					How it works
				</Button>
			</DialogTrigger>
			<DialogContent className="max-h-[90dvh] overflow-y-auto rounded-none sm:max-w-3xl">
				<DialogHeader>
					<DialogTitle>How to invite people</DialogTitle>
					<DialogDescription>
						Watch the whole video, or click a step to jump to it. The video has
						no sound.
					</DialogDescription>
				</DialogHeader>
				<video
					ref={video}
					className="aspect-[16/10] w-full border bg-muted"
					src="/videos/rsvp-tutorial.mp4"
					poster="/videos/rsvp-tutorial.jpg"
					aria-label="Video of the steps written below"
					preload="metadata"
					controls
					muted
					playsInline
				/>
				<ol className="divide-y divide-dashed border border-dashed">
					{STEPS.map(({ start, title, text }, index) => (
						<li key={title}>
							<button
								type="button"
								className="flex w-full gap-3 p-3 text-left hover:bg-muted focus-visible:bg-muted"
								onClick={() => playFrom(start)}
							>
								<span className="flex size-6 shrink-0 items-center justify-center bg-primary font-medium text-primary-foreground text-xs">
									{index + 1}
								</span>
								<span className="min-w-0 flex-1 space-y-1 text-sm">
									<span className="block font-medium">{title}</span>
									<span className="block text-muted-foreground">{text}</span>
								</span>
								<span className="shrink-0 text-muted-foreground text-xs tabular-nums">
									{clock(start)}
								</span>
							</button>
						</li>
					))}
				</ol>
			</DialogContent>
		</Dialog>
	);
}
