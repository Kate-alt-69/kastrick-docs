"use client";

// components/StorageConsentProvider.tsx — Global Cookies, Storage Consent, and
// Opt-In Offline Mode provider for Kastrick Documentation.
// Prompts cleanly when users first interact with storage-backed features (Pinned,
// Notebook, Search Pin, or Offline Mode) and exposes a Cookies / Features modal.

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { EngineBrowser } from "@/engine";
import { ensureSessionPartition, resetSessionPartition } from "@/lib/cacheManifest";
import {
	disableOfflineArchive,
	enableOfflineArchive,
	getOfflineArchiveMeta,
	type OfflineArchiveMeta,
} from "@/lib/offlineStorage";

const CONSENT_COOKIE_KEY = "kd_storage_consent";
const OFFLINE_FLAG_KEY = "kd_offline_enabled";

interface StorageConsentContextValue {
	hasConsent: boolean;
	offlineEnabled: boolean;
	offlineBusy: boolean;
	offlineStatus: string;
	offlineMeta: OfflineArchiveMeta | null;
	isOnline: boolean;
	/** Ensures storage consent before executing a storage-backed feature action. */
	requireConsent: (featureLabel: string, onAllowed: () => void) => void;
	/** Opens the Cookies & Features settings dialog. */
	openSettings: () => void;
}

const StorageConsentContext = createContext<StorageConsentContextValue>({
	hasConsent: false,
	offlineEnabled: false,
	offlineBusy: false,
	offlineStatus: "",
	offlineMeta: null,
	isOnline: true,
	requireConsent: (_label, onAllowed) => onAllowed(),
	openSettings: () => {},
});

export function useStorageConsent(): StorageConsentContextValue {
	return useContext(StorageConsentContext);
}

function readConsentCookie(): boolean {
	if (typeof document === "undefined") return false;
	return document.cookie.split(";").some((part) => part.trim() === `${CONSENT_COOKIE_KEY}=1`);
}

function writeConsentCookie(allowed: boolean): void {
	if (typeof document === "undefined") return;
	if (allowed) {
		const maxAge = 60 * 60 * 24 * 365;
		document.cookie = `${CONSENT_COOKIE_KEY}=1; path=/; max-age=${maxAge}; SameSite=Lax`;
	} else {
		document.cookie = `${CONSENT_COOKIE_KEY}=; path=/; max-age=0; SameSite=Lax`;
	}
}

