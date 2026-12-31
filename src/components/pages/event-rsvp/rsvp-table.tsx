"use client";

import {
	type ColumnDef,
	getCoreRowModel,
	type PaginationState,
	type RowSelectionState,
	useReactTable,
	type VisibilityState,
} from "@tanstack/react-table";
import { MailQuestion } from "lucide-react";
import { type ReactNode, useState } from "react";
import {
	DesktopView,
	MobileView,
	ResponsiveLayout,
	TabletView,
} from "@/components/admin-ui/layout/responsive-layout";
import { BaseTable } from "@/components/admin-ui/table/base-table";
import { BaseTableControl } from "@/components/admin-ui/table/control/base-table-control";
import { DataPagination } from "@/components/data-pagination";
import { EmptyState } from "@/components/data-state";
import type {
	RsvpInvitation,
	RsvpListResponse,
} from "@/lib/api/rsvp-invitation";
import { hiddenCustomColumns } from "./rsvp-labels";

interface RsvpTableProps {
	response: RsvpListResponse | undefined;
	columns: ColumnDef<RsvpInvitation>[];
	renderCard: (invitation: RsvpInvitation) => ReactNode;
	empty: { title: string; description: string };
	search: string;
	onSearchChange: (value: string) => void;
	pagination: PaginationState;
	onPaginationChange: (pagination: PaginationState) => void;
	/** Keyed by invitation id, so a selection survives changing pages. */
	selection?: RowSelectionState;
	onSelectionChange?: (selection: RowSelectionState) => void;
}

export function RsvpTable({
	response,
	columns,
	renderCard,
	empty: emptyList,
	search,
	onSearchChange,
	pagination,
	onPaginationChange,
	selection = {},
	onSelectionChange,
}: RsvpTableProps) {
	const empty = search
		? { title: "No match", description: "Try another name, email or detail." }
		: emptyList;
	const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
		() => hiddenCustomColumns(response?.custom_fields ?? []),
	);
	const data = response?.data ?? [];

	const table = useReactTable({
		data,
		columns,
		getRowId: (invitation) => String(invitation.id),
		getCoreRowModel: getCoreRowModel(),
		enableSorting: false,
		enableRowSelection: Boolean(onSelectionChange),
		onRowSelectionChange: (updater) =>
			onSelectionChange?.(
				typeof updater === "function" ? updater(selection) : updater,
			),
		onColumnVisibilityChange: setColumnVisibility,
		manualPagination: true,
		manualFiltering: true,
		pageCount: response?.pagination.total_pages ?? 0,
		onPaginationChange: (updater) =>
			onPaginationChange(
				typeof updater === "function" ? updater(pagination) : updater,
			),
		state: { columnVisibility, pagination, rowSelection: selection },
	});

	const cards = data.length ? (
		data.map((invitation) => (
			<div
				key={invitation.id}
				className="space-y-2 rounded-none border border-dashed p-3"
			>
				{renderCard(invitation)}
			</div>
		))
	) : (
		<div className="col-span-full">
			<EmptyState {...empty} icon={<MailQuestion />} height="h-auto" />
		</div>
	);

	return (
		<div className="w-full">
			<BaseTableControl
				table={table}
				searchConfig={{
					searchConfig: {
						placeholder: "Search any detail...",
						enableCustomSearch: true,
						columns: ["email"],
						controlled: { value: search, onChange: onSearchChange },
					},
				}}
				desktopConfig={{
					controlConfigs: [
						{
							label: "Columns",
							columnId: "visibility",
							type: "visibility",
							excludeColumns: [],
						},
					],
				}}
				mobileConfig={{ controlConfigs: [] }}
			/>
			<div className="min-h-[calc(100vh-380px)]">
				<ResponsiveLayout>
					<DesktopView>
						<div className="overflow-x-auto">
							<BaseTable
								table={table}
								emptyStateConfig={{
									title: empty.title,
									desc: empty.description,
									icon: <MailQuestion />,
									action: null,
								}}
							/>
						</div>
					</DesktopView>
					<MobileView>
						<div className="space-y-2">{cards}</div>
					</MobileView>
					<TabletView>
						<div className="grid grid-cols-2 gap-4">{cards}</div>
					</TabletView>
				</ResponsiveLayout>
			</div>
			<DataPagination
				table={table}
				totalRows={response?.pagination.total_count ?? 0}
				pageSize={pagination.pageSize}
				onPageSizeChange={(pageSize) =>
					onPaginationChange({ pageIndex: 0, pageSize })
				}
			/>
		</div>
	);
}
