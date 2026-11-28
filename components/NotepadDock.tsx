"use client";

// components/NotepadDock.tsx — On-demand mini Notepad++-style dock for Pinned Pages
// and Personal Notebook entries. Designed to be lazy-loaded only when opened and
// registered as a Next.js Engine Gen 3 custom component ("kastrick-notepad-dock").
// Integrates directly with StorageConsentProvider (Cookies & local storage status).

import Link from "next/link";
import { useMemo, useState } from "react";
import { ProjectNameText } from "@/components/BrandText";
import { useStorageConsent } from "@/components/StorageConsentProvider";
import type { DocTrack } from "@/lib/content";

export interface NotepadBookmarkItem {
	key: string;
	projectId: string;
	projectName: string;
	track: DocTrack;
	slug: string;
	anchor: string;
	title: string;
}

export interface NotepadEntryItem {
	id: string;
	quote: string;
	note: string;
	projectId: string;
	projectName: string;
	track: DocTrack;
	slug: string;
	pageTitle: string;
	anchor: string;
	createdAt?: number;
}

export type NotepadTab = "pins" | "notebook";

export interface NotepadDockProps {
	/** Initial active tab when the dock opens. */
	activeTab: NotepadTab;
	/** Switch active tab callback. */
	onTabChange: (tab: NotepadTab) => void;
	/** Close dock callback. */
	onClose: () => void;
	/** Current project ID for "This project" scope filtering. */
	currentProjectId: string;
	/** Current page title for one-click pinning from the toolbar. */
	currentPageTitle: string;
	/** Persisted pinned pages list. */
	bookmarks: NotepadBookmarkItem[];
	/** Persisted notebook highlight entries. */
	notebook: NotepadEntryItem[];
	/** Toggle pin on current page. */
	onPinCurrentPage: () => void;
	/** Remove a pinned bookmark by key. */
	onRemoveBookmark: (key: string) => void;
	/** Update a notebook entry's inline note text. */
	onUpdateNote: (id: string, note: string) => void;
	/** Remove a notebook entry by ID. */
	onRemoveNote: (id: string) => void;
	/** Copy a notebook quote to clipboard. */
	onCopyQuote: (quote: string) => void;
	/** Export all notebook entries as a Markdown file. */
	onExportNotebook: () => void;
}

function buildSourceHref(item: {
	projectId: string;
	slug: string;
	anchor: string;
}): string {
	const anchor = item.anchor
		? "#-es?move=" + encodeURIComponent(item.anchor) + "&offset=-84&duration=550"
		: "";
	return "/" + item.projectId + "/" + item.slug + anchor;
}

function formatShortDate(timestamp?: number): string {
	if (!timestamp || !Number.isFinite(timestamp)) return "Saved";
	return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(
		new Date(timestamp),
	);
}

/**
 * Compact, minimizable Notepad++-inspired floating dock for Pinned Docs & Notebook.
 * Renders a tabbed header, line-numbered monospace gutter, inline note editing,
 * and a bottom status bar wired to StorageConsentProvider Cookies settings.
 */