function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function StorageConsentProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	const [hasConsent, setHasConsent] = useState(false);
	const [offlineEnabled, setOfflineEnabled] = useState(false);
	const [offlineBusy, setOfflineBusy] = useState(false);
	const [offlineStatus, setOfflineStatus] = useState("");
	const [offlineError, setOfflineError] = useState("");
	const [offlineMeta, setOfflineMeta] = useState<OfflineArchiveMeta | null>(null);
	const [isOnline, setIsOnline] = useState(true);

	const [promptOpen, setPromptOpen] = useState(false);
	const [settingsOpen, setSettingsOpen] = useState(false);
	const [pendingFeature, setPendingFeature] = useState("");
	const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

	// Initialize per-visitor session partition and re-roll cleanly on Ctrl+Shift+R.
	useEffect(() => {
		ensureSessionPartition(false);
		const onHardReloadKey = (event: KeyboardEvent) => {
			if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "r") {
				resetSessionPartition();
			}
		};
		window.addEventListener("keydown", onHardReloadKey);
		return () => window.removeEventListener("keydown", onHardReloadKey);
	}, []);

	// Hydrate consent, offline opt-in status, and live EngineBrowser network state.
	useEffect(() => {
		const consented = readConsentCookie();
		setHasConsent(consented);
		try {
			const enabled = localStorage.getItem(OFFLINE_FLAG_KEY) === "1";
			setOfflineEnabled(enabled);
			if (enabled) {
				void getOfflineArchiveMeta().then((meta) => setOfflineMeta(meta));
			}
		} catch {}

		try {
			setIsOnline(EngineBrowser.network.status().online);
			const unsubscribe = EngineBrowser.network.onchange((status) => {
				setIsOnline(status.online);
			});
			return () => unsubscribe();
		} catch {
			const onOnline = () => setIsOnline(true);
			const onOffline = () => setIsOnline(false);
			setIsOnline(navigator.onLine);
			window.addEventListener("online", onOnline);
			window.addEventListener("offline", onOffline);
			return () => {
				window.removeEventListener("online", onOnline);
				window.removeEventListener("offline", onOffline);
			};
		}
	}, []);

	const acceptConsent = useCallback(() => {
		writeConsentCookie(true);
		setHasConsent(true);
		setPromptOpen(false);
		const action = pendingAction;
		setPendingAction(null);
		setPendingFeature("");
		action?.();
	}, [pendingAction]);

	const declineConsent = useCallback(() => {
		setPromptOpen(false);
		setPendingAction(null);
		setPendingFeature("");
	}, []);

	const requireConsent = useCallback(
		(featureLabel: string, onAllowed: () => void) => {
			if (hasConsent) {
				onAllowed();
				return;
			}
			setPendingFeature(featureLabel);
			setPendingAction(() => onAllowed);
			setPromptOpen(true);
		},
		[hasConsent],
	);

	const openSettings = useCallback(() => {
		setPromptOpen(false);
		setSettingsOpen(true);
	}, []);

	const handleToggleOffline = useCallback(async () => {
		if (offlineBusy) return;
		setOfflineError("");

		if (!offlineEnabled) {
			if (!hasConsent) {
				writeConsentCookie(true);
				setHasConsent(true);
			}
			setOfflineBusy(true);
			try {
				const meta = await enableOfflineArchive((step) => setOfflineStatus(step));
				setOfflineMeta(meta);
				setOfflineEnabled(true);
				try {
					localStorage.setItem(OFFLINE_FLAG_KEY, "1");
				} catch {}
			} catch (err) {
				setOfflineError(err instanceof Error ? err.message : "Could not initialize Offline Mode.");
			} finally {
				setOfflineBusy(false);
			}
		} else {
			setOfflineBusy(true);
			setOfflineStatus("Clearing local offline archive…");
			try {
				await disableOfflineArchive();
				setOfflineEnabled(false);
				setOfflineMeta(null);
				setOfflineStatus("");
				try {
					localStorage.removeItem(OFFLINE_FLAG_KEY);
				} catch {}
			} finally {
				setOfflineBusy(false);
			}
		}
	}, [offlineBusy, offlineEnabled, hasConsent]);

	const handleResyncOffline = useCallback(async () => {
		if (offlineBusy) return;
		setOfflineError("");
		setOfflineBusy(true);
		try {
			const meta = await enableOfflineArchive((step) => setOfflineStatus(step));
			setOfflineMeta(meta);
		} catch (err) {
			setOfflineError(err instanceof Error ? err.message : "Failed to refresh offline archive.");
		} finally {
			setOfflineBusy(false);
		}
	}, [offlineBusy]);

	return (
		<StorageConsentContext.Provider
			value={{
				hasConsent,
				offlineEnabled,
				offlineBusy,
				offlineStatus,
				offlineMeta,
				isOnline,
				requireConsent,
				openSettings,
			}}
		>
			{children}

			{/* Subtle live offline indicator when browsing from the local compressed archive */}
			{!isOnline && offlineEnabled && (
				<div className="kd-offline-pill" role="status" aria-live="polite">
					<span className="kd-offline-dot" aria-hidden="true" />
					<span>Offline Mode · Compressed local archive</span>
				</div>
			)}

			{/* First-use Cookies & Local Storage Consent Popup */}
			{promptOpen && (
				<div className="kd-modal-backdrop" onClick={declineConsent}>
					<section
						className="kd-modal kd-consent-modal"
						role="dialog"
						aria-modal="true"
						aria-labelledby="kd-consent-title"
						onClick={(e) => e.stopPropagation()}
					>
						<div className="kd-consent-kicker">COOKIES &amp; LOCAL STORAGE</div>
						<h3 id="kd-consent-title">
							Allow browser storage{pendingFeature ? ` for ${pendingFeature}` : ""}?
						</h3>
						<p className="kd-consent-copy">
							Kastrick Documentation stores your Pinned pages, Notebook highlights, and
							optional Offline Mode archive directly in your browser. Nothing is sent to
							third-party ad or tracking networks.
						</p>
						<div className="kd-consent-actions">
							<button type="button" className="kd-btn-primary" onClick={acceptConsent}>
								Accept &amp; Continue
							</button>
							<button type="button" className="kd-btn-secondary" onClick={openSettings}>
								Cookies &amp; Features
							</button>
							<button type="button" className="kd-btn-secondary" onClick={declineConsent}>
								Decline
							</button>
						</div>
					</section>
				</div>
			)}

			{/* Cookies & Features Settings Modal (includes Opt-In Offline Mode) */}
			{settingsOpen && (
				<div className="kd-modal-backdrop" onClick={() => setSettingsOpen(false)}>
					<section
						className="kd-modal kd-features-modal"
						role="dialog"
						aria-modal="true"
						aria-labelledby="kd-features-title"
						onClick={(e) => e.stopPropagation()}
					>
						<header className="kd-features-head">
							<div>
								<div className="kd-consent-kicker">COOKIES / FEATURES</div>
								<h3 id="kd-features-title">Storage &amp; Offline Mode</h3>
							</div>
							<button
								type="button"
								className="kd-btn-secondary"
								onClick={() => setSettingsOpen(false)}
							>
								Close ×
							</button>
						</header>

						<div className="kd-feature-row">
							<div>
								<strong>Reading Storage (Cookies &amp; Local Storage)</strong>
								<p>
									Saves your Pinned pages, Notebook highlights, and pinned search panel
									locally in this browser.
								</p>
							</div>
							<button
								type="button"
								className={hasConsent ? "kd-toggle-btn is-on" : "kd-toggle-btn"}
								aria-pressed={hasConsent}
								onClick={() => {
									const next = !hasConsent;
									writeConsentCookie(next);
									setHasConsent(next);
								}}
							>
								{hasConsent ? "Enabled" : "Off"}
							</button>
						</div>

						<div className="kd-feature-row">
							<div>
								<strong>Offline Mode (Opt-In)</strong>
								<p>
									Requests browser Persistent Storage, downloads the current documentation
									into a compressed local archive, and keeps Next.js Engine pages and{" "}
									<code>/share</code> links working while offline.
								</p>
								{offlineStatus && <small className="kd-feature-status">{offlineStatus}</small>}
								{offlineError && <small className="kd-feature-error">{offlineError}</small>}
								{offlineMeta && offlineEnabled && (
									<div className="kd-offline-meta">
										<span>{offlineMeta.pageCount} routes cached</span>
										<span>{formatBytes(offlineMeta.compressedBytes)} compressed</span>
										<span>
											{offlineMeta.persisted ? "Persistent Storage granted" : "Standard storage"}
										</span>
										<span>
											Synced {new Date(offlineMeta.syncedAt).toLocaleTimeString()}
										</span>
									</div>
								)}
							</div>
							<div className="kd-feature-controls">
								<button
									type="button"
									className={offlineEnabled ? "kd-toggle-btn is-on" : "kd-toggle-btn"}
									aria-pressed={offlineEnabled}
									disabled={offlineBusy}
									onClick={handleToggleOffline}
								>
									{offlineBusy ? "Working…" : offlineEnabled ? "On" : "Off"}
								</button>
								{offlineEnabled && (
									<button
										type="button"
										className="kd-btn-secondary"
										disabled={offlineBusy || !isOnline}
										onClick={handleResyncOffline}
									>
										Sync now
									</button>
								)}
							</div>
						</div>
					</section>
				</div>
			)}
		</StorageConsentContext.Provider>
	);
}
