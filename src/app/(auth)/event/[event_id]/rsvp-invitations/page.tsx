"use client";

import { Settings2, Users } from "lucide-react";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { use } from "react";
import { RsvpInvitationsView } from "@/components/pages/event-rsvp/rsvp-invitations-view";
import { RsvpPageGuard } from "@/components/pages/event-rsvp/rsvp-page-guard";
import { RsvpSettingsForm } from "@/components/pages/event-rsvp/rsvp-settings-form";
import { RsvpTutorial } from "@/components/pages/event-rsvp/rsvp-tutorial";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSetEventActions } from "@/hooks/use-set-event-actions";

const TABS = [
	{ value: "people", label: "People", icon: Users },
	{ value: "settings", label: "Settings", icon: Settings2 },
] as const;

const HELP = <RsvpTutorial />;

export default function RsvpInvitationsPage({
	params,
}: {
	params: Promise<{ event_id: string }>;
}) {
	const { event_id } = use(params);
	useSetEventActions(HELP);
	const [tab, setTab] = useQueryState(
		"tab",
		parseAsStringLiteral(TABS.map(({ value }) => value)).withDefault("people"),
	);

	return (
		<RsvpPageGuard eventId={event_id}>
			{(canManage) =>
				canManage ? (
					<Tabs
						value={tab}
						onValueChange={(value) => setTab(value as typeof tab)}
						className="w-full"
					>
						<div className="w-full border-y border-dashed">
							<TabsList className="flex h-12 w-full rounded-none">
								{TABS.map(({ value, label, icon: Icon }) => (
									<TabsTrigger
										key={value}
										value={value}
										className="flex flex-1 items-center justify-center gap-2 rounded-none"
									>
										<Icon className="size-4" />
										{label}
									</TabsTrigger>
								))}
							</TabsList>
						</div>
						<TabsContent value="people" className="mt-6 min-w-0">
							<RsvpInvitationsView eventId={event_id} canManage />
						</TabsContent>
						<TabsContent value="settings" className="mt-6">
							<RsvpSettingsForm eventId={event_id} />
						</TabsContent>
					</Tabs>
				) : (
					<RsvpInvitationsView eventId={event_id} canManage={false} />
				)
			}
		</RsvpPageGuard>
	);
}
