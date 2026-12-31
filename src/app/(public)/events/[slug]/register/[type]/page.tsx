import { PublicRegistrationForm } from "@/components/pages/public-registration/PublicRegistrationForm";

export default async function PublicRegistrationTypePage({
	params,
	searchParams,
}: {
	params: Promise<{ slug: string; type: string }>;
	searchParams: Promise<{ bundle?: string; rsvp?: string }>;
}) {
	const { slug, type } = await params;
	const { bundle, rsvp } = await searchParams;

	return (
		<PublicRegistrationForm
			eventSlug={slug}
			formSlug={type}
			bundleToken={bundle}
			rsvpToken={rsvp}
		/>
	);
}
