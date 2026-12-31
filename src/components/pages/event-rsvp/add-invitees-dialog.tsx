"use client";

import { useMutation } from "@tanstack/react-query";
import {
	Download,
	FileSpreadsheet,
	Loader2,
	Mails,
	UserPlus,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
	type AddInviteesResponse,
	addInvitees,
	type InviteeRow,
	type RsvpCustomField,
	updateInviteeSchema,
} from "@/lib/api/rsvp-invitation";
import { inviteesFromSheet, parseInviteeText } from "@/lib/rsvp/parse-invitees";
import { BLANK_INVITEE, InviteeFields } from "./invitee-fields";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

const METHODS = [
	{ value: "form", label: "Fill in details", icon: UserPlus },
	{ value: "paste", label: "Paste emails", icon: Mails },
	{ value: "file", label: "Upload Excel", icon: FileSpreadsheet },
] as const;
type Method = (typeof METHODS)[number]["value"];

interface PickedFile {
	name: string;
	rows: InviteeRow[];
	ignored: string[];
}

const people = (count: number) =>
	`${count} ${count === 1 ? "person" : "people"}`;

async function downloadTemplate(customFields: RsvpCustomField[]) {
	const xlsx = await import("xlsx-js-style");
	const headers = [
		"Email",
		"Name",
		"Phone",
		...customFields.map(({ label }) => label),
	];
	const sheet = xlsx.utils.aoa_to_sheet([headers]);
	sheet["!cols"] = headers.map((header) => ({
		wch: Math.max(24, header.length + 2),
	}));
	const book = xlsx.utils.book_new();
	xlsx.utils.book_append_sheet(book, sheet, "Invitees");
	xlsx.writeFile(book, "rsvp-invitees-template.xlsx");
}

