"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublicRsvp } from "@/lib/api/rsvp-invitation";
import { RsvpAnswer } from "./rsvp-answer";

/**
 * Loads from the browser, not our server: the API limits requests per address,
 * and a big send would make every invitee share the server's one.
 */
export function RsvpPage({
	token,
	answer,
	via,
}: {
	token: string;
	answer: "accept" | "decline" | null;
	via?: string;
}) {
	const { data, error, refetch } = useQuery({
		queryKey: ["public-rsvp", token],
		queryFn: () => getPublicRsvp(token),
		retry: false,
		refetchOnWindowFocus: false,
	});

	return (
		<div className="flex min-h-screen w-full flex-col bg-[#FAF9F6] font-sans text-zinc-900 lg:flex-row">
			<div className="relative flex w-full shrink-0 flex-col justify-between gap-10 overflow-hidden bg-black p-6 text-white sm:p-12 lg:w-[45%] lg:p-20 xl:w-[40%]">
				<Image
					src="/images/homepage/HeroSection.webp"
					alt=""
					fill
					sizes="(max-width: 1023px) 100vw, 45vw"
					priority
					className="object-cover opacity-40"
				/>
				<Image
					src="/logo/LogoLight.png"
					alt="EventzFlow"
					width={160}
					height={46}
					className="relative h-8 w-auto self-start object-contain lg:h-10"
				/>
				<div className="relative space-y-3">
					<p className="text-sm text-white/80">You are invited to</p>
					<h1 className="break-words font-serif text-3xl leading-tight sm:text-5xl">
						{data?.event.title ?? "Your event"}
					</h1>
				</div>
			</div>
			<div className="flex flex-1 items-center justify-center p-6 sm:p-12">
				{data ? (
					<RsvpAnswer
						token={token}
						initial={data}
						initialAnswer={answer}
						via={via}
					/>
				) : error ? (
					<div role="alert" className="max-w-md space-y-4 text-center">
						<h2 className="font-serif text-3xl">
							We couldn't open your invitation
						</h2>
						<p className="text-zinc-600">
							{error.message}. If this keeps happening, please contact the
							organizer.
						</p>
						<Button
							className="rounded-none bg-brand-green text-black hover:bg-brand-green/80"
							onClick={() => refetch()}
						>
							Try again
						</Button>
					</div>
				) : (
					<div
						role="status"
						aria-label="Loading your invitation"
						className="w-full max-w-lg space-y-4"
					>
						<Skeleton className="h-10 w-3/4 bg-zinc-200" />
						<Skeleton className="h-24 w-full bg-zinc-200" />
						<Skeleton className="h-12 w-full bg-zinc-200" />
					</div>
				)}
			</div>
		</div>
	);
}
