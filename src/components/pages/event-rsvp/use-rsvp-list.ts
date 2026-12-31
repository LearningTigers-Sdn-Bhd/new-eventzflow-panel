import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import type { PaginationState } from "@tanstack/react-table";
import { useState } from "react";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/use-debounce";
import {
	downloadRsvpReport,
	getRsvpInvitations,
	type RsvpGroup,
} from "@/lib/api/rsvp-invitation";

/** The invite list with search, paging and Excel export, for one group or everyone. */
export function useRsvpList(eventId: string, group?: RsvpGroup) {
	const queryClient = useQueryClient();
	const [search, setSearch] = useState("");
	const [pagination, setPagination] = useState<PaginationState>({
		pageIndex: 0,
		pageSize: 25,
	});
	const debouncedSearch = useDebounce(search, 300).trim();

	const query = useQuery({
		queryKey: ["rsvp", eventId, "list", group, debouncedSearch, pagination],
		queryFn: () =>
			getRsvpInvitations({
				eventId,
				group,
				search: debouncedSearch || undefined,
				page: pagination.pageIndex + 1,
				perPage: pagination.pageSize,
			}),
		placeholderData: keepPreviousData,
	});

	const exportReport = useMutation({
		mutationFn: () => downloadRsvpReport(eventId, group),
		onSuccess: (blob) => {
			const url = URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.href = url;
			link.download = `${group ?? "rsvp"}-event-${eventId}.xlsx`;
			link.click();
			URL.revokeObjectURL(url);
		},
		onError: () => toast.error("Could not export the list."),
	});

	const toFirstPage = () =>
		setPagination((current) => ({ ...current, pageIndex: 0 }));

	return {
		query,
		exportReport,
		toFirstPage,
		refresh: () =>
			queryClient.invalidateQueries({ queryKey: ["rsvp", eventId, "list"] }),
		tableProps: {
			response: query.data,
			search,
			onSearchChange: (value: string) => {
				setSearch(value);
				toFirstPage();
			},
			pagination,
			onPaginationChange: setPagination,
		},
	};
}
