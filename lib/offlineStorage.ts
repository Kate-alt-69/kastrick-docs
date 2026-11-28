"use client";

// lib/offlineStorage.ts — Opt-in Offline Mode storage manager for Kastrick Docs.
// Coordinates Persistent Storage requests, gzip-compressed documentation archive
// persistence in IndexedDB, Service Worker cache warming, and offline /share lookup.

import type { ShareRegistry } from "@/lib/content";

const DB_NAME = "kastrick-docs-offline-db";
const DB_VERSION = 1;
const STORE_NAME = "archives";
const ARCHIVE_KEY = "current-docs-archive";
const SW_URL = "/kd-offline-sw.js";
const CACHE_NAME = "kastrick-docs-offline-v1";

export interface OfflineArchiveMeta {
	syncedAt: string;
	persisted: boolean;
	pageCount: number;
	compressedBytes: number;
	rawBytes: number;
	registryRevision?: string;
}

export interface OfflineArchivePayload {
	version: number;
	syncedAt: string;
	generatedAt?: string;
	registryRevision?: string;
	shareRegistry?: ShareRegistry | null;
	routes: string[];
	pages: Array<{
		projectId: string;
		slug: string;
		title: string;
		markdown?: string;
	}>;
}

/** Opens the local IndexedDB database used to hold the compressed docs archive. */
function openArchiveDb(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		if (typeof indexedDB === "undefined") {
			reject(new Error("IndexedDB is unavailable in this browser."));
			return;
		}
		const request = indexedDB.open(DB_NAME, DB_VERSION);
		request.onupgradeneeded = () => {
			const db = request.result;
			if (!db.objectStoreNames.contains(STORE_NAME)) {
				db.createObjectStore(STORE_NAME);
			}
		};
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error ?? new Error("Failed to open offline storage."));
	});
}

/** Compresses a UTF-8 JSON string into a gzip Blob using the native CompressionStream API. */
async function compressJsonToGzip(jsonText: string): Promise<Blob> {
	const rawBytes = new TextEncoder().encode(jsonText);
	if (typeof CompressionStream === "undefined") {
		return new Blob([rawBytes], { type: "application/json" });
	}
	const stream = new Blob([rawBytes]).stream().pipeThrough(new CompressionStream("gzip"));
	return new Response(stream).blob();
}

/** Decompresses a stored gzip Blob back into a UTF-8 JSON string. */
async function decompressGzipToText(blob: Blob): Promise<string> {
	if (blob.type === "application/json" || typeof DecompressionStream === "undefined") {
		return blob.text();
	}
	try {
		const stream = blob.stream().pipeThrough(new DecompressionStream("gzip"));
		return await new Response(stream).text();
	} catch {
		return blob.text();
	}
}

/** Prompts the browser for Persistent Storage so the OS does not evict the offline archive. */
export async function requestPersistentStorage(): Promise<boolean> {
	try {
		if (typeof navigator === "undefined" || !navigator.storage?.persist) {
			return false;
		}
		const already = (await navigator.storage.persisted?.()) ?? false;
		if (already) return true;
		return await navigator.storage.persist();
	} catch {
		return false;
	}
}

/** Reads stored offline archive metadata from IndexedDB without decompressing the full payload. */
export async function getOfflineArchiveMeta(): Promise<OfflineArchiveMeta | null> {
	try {
		const db = await openArchiveDb();
		return await new Promise((resolve, reject) => {
			const tx = db.transaction(STORE_NAME, "readonly");
			const req = tx.objectStore(STORE_NAME).get(`${ARCHIVE_KEY}:meta`);
			req.onsuccess = () => resolve((req.result as OfflineArchiveMeta | undefined) ?? null);
			req.onerror = () => reject(req.error);
		});
	} catch {
		return null;
	}
}

/**
 * Reads the cached ShareRegistry from the compressed IndexedDB archive so
 * /share/<code> short links continue resolving when the user is completely offline.
 */
export async function readOfflineShareRegistry(): Promise<ShareRegistry | null> {
	try {
		const db = await openArchiveDb();
		const blob = await new Promise<Blob | null>((resolve, reject) => {
			const tx = db.transaction(STORE_NAME, "readonly");
			const req = tx.objectStore(STORE_NAME).get(ARCHIVE_KEY);
			req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
			req.onerror = () => reject(req.error);
		});
		if (!blob) return null;
		const text = await decompressGzipToText(blob);
		const parsed = JSON.parse(text) as Partial<OfflineArchivePayload>;
		return parsed.shareRegistry ?? null;
	} catch {
		return null;
	}
}

/** Registers the opt-in offline Service Worker. */
async function registerOfflineServiceWorker(): Promise<ServiceWorkerRegistration | null> {
	if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
		return null;
	}
	try {
		return await navigator.serviceWorker.register(SW_URL, { scope: "/" });
	} catch {
		return null;
	}
}

/**
 * Enables Offline Mode:
 * 1. Requests browser Persistent Storage.
 * 2. Downloads the current compressed documentation archive (or builds one from live routes).
 * 3. Stores the compressed archive in IndexedDB.
 * 4. Registers the Service Worker and pre-caches core pages, assets, and /share snapshots.
 */
