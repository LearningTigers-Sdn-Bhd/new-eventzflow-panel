import type { Metadata } from "next";
import { RsvpPage } from "./rsvp-page";

// The address is the invitee's personal key: keep it out of search and referrers.
export const metadata: Metadata = {
	title: "Your invitation",
	robots: { index: false, follow: false },
	referrer: "no-referrer",
};

export default async function Page({
	params,
	searchParams,
}: {
	params: Promise<{ token: string }>;
	searchParams: Promise<{ answer?: string; via?: string }>;
}) {
	const { token } = await params;
	const { answer, via } = await searchParams;

	return (
		<RsvpPage
			token={decodeURIComponent(token)}
			answer={answer === "accept" || answer === "decline" ? answer : null}
			via={via}
		/>
	);
}