/** Mounted only while open, so it always starts blank. */
export function AddInviteesDialog({
	eventId,
	customFields,
	onClose,
	onAdded,
}: {
	eventId: string;
	customFields: RsvpCustomField[];
	onClose: () => void;
	onAdded: () => void;
}) {
	const [method, setMethod] = useState<Method>("form");
	const [person, setPerson] = useState(BLANK_INVITEE);
	const [text, setText] = useState("");
	const [file, setFile] = useState<PickedFile | null>(null);
	const [result, setResult] = useState<AddInviteesResponse | null>(null);

	const rows =
		method === "form"
			? [person]
			: method === "paste"
				? parseInviteeText(text)
				: (file?.rows ?? []);

	const add = useMutation({
		mutationFn: (_: { another: boolean }) => addInvitees(eventId, rows),
		onSuccess: (response, { another }) => {
			onAdded();
			if (method === "form") {
				// One person: say what is wrong and keep what was typed.
				if (response.errors.length > 0) {
					return toast.error(response.errors[0].error);
				}
				if (response.skipped > 0) {
					return toast.error(`${person.email} is already on the list.`);
				}
			}
			if (response.errors.length > 0) return setResult(response);
			toast.success(
				`${people(response.created)} added${response.skipped ? `, ${response.skipped} already on the list` : ""}. Nothing has been sent yet.`,
			);
			if (!another) return onClose();
			setPerson(BLANK_INVITEE);
			document.getElementById("rsvp-email")?.focus();
		},
		onError: (error: Error) => toast.error(error.message),
	});

	function submit(another = false) {
		if (method === "form") {
			const problem = updateInviteeSchema.safeParse(person).error;
			if (problem) return toast.error(problem.issues[0].message);
		}
		add.mutate({ another });
	}

	async function readFile(picked: File | undefined) {
		setFile(null);
		if (!picked) return;
		if (picked.size > MAX_FILE_BYTES) {
			toast.error("Choose a file smaller than 5 MB.");
			return;
		}
		try {
			const xlsx = await import("xlsx-js-style");
			const book = xlsx.read(await picked.arrayBuffer());
			const parsed = inviteesFromSheet(
				xlsx.utils.sheet_to_json(book.Sheets[book.SheetNames[0]]),
				customFields,
			);
			if (!parsed.rows.some(({ email }) => email)) {
				toast.error("No emails found. The first sheet needs an Email column.");
				return;
			}
			setFile({ name: picked.name, ...parsed });
		} catch {
			toast.error("This file could not be read. Use an .xlsx or .csv file.");
		}
	}

	if (result) {
		return (
			<Dialog open onOpenChange={(open) => !open && onClose()}>
				<DialogContent className="rounded-none sm:max-w-xl">
					<DialogHeader>
						<DialogTitle>Some people were not added</DialogTitle>
						<DialogDescription>
							{result.created} added, {result.skipped} already on the list,{" "}
							{result.errors.length} not added.
						</DialogDescription>
					</DialogHeader>
					<ul className="max-h-60 space-y-1 overflow-y-auto border border-dashed p-3 text-sm">
						{result.errors.map((error) => (
							<li key={error.row}>
								<span className="font-medium">
									{error.email || `Entry ${error.row}`}
								</span>
								: {error.error}
							</li>
						))}
					</ul>
					<DialogFooter>
						<Button className="rounded-none" onClick={onClose}>
							Close
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		);
	}

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="max-h-[90dvh] overflow-y-auto rounded-none sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle>Add people to invite</DialogTitle>
					<DialogDescription>
						Nothing is sent yet. What you enter is already filled in when they
						register, and they can still change it.
					</DialogDescription>
				</DialogHeader>

				<form
					className="space-y-6"
					onSubmit={(event) => {
						event.preventDefault();
						submit();
					}}
				>
					<Tabs
						value={method}
						onValueChange={(value) => setMethod(value as Method)}
					>
						<TabsList className="flex h-auto w-full rounded-none">
							{METHODS.map(({ value, label, icon: Icon }) => (
								<TabsTrigger
									key={value}
									value={value}
									className="flex h-auto flex-1 flex-col items-center gap-1 whitespace-normal rounded-none py-2 sm:flex-row sm:justify-center sm:gap-2"
								>
									<Icon className="size-4" />
									{label}
								</TabsTrigger>
							))}
						</TabsList>

						<TabsContent value="form" className="mt-5">
							<InviteeFields
								customFields={customFields}
								values={person}
								onChange={setPerson}
							/>
						</TabsContent>

						<TabsContent value="paste" className="mt-5 space-y-1.5">
							<Label htmlFor="rsvp-emails">Email addresses</Label>
							<Textarea
								id="rsvp-emails"
								className="min-h-40 rounded-none"
								placeholder={"aina@company.com\nBen Lee <ben@company.com>"}
								value={text}
								onChange={(event) => setText(event.target.value)}
							/>
							<p className="text-muted-foreground text-xs">
								One per line, or separated by commas. This way adds emails and
								names only. To include phone numbers and other details, upload
								an Excel file.
							</p>
						</TabsContent>

						<TabsContent value="file" className="mt-5 space-y-5">
							<div className="flex flex-wrap items-center justify-between gap-3 border border-dashed p-4">
								<div className="min-w-0 flex-1 basis-60 space-y-1">
									<p className="font-medium text-sm">1. Fill in the template</p>
									<p className="text-muted-foreground text-xs">
										Columns: Email, Name, Phone
										{customFields.map(({ label }) => `, ${label}`)}. Only Email
										is required.
									</p>
								</div>
								<Button
									type="button"
									variant="outline"
									className="rounded-none"
									onClick={() => downloadTemplate(customFields)}
								>
									<Download className="size-4" />
									Download template
								</Button>
							</div>
							<div className="space-y-1.5 border border-dashed p-4">
								<Label htmlFor="rsvp-file">2. Upload it</Label>
								<Input
									id="rsvp-file"
									type="file"
									accept=".xlsx,.xls,.csv"
									className="rounded-none"
									onChange={(event) => readFile(event.target.files?.[0])}
								/>
								{file && (
									<div className="text-xs" role="status">
										<p>
											{people(file.rows.length)} found in {file.name}
										</p>
										{file.ignored.length > 0 && (
											<p className="text-amber-700 dark:text-amber-400">
												These columns match no field and are left out:{" "}
												{file.ignored.join(", ")}
											</p>
										)}
									</div>
								)}
							</div>
						</TabsContent>
					</Tabs>

					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							className="rounded-none"
							onClick={onClose}
						>
							Cancel
						</Button>
						{method === "form" && (
							<Button
								type="button"
								variant="outline"
								className="rounded-none"
								disabled={!person.email.trim() || add.isPending}
								onClick={() => submit(true)}
							>
								Save and add another
							</Button>
						)}
						<Button
							type="submit"
							className="rounded-none"
							disabled={
								rows.length === 0 ||
								(method === "form" && !person.email.trim()) ||
								add.isPending
							}
						>
							{add.isPending && <Loader2 className="size-4 animate-spin" />}
							{method === "form"
								? "Add person"
								: rows.length === 0
									? "Add people"
									: `Add ${people(rows.length)}`}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