export async function enableOfflineArchive(
	onProgress?: (status: string) => void,
): Promise<OfflineArchiveMeta> {
	onProgress?.("Requesting Persistent Storage…");
	const persisted = await requestPersistentStorage();

	onProgress?.("Downloading current documentation snapshot…");
	let compressedBlob: Blob | null = null;
	let payload: OfflineArchivePayload | null = null;
	let rawBytes = 0;

	// Prefer the build-time compressed archive when present.
	try {
		const gzResp = await fetch("/offline/kastrick-docs-bundle.json.gz", { cache: "no-cache" });
		if (gzResp.ok) {
			compressedBlob = await gzResp.blob();
			const text = await decompressGzipToText(compressedBlob);
			rawBytes = new TextEncoder().encode(text).length;
			payload = JSON.parse(text) as OfflineArchivePayload;
		}
	} catch {
		// Fall back to constructing a live compressed snapshot below.
	}

	// Fallback for local dev servers where sync_docs hasn't emitted the .gz bundle yet.
	if (!payload || !compressedBlob) {
		let shareRegistry: ShareRegistry | null = null;
		let registryRevision: string | undefined;
		try {
			const ptrResp = await fetch("/share/registry.json", { cache: "no-cache" });
			if (ptrResp.ok) {
				const ptr = (await ptrResp.json()) as { revision?: string; url?: string };
				if (ptr.revision && ptr.url) {
					registryRevision = ptr.revision;
					const regResp = await fetch(ptr.url, { cache: "no-cache" });
					if (regResp.ok) {
						shareRegistry = (await regResp.json()) as ShareRegistry;
					}
				}
			}
		} catch {
			// Continue with available live routes.
		}

		const routes = new Set<string>([
			"/",
			"/share",
			"/images/kastrick-logo.png",
			"/share/registry.json",
			window.location.pathname,
		]);
		if (registryRevision) {
			routes.add(`/share/registry.${registryRevision}.json`);
		}
		if (shareRegistry?.documentsById) {
			for (const doc of Object.values(shareRegistry.documentsById)) {
				routes.add(`/${doc.projectId}`);
				routes.add(`/${doc.projectId}/${doc.slug}`);
			}
		}

		payload = {
			version: 1,
			syncedAt: new Date().toISOString(),
			registryRevision,
			shareRegistry,
			routes: [...routes],
			pages: shareRegistry?.documentsById
				? Object.values(shareRegistry.documentsById).map((doc) => ({
					projectId: doc.projectId,
					slug: doc.slug,
					title: doc.slug,
				}))
				: [],
		};

		const jsonText = JSON.stringify(payload);
		rawBytes = new TextEncoder().encode(jsonText).length;
		onProgress?.("Compressing documentation archive…");
		compressedBlob = await compressJsonToGzip(jsonText);
	}

	const meta: OfflineArchiveMeta = {
		syncedAt: new Date().toISOString(),
		persisted,
		pageCount: Math.max(payload.pages.length, payload.routes.length),
		compressedBytes: compressedBlob.size,
		rawBytes,
		registryRevision: payload.registryRevision,
	};

	onProgress?.("Saving compressed archive to local storage…");
	const db = await openArchiveDb();
	await new Promise<void>((resolve, reject) => {
		const tx = db.transaction(STORE_NAME, "readwrite");
		const store = tx.objectStore(STORE_NAME);
		store.put(compressedBlob, ARCHIVE_KEY);
		store.put(meta, `${ARCHIVE_KEY}:meta`);
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error ?? new Error("Failed to save offline archive."));
	});

	onProgress?.("Activating offline Service Worker & caching routes…");
	await registerOfflineServiceWorker();

	// Pre-cache static routes & assets in Cache Storage so full Next.js Engine pages load offline.
	if (typeof caches !== "undefined") {
		try {
			const cache = await caches.open(CACHE_NAME);
			const uniqueRoutes = [...new Set(["/", "/share", "/images/kastrick-logo.png", ...payload.routes])];
			// Warm routes in small batches so the browser stays responsive.
			const batchSize = 8;
			for (let i = 0; i < uniqueRoutes.length; i += batchSize) {
				const slice = uniqueRoutes.slice(i, i + batchSize);
				onProgress?.(`Caching offline pages (${Math.min(i + batchSize, uniqueRoutes.length)}/${uniqueRoutes.length})…`);
				await Promise.allSettled(
					slice.map(async (route) => {
						const resp = await fetch(route, { cache: "no-cache" });
						if (resp.ok) {
							await cache.put(route, resp.clone());
						}
					}),
				);
			}
		} catch {
			// IndexedDB compressed archive remains stored even if Cache API is restricted.
		}
	}

	onProgress?.("Offline archive ready.");
	return meta;
}

/** Disables Offline Mode, clears the compressed IndexedDB archive, caches, and Service Worker. */
export async function disableOfflineArchive(): Promise<void> {
	try {
		const db = await openArchiveDb();
		await new Promise<void>((resolve, reject) => {
			const tx = db.transaction(STORE_NAME, "readwrite");
			tx.objectStore(STORE_NAME).clear();
			tx.oncomplete = () => resolve();
			tx.onerror = () => reject(tx.error);
		});
	} catch {
		// Ignore cleanup errors if DB was never created.
	}

	if (typeof caches !== "undefined") {
		try {
			await caches.delete(CACHE_NAME);
		} catch {}
	}

	if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
		try {
			const regs = await navigator.serviceWorker.getRegistrations();
			await Promise.all(
				regs
					.filter((reg) => reg.active?.scriptURL.includes("kd-offline-sw.js"))
					.map((reg) => reg.unregister()),
			);
		} catch {}
	}
}
