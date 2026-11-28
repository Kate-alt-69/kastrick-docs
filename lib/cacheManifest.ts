"use client";

// lib/cacheManifest.ts — Internal session cache partition & signal registry.
// Assigns one deterministic-per-session token on first visit (re-rolled on
// Ctrl+Shift+R hard reload or fresh tab session) and persists claimed signals
// in localStorage without exposing static routes or sitemap entries.

const SESSION_SLOT_KEY = "_k8d_s";
const CLAIM_STORE_KEY = "kd_signals_claimed";

export type SignalSlotId = "404" | "v1";

// Base64-encoded partition entries (kept non-literal in source bundles).
const PARTITION_TABLE: readonly string[] = [
	"c2hvd21lZXJyb3I=",
	"d2FzdGhlcmVhbnl0aGluZw==",
	"d2lsbHRoZXJlYmUtYW55dGhpbmc=",
	"bm90aGluZy10by1zZWU=",
	"Z2VuMS13YXMtbmV2ZXItaGVyZQ==",
	"ZG9udC1sb29rLWJhY2s=",
	"d2hvLWxlZnQtdGhpcy1vcGVu",
	"c3RpbGwtbGlzdGVuaW5n",
	"cmVkYWN0ZWQtaW5kZXg=",
	"YmVmb3JlLXRoZS1yZXdyaXRl",
	"ZGVhZC1icmFuY2g=",
	"Z2hvc3QtY29tbWl0",
	"dW5saXN0ZWQtYm91bmRhcnk=",
	"eW91LWZvdW5kLXRoZS1zZWFt",
	"d2h5LWRpZC15b3UtdHlwZS10aGF0",
	"YXJjaGl2ZS16ZXJv",
	"dHJhY2UtbWUtYmFjaw==",
	"dm9pZC11cGxpbms=",
	"bGFzdC1rbm93bi1idWlsZA==",
	"bm90LWluLXRoZS1tYW5pZmVzdA==",
	"ZWNoby1pbi10aGUtc2hlbGw=",
	"c3RvcC1kaWdnaW5n",
	"bGVmdC1pbi10aGUtZGFyaw==",
	"d2hhdC13YXMtYnVyaWVk",
];

function decodeEntry(encoded: string): string {
	try {
		return typeof atob === "function" ? atob(encoded) : "";
	} catch {
		return "";
	}
}

function randomIndex(max: number): number {
	if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
		const buf = new Uint32Array(1);
		crypto.getRandomValues(buf);
		return buf[0] % max;
	}
	return Math.floor(Math.random() * max);
}

/** Normalize a URL pathname for partition comparison (strips leading/trailing slashes and '!'). */
function normalizePathToken(pathname: string): string {
	let clean = pathname.trim().toLowerCase();
	try {
		clean = decodeURIComponent(clean);
	} catch {}
	clean = clean.replace(/^\/+|\/+$/g, "").replace(/!+$/g, "");
	return clean;
}

/**
 * Ensures the current browser session has exactly 1 randomly chosen partition index.
 * Persists across normal navigation until the tab/session ends or Ctrl+Shift+R clears it.
 */
export function ensureSessionPartition(forceReset = false): number {
	if (typeof window === "undefined") return 0;
	try {
		if (!forceReset) {
			const existing = window.sessionStorage.getItem(SESSION_SLOT_KEY);
			if (existing !== null) {
				const parsed = Number.parseInt(existing, 10);
				if (Number.isInteger(parsed) && parsed >= 0 && parsed < PARTITION_TABLE.length) {
					return parsed;
				}
			}
		}
		const next = randomIndex(PARTITION_TABLE.length);
		window.sessionStorage.setItem(SESSION_SLOT_KEY, String(next));
		return next;
	} catch {
		return randomIndex(PARTITION_TABLE.length);
	}
}

/** Clears the active session partition so the next load assigns a fresh token. */
export function resetSessionPartition(): void {
	if (typeof window === "undefined") return;
	try {
		window.sessionStorage.removeItem(SESSION_SLOT_KEY);
	} catch {}
}

/** Checks whether the given pathname matches this visitor's sole valid session entry. */
export function matchesActiveBoundary(pathname: string): boolean {
	if (typeof window === "undefined") return false;
	const idx = ensureSessionPartition(false);
	const expected = decodeEntry(PARTITION_TABLE[idx] ?? "");
	if (!expected) return false;
	return normalizePathToken(pathname) === expected;
}

/** Reads the list of claimed signal IDs from localStorage. */
export function readClaimedSignals(): SignalSlotId[] {
	if (typeof window === "undefined") return [];
	try {
		const raw = window.localStorage.getItem(CLAIM_STORE_KEY);
		if (!raw) return [];
		const parsed: unknown = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter((item): item is SignalSlotId => item === "404" || item === "v1");
	} catch {
		return [];
	}
}

/** Marks a signal slot ("404" or "v1") as claimed and returns the updated set. */
export function claimSignal(slot: SignalSlotId): SignalSlotId[] {
	const current = readClaimedSignals();
	if (current.includes(slot)) return current;
	const next: SignalSlotId[] = [...current, slot];
	if (typeof window !== "undefined") {
		try {
			window.localStorage.setItem(CLAIM_STORE_KEY, JSON.stringify(next));
		} catch {}
	}
	return next;
}
