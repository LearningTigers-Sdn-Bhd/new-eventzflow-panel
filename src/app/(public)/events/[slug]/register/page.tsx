"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { EventPass } from "@/components/pages/public-registration/EventPass";
import { RegistrationNotice } from "@/components/pages/public-registration/RegistrationNotice";
import { RegistrationOptionCards } from "@/components/pages/public-registration/RegistrationOptionCards";
import { RegistrationShell } from "@/components/pages/public-registration/RegistrationShell";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublicEventById } from "@/lib/api/event/endpoints";
import {
	getPublicPassBundle,
	getPublicRegistrationForms,
} from "@/lib/api/public-registration";
import { buildPublicRegistrationLandingTitle } from "@/lib/public-registration/title";

function EventIntroduction({ description }: { description: string }) {
	const [intro] = description.split(/\r?\n\s*\r?\n/, 1);
	const copy = useRef<HTMLParagraphElement>(null);
	const [expanded, setExpanded] = useState(false);
	const [overflow, setOverflow] = useState(false);
	useEffect(() => {
		const element = copy.current;
		if (!element || expanded) return;
		const observer = new ResizeObserver(() =>
			setOverflow(element.scrollHeight > element.clientHeight + 1),
		);
		observer.observe(element);
		return () => observer.disconnect();
	}, [expanded]);

	return (
		<section aria-labelledby="event-about" className="mb-5 sm:mb-8">
			<h2
				id="event-about"
				className="flex items-center gap-3 font-semibold text-primary text-xs uppercase tracking-[0.14em]"
			>
				About this event
				<span aria-hidden className="h-px flex-1 bg-primary/20" />
			</h2>
			<p
				id="event-description"
				ref={copy}
				className={
					expanded
						? "mt-3 whitespace-pre-line leading-relaxed"
						: "mt-3 line-clamp-3 whitespace-pre-line leading-relaxed sm:line-clamp-4"
				}
			>
				{expanded ? description : intro}
			</p>
			{overflow || intro !== description ? (
				<button
					type="button"
					aria-expanded={expanded}
					aria-controls="event-description"
					onClick={() => setExpanded(!expanded)}
					className="group inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-sm font-semibold text-primary text-sm hover:underline"
				>
					{expanded ? "Show less" : "Read more"}{" "}
					<ChevronDown
						aria-hidden
						className="size-4 group-aria-expanded:rotate-180"
					/>
				</button>
			) : null}
		</section>
	);
}

export default function EventRegistrationLandingPage({
	params,
}: {
	params: Promise<{ slug: string }>;
}) {
	const { slug } = use(params);
	const searchParams = useSearchParams();
	const router = useRouter();
	const bundleToken = searchParams.get("bundle");

	const bundleQuery = useQuery({
		queryKey: ["public-pass-bundle", slug, bundleToken],
		queryFn: () => getPublicPassBundle(slug, bundleToken ?? ""),
		enabled: Boolean(bundleToken),
		retry: false,
	});

	useEffect(() => {
		if (!bundleToken || !bundleQuery.data) return;
		const formSlug = bundleQuery.data.registration_form.slug;
		router.replace(
			`/events/${encodeURIComponent(slug)}/register/${encodeURIComponent(formSlug)}?bundle=${encodeURIComponent(bundleToken)}`,
		);
	}, [bundleToken, bundleQuery.data, slug, router]);

	const eventQuery = useQuery({
		queryKey: ["public-event", slug],
		queryFn: () => getPublicEventById(slug),
	});

	const formsQuery = useQuery({
		queryKey: ["public-registration-forms", slug],
		queryFn: () => getPublicRegistrationForms(slug),
	});

	const event = eventQuery.data;
	const description = event?.description?.trim();

	useEffect(() => {
		document.title = buildPublicRegistrationLandingTitle(
			eventQuery.data?.title,
		);
	}, [eventQuery.data?.title]);

	if (bundleToken && !bundleQuery.isError) {
		return (
			<RegistrationShell>
				<div role="status" className="mx-auto max-w-md space-y-4 pt-20">
					<span className="sr-only">Opening your bundle</span>
					<Skeleton className="h-9 w-2/3" />
					<Skeleton className="h-12 w-full" />
				</div>
			</RegistrationShell>
		);
	}

	if (bundleToken) {
		return (
			<RegistrationShell>
				<div className="mx-auto max-w-md pt-20">
					<RegistrationNotice title="This bundle link doesn't work">
						{bundleQuery.error?.message}
					</RegistrationNotice>
				</div>
			</RegistrationShell>
		);
	}

	return (
		<RegistrationShell>
			<div className="registration-layout">
				<EventPass event={event} isLoading={eventQuery.isLoading} />

				<section className="registration-panel">
					{description ? (
						<EventIntroduction key={slug} description={description} />
					) : null}
					<h2 className="font-bold text-2xl tracking-tight sm:text-3xl">
						{event?.ended ? "This event has ended" : "Registration options"}
					</h2>
					{event?.ended ? (
						<p className="mt-2 text-muted-foreground">
							Already registered? Choose your option to find your registration.
						</p>
					) : null}
					<div className="mt-5">
						{formsQuery.isLoading ? (
							<div role="status" className="space-y-3">
								<span className="sr-only">Loading registration options</span>
								<Skeleton className="h-20 w-full" />
								<Skeleton className="h-20 w-full" />
							</div>
						) : formsQuery.isError ? (
							<RegistrationNotice title="Registration options couldn't load">
								Refresh the page to try again. If it keeps happening, contact
								the event organizer.
							</RegistrationNotice>
						) : formsQuery.data && formsQuery.data.length > 0 ? (
							<RegistrationOptionCards
								eventSlug={slug}
								forms={formsQuery.data}
								hasEnded={event?.ended ?? false}
							/>
						) : (
							<RegistrationNotice tone="info" title="Registration isn't open">
								There are no registration forms for this event right now.
							</RegistrationNotice>
						)}
					</div>
				</section>
			</div>
		</RegistrationShell>
	);
}