export default function NotepadDock({
	activeTab,
	onTabChange,
	onClose,
	currentProjectId,
	currentPageTitle,
	bookmarks,
	notebook,
	onPinCurrentPage,
	onRemoveBookmark,
	onUpdateNote,
	onRemoveNote,
	onCopyQuote,
	onExportNotebook,
}: NotepadDockProps) {
	const [minimized, setMinimized] = useState(false);
	const [query, setQuery] = useState("");
	const [scope, setScope] = useState<"all" | "project">("all");
	const { hasConsent, openSettings } = useStorageConsent();

	const filteredBookmarks = useMemo(() => {
		const needle = query.trim().toLowerCase();
		return bookmarks.filter((item) => {
			if (scope === "project" && item.projectId !== currentProjectId) return false;
			if (!needle) return true;
			return (
				item.title.toLowerCase().includes(needle) ||
				item.projectName.toLowerCase().includes(needle) ||
				item.slug.toLowerCase().includes(needle)
			);
		});
	}, [bookmarks, query, scope, currentProjectId]);

	const filteredNotebook = useMemo(() => {
		const needle = query.trim().toLowerCase();
		return notebook.filter((item) => {
			if (scope === "project" && item.projectId !== currentProjectId) return false;
			if (!needle) return true;
			return (
				item.quote.toLowerCase().includes(needle) ||
				item.note.toLowerCase().includes(needle) ||
				item.pageTitle.toLowerCase().includes(needle) ||
				item.projectName.toLowerCase().includes(needle)
			);
		});
	}, [notebook, query, scope, currentProjectId]);

	const activeCount = activeTab === "pins" ? filteredBookmarks.length : filteredNotebook.length;

	return (
		<aside
			className={"kd-npp-dock" + (minimized ? " is-minimized" : "")}
			role="dialog"
			aria-label="Kastrick Docs Notepad"
		>
			<header className="kd-npp-titlebar">
				<div className="kd-npp-titlebar-left">
					<span className="kd-npp-dot" aria-hidden="true" />
					<span className="kd-npp-title">
						{activeTab === "pins" ? "pins.txt" : "notebook.md"} — K8D Notepad
					</span>
				</div>
				<div className="kd-npp-win-actions">
					<button
						type="button"
						className="kd-npp-win-btn"
						onClick={() => setMinimized((m) => !m)}
						title={minimized ? "Restore Notepad" : "Minimize Notepad"}
						aria-label={minimized ? "Restore Notepad" : "Minimize Notepad"}
					>
						{minimized ? "▢" : "—"}
					</button>
					<button
						type="button"
						className="kd-npp-win-btn is-close"
						onClick={onClose}
						title="Close Notepad"
						aria-label="Close Notepad"
					>
						×
					</button>
				</div>
			</header>

			<div className="kd-npp-tabs" role="tablist" aria-label="Notepad tabs">
				<button
					type="button"
					role="tab"
					aria-selected={activeTab === "pins"}
					className={"kd-npp-tab" + (activeTab === "pins" ? " is-active" : "")}
					onClick={() => {
						setMinimized(false);
						onTabChange("pins");
					}}
				>
					<span>pins.txt</span>
					<small>{bookmarks.length}</small>
				</button>
				<button
					type="button"
					role="tab"
					aria-selected={activeTab === "notebook"}
					className={"kd-npp-tab" + (activeTab === "notebook" ? " is-active" : "")}
					onClick={() => {
						setMinimized(false);
						onTabChange("notebook");
					}}
				>
					<span>notebook.md</span>
					<small>{notebook.length}</small>
				</button>
			</div>

			{!minimized && (
				<>
					<div className="kd-npp-toolbar">
						<input
							type="search"
							value={query}
							onChange={(event) => setQuery(event.target.value)}
							placeholder={
								activeTab === "pins" ? "Filter pinned pages..." : "Filter quotes & notes..."
							}
							className="kd-npp-search"
							aria-label="Filter Notepad entries"
						/>
						<div className="kd-npp-scope">
							<button
								type="button"
								className={scope === "all" ? "is-active" : ""}
								onClick={() => setScope("all")}
							>
								All
							</button>
							<button
								type="button"
								className={scope === "project" ? "is-active" : ""}
								onClick={() => setScope("project")}
							>
								Project
							</button>
						</div>
						{activeTab === "pins" ? (
							<button
								type="button"
								className="kd-npp-tool-btn"
								onClick={onPinCurrentPage}
								title={`Pin ${currentPageTitle}`}
							>
								+ Pin
							</button>
						) : (
							<button
								type="button"
								className="kd-npp-tool-btn"
								onClick={onExportNotebook}
								disabled={notebook.length === 0}
							>
								.md ↘
							</button>
						)}
					</div>

					<div className="kd-npp-editor">
						{activeTab === "pins" ? (
							filteredBookmarks.length === 0 ? (
								<div className="kd-npp-empty">
									<span className="kd-npp-gutter-num">01</span>
									<p>
										{bookmarks.length === 0
											? "// No pinned pages yet. Click + Pin to save this page."
											: "// No pinned pages match your filter."}
									</p>
								</div>
							) : (
								<ol className="kd-npp-lines">
									{filteredBookmarks.map((item, idx) => (
										<li key={item.key} className="kd-npp-line">
											<span className="kd-npp-gutter-num">
												{String(idx + 1).padStart(2, "0")}
											</span>
											<div className="kd-npp-line-body">
												<Link
													href={buildSourceHref(item)}
													className="kd-npp-pin-link"
													onClick={onClose}
												>
													<strong>{item.title}</strong>
													<small>
														<ProjectNameText
															projectId={item.projectId}
															name={item.projectName}
														/>{" "}
														· {item.track.toUpperCase()}
													</small>
												</Link>
												<button
													type="button"
													className="kd-npp-row-del"
													onClick={() => onRemoveBookmark(item.key)}
													aria-label={`Remove pin ${item.title}`}
													title="Unpin"
												>
													×
												</button>
											</div>
										</li>
									))}
								</ol>
							)
						) : filteredNotebook.length === 0 ? (
							<div className="kd-npp-empty">
								<span className="kd-npp-gutter-num">01</span>
								<p>
									{notebook.length === 0
										? "// Highlight any passage on a doc page and click Notebook."
										: "// No notebook entries match your filter."}
								</p>
							</div>
						) : (
							<ol className="kd-npp-lines">
								{filteredNotebook.map((item, idx) => (
									<li key={item.id} className="kd-npp-line is-note">
										<span className="kd-npp-gutter-num">
											{String(idx + 1).padStart(2, "0")}
										</span>
										<div className="kd-npp-note-body">
											<div className="kd-npp-note-head">
												<Link
													href={buildSourceHref(item)}
													className="kd-npp-note-source"
													onClick={onClose}
												>
													{item.pageTitle} ↗
												</Link>
												<span className="kd-npp-note-meta">
													{formatShortDate(item.createdAt)}
												</span>
											</div>
											<blockquote className="kd-npp-quote">{item.quote}</blockquote>
											<textarea
												className="kd-npp-textarea"
												value={item.note}
												onChange={(event) =>
													onUpdateNote(item.id, event.target.value)
												}
												placeholder="// Add note..."
												rows={2}
												aria-label={`Note for ${item.pageTitle}`}
											/>
											<div className="kd-npp-note-actions">
												<button
													type="button"
													onClick={() => onCopyQuote(item.quote)}
												>
													Copy
												</button>
												<button
													type="button"
													className="is-danger"
													onClick={() => onRemoveNote(item.id)}
												>
													Delete
												</button>
											</div>
										</div>
									</li>
								))}
							</ol>
						)}
					</div>

					<footer className="kd-npp-statusbar">
						<span>
							{activeCount} {activeCount === 1 ? "line" : "lines"} · UTF-8
						</span>
						<button
							type="button"
							className={"kd-npp-cookie-pill" + (hasConsent ? " is-on" : "")}
							onClick={openSettings}
							title="Manage Cookies & Local Storage"
						>
							Cookies: {hasConsent ? "On" : "Off"}
						</button>
					</footer>
				</>
			)}
		</aside>
	);
}
