"use client";

// components/GenerationOneEasterEgg.tsx — OS-native simulated terminal Easter egg
// for /nextjs-engine/v1 and the per-visitor hidden boundary route. Streams local-only
// browser diagnostics, stalls on "Retrieving information...", hijacks the tab title,
// and reveals procedurally glitched text with a rare polite variant and claimable Egg #2.

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { EngineBrowser } from "@/engine";
import { useStorageConsent } from "@/components/StorageConsentProvider";
import { claimSignal, readClaimedSignals } from "@/lib/cacheManifest";

type HostOs = "windows" | "macos" | "linux";
type VerdictKind = "hostile" | "calm" | "indexed";

interface TerminalLine {
	kind: "cmd" | "out" | "accent" | "warn" | "dim" | "ok";
	text: string;
	delayMs: number;
}

interface LocalDiagnostics {
	os: HostOs;
	osLabel: string;
	arch: string;
	browser: string;
	screen: string;
	viewport: string;
	dpr: string;
	cores: string;
	memory: string;
	timezone: string;
	language: string;
	gpu: string;
	network: string;
	localTime: string;
	hour: number;
	pid: number;
}

const GLITCH_GLYPHS = "!@#$%^&*_+-=<>?/\\|[]{}~0123456789ABCDEF";

/** Picks the terminal's final message with weighted rarity (~90% hostile, ~8% calm, ~2% indexed). */
function pickVerdict(): { kind: VerdictKind; text: string } {
	const roll = Math.random();
	if (roll < 0.02) {
		return { kind: "indexed", text: "We already indexed you." };
	}
	if (roll < 0.1) {
		return { kind: "calm", text: "You are supposed to be here..." };
	}
	return { kind: "hostile", text: "You aren't supposed to be here." };
}

/** Procedurally corrupts a fraction of characters in a string for live glitch animation. */
function glitchify(target: string, intensity: number): string {
	let out = "";
	for (let i = 0; i < target.length; i += 1) {
		const ch = target[i];
		if (ch === " " || Math.random() > intensity) {
			out += ch;
		} else {
			out += GLITCH_GLYPHS[Math.floor(Math.random() * GLITCH_GLYPHS.length)];
		}
	}
	return out;
}

/** Detects the visitor's desktop/mobile OS purely from client-side UA metadata. */
function detectHostOs(ua: string, platform: string): { os: HostOs; label: string } {
	const lower = `${ua} ${platform}`.toLowerCase();
	if (lower.includes("win")) {
		return { os: "windows", label: "Windows NT 10.0 (x64)" };
	}
	if (lower.includes("mac") || lower.includes("iphone") || lower.includes("ipad")) {
		return { os: "macos", label: "Darwin / macOS" };
	}
	return { os: "linux", label: "Linux / POSIX" };
}

/** Extracts a concise browser family string from navigator.userAgent. */
function detectBrowserName(ua: string): string {
	if (/Edg\//i.test(ua)) return "Microsoft Edge (Chromium)";
	if (/Firefox\//i.test(ua)) return "Mozilla Firefox (Gecko)";
	if (/Chrome\//i.test(ua)) return "Chromium / Chrome";
	if (/Safari\//i.test(ua)) return "Apple Safari (WebKit)";
	return "Standard Web Client";
}

/** Reads the local WebGL renderer string when exposed by the browser. */
function readLocalGpu(): string {
	try {
		const canvas = document.createElement("canvas");
		const gl =
			(canvas.getContext("webgl") as WebGLRenderingContext | null) ??
			(canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);
		if (!gl) return "Software / 2D Compositor";
		const ext = gl.getExtension("WEBGL_debug_renderer_info");
		if (ext) {
			const renderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
			if (typeof renderer === "string" && renderer.trim()) return renderer.trim();
		}
		const fallback = gl.getParameter(gl.RENDERER);
		return typeof fallback === "string" && fallback.trim() ? fallback.trim() : "WebGL Accelerated";
	} catch {
		return "Sandboxed GPU";
	}
}

/** Collects harmless, strictly local browser facts for the terminal output. */
function collectLocalDiagnostics(): LocalDiagnostics {
	const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
	const platform = typeof navigator !== "undefined" ? navigator.platform : "";
	const { os, label } = detectHostOs(ua, platform);
	const navExt = navigator as Navigator & { deviceMemory?: number };

	let networkLabel = "online";
	try {
		const net = EngineBrowser.network.status();
		networkLabel = net.online ? `online (${net.type || "unknown"})` : "offline";
	} catch {
		networkLabel = typeof navigator !== "undefined" && navigator.onLine ? "online" : "offline";
	}

	const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
	const now = new Date();

	return {
		os,
		osLabel: label,
		arch: platform || "unknown",
		browser: detectBrowserName(ua),
		screen: `${window.screen.width}x${window.screen.height} (${window.screen.colorDepth}-bit)`,
		viewport: `${window.innerWidth}x${window.innerHeight}`,
		dpr: `${(window.devicePixelRatio || 1).toFixed(2)}x`,
		cores: navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} logical threads` : "unreported",
		memory: navExt.deviceMemory ? `~${navExt.deviceMemory} GB` : "unreported",
		timezone: tz,
		language: navigator.languages?.join(", ") || navigator.language || "en",
		gpu: readLocalGpu(),
		network: networkLabel,
		localTime: now.toLocaleTimeString(),
		hour: now.getHours(),
		pid: 4100 + Math.floor(Math.random() * 4800),
	};
}

/** Builds the OS-flavored simulated command script from local browser diagnostics. */
function buildTerminalScript(info: LocalDiagnostics): TerminalLine[] {
	const prompt =
		info.os === "windows"
			? "PS C:\\Users\\visitor\\kastrick-docs>"
			: info.os === "macos"
				? "visitor@macbook-pro kastrick-docs %"
				: "visitor@workstation:~/kastrick-docs$";

	const sysCmd =
		info.os === "windows"
			? `${prompt} Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Architecture`
			: `${prompt} uname -srm && locale | grep LANG`;

	const grepCmd =
		info.os === "windows"
			? `${prompt} Select-String -Path .\\archive\\gen1.log -Pattern "CLIENT_PROBE"`
			: `${prompt} grep -E "CLIENT_PROBE|RENDERER|NET" /var/log/k8d/gen1-access.log`;

	const lines: TerminalLine[] = [
		{
			kind: "cmd",
			text: `${prompt} curl -sI https://kastrick.local/nextjs-engine/v1 | grep -iE "http|x-archive|x-trace"`,
			delayMs: 280,
		},
		{ kind: "warn", text: "HTTP/2 418 (Unlisted Archive Boundary)", delayMs: 360 },
		{ kind: "dim", text: `x-archive-generation: 1 (redacted · pid=${info.pid})`, delayMs: 170 },
		{ kind: "accent", text: "x-trace-mode: ACTIVE_SESSION_LOCK", delayMs: 220 },
		{ kind: "cmd", text: sysCmd, delayMs: 420 },
		{ kind: "out", text: `  host.os ......... ${info.osLabel}  [${info.arch}]`, delayMs: 150 },
		{ kind: "out", text: `  client.engine ... ${info.browser}`, delayMs: 130 },
		{ kind: "out", text: `  locale.tz ....... ${info.timezone}  (${info.language})`, delayMs: 130 },
		{ kind: "out", text: `  clock.local ..... ${info.localTime}`, delayMs: 130 },
		{ kind: "cmd", text: grepCmd, delayMs: 450 },
		{ kind: "out", text: `  display.screen .. ${info.screen}  @ ${info.dpr} DPR`, delayMs: 130 },
		{ kind: "out", text: `  display.window .. ${info.viewport} CSS px`, delayMs: 120 },
		{ kind: "out", text: `  cpu.threads ..... ${info.cores}`, delayMs: 120 },
		{ kind: "out", text: `  mem.hint ........ ${info.memory}`, delayMs: 120 },
		{ kind: "out", text: `  gpu.renderer .... ${info.gpu}`, delayMs: 150 },
		{ kind: "out", text: `  net.interface ... ${info.network}`, delayMs: 150 },
	];

	if (info.hour >= 22 || info.hour < 5) {
		lines.push({
			kind: "warn",
			text: `[CLOCK] ${info.localTime} — It's late. Why are you still digging?`,
			delayMs: 480,
		});
	}

	return lines;
}

export default function GenerationOneEasterEgg() {
	const [diagnostics, setDiagnostics] = useState<LocalDiagnostics | null>(null);
	const [visibleCount, setVisibleCount] = useState(0);
	const [phase, setPhase] = useState<"probe" | "retrieving" | "verdict">("probe");
	const [retrievePct, setRetrievePct] = useState(0);
	const [verdict] = useState(() => pickVerdict());
	const [glitchedText, setGlitchedText] = useState("");
	const [claimedList, setClaimedList] = useState<string[]>([]);
	const [eggTwoRevealed, setEggTwoRevealed] = useState(false);
	const [doxShown, setDoxShown] = useState(false);
	const pageRef = useRef<HTMLElement | null>(null);
	const bodyRef = useRef<HTMLDivElement | null>(null);
	const { requireConsent } = useStorageConsent();

	useEffect(() => {
		setDiagnostics(collectLocalDiagnostics());
		setClaimedList(readClaimedSignals());
	}, []);

	const script = useMemo(
		() => (diagnostics ? buildTerminalScript(diagnostics) : []),
		[diagnostics],
	);

	// Stream diagnostic lines, then pause, stall on "Retrieving information...", then drop the glitch verdict.
	useEffect(() => {
		if (!script.length) return;
		setVisibleCount(0);
		setPhase("probe");
		setRetrievePct(0);

		let elapsed = 200;
		const timers: number[] = [];

		script.forEach((line, index) => {
			elapsed += line.delayMs;
			timers.push(
				window.setTimeout(() => {
					setVisibleCount(index + 1);
				}, elapsed),
			);
		});

		// Silent pause before "Retrieving information..."
		const retrieveStart = elapsed + 1450;
		timers.push(
			window.setTimeout(() => {
				setPhase("retrieving");
				setRetrievePct(18);
			}, retrieveStart),
		);

		const ticks: Array<[number, number]> = [
			[380, 44],
			[820, 73],
			[1280, 91],
			[1760, 97],
		];
		ticks.forEach(([offset, pct]) => {
			timers.push(
				window.setTimeout(() => {
					setRetrievePct(pct);
				}, retrieveStart + offset),
			);
		});

		// Hang at 97% for 1.5s, then drop the procedural glitch verdict.
		const verdictAt = retrieveStart + 3250;
		timers.push(
			window.setTimeout(() => {
				setPhase("verdict");
			}, verdictAt),
		);
		timers.push(
			window.setTimeout(() => {
				setDoxShown(true);
			}, verdictAt + 1400),
		);

		return () => timers.forEach((id) => window.clearTimeout(id));
	}, [script]);

	// Temporarily hijack document.title during the retrieving & verdict phases.
	useEffect(() => {
		const originalTitle = document.title;
		if (phase === "retrieving") {
			document.title = "...";
		} else if (phase === "verdict") {
			document.title = verdict.kind === "calm" ? "..." : "NOT FOUND";
		}
		return () => {
			document.title = originalTitle;
		};
	}, [phase, verdict.kind]);

	// Procedural glitch text generator: scrambles aggressively on reveal, then pulses subtly.
	useEffect(() => {
		if (phase !== "verdict") return;
		let frame = 0;
		const target = verdict.text;
		const isCalm = verdict.kind === "calm";

		const interval = window.setInterval(() => {
			frame += 1;
			if (isCalm) {
				// Calm rare variant types cleanly with only rare micro-glitches.
				const revealed = target.slice(0, Math.min(target.length, Math.ceil(frame * 0.9)));
				const shimmer = frame > 45 && Math.random() < 0.08 ? glitchify(revealed, 0.08) : revealed;
				setGlitchedText(shimmer);
				return;
			}

			if (frame <= 14) {
				setGlitchedText(glitchify(target, Math.max(0.18, 0.85 - frame * 0.05)));
			} else if (frame % 9 === 0) {
				setGlitchedText(glitchify(target, 0.22));
			} else if (frame % 9 === 1) {
				setGlitchedText(glitchify(target, 0.09));
			} else {
				setGlitchedText(target);
			}
		}, isCalm ? 75 : 65);

		return () => window.clearInterval(interval);
	}, [phase, verdict]);

	// Reveal hidden "2" only if the visitor deletes the terminal or verdict block in DevTools Inspect.
	useEffect(() => {
		if (!pageRef.current || typeof MutationObserver === "undefined") return;
		const root = pageRef.current;
		const observer = new MutationObserver((mutations) => {
			for (const mutation of mutations) {
				for (const node of Array.from(mutation.removedNodes)) {
					if (node instanceof HTMLElement) {
						if (
							node.classList.contains("kd-term-window") ||
							node.classList.contains("kd-term-verdict") ||
							node.classList.contains("kd-term-body")
						) {
							setEggTwoRevealed(true);
							return;
						}
					}
				}
			}
		});
		observer.observe(root, { childList: true, subtree: true });
		return () => observer.disconnect();
	}, []);

	// Keep the terminal auto-scrolled to the latest line.
	useEffect(() => {
		if (bodyRef.current) {
			bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
		}
	}, [visibleCount, phase, retrievePct, doxShown]);

	const hostOs: HostOs = diagnostics?.os ?? "linux";
	const isClaimed = claimedList.includes("v1");

	const handleClaim = () => {
		requireConsent("Easter Egg Progress", () => {
			setClaimedList(claimSignal("v1"));
		});
	};

	const barFilled = Math.round((retrievePct / 100) * 18);
	const progressBar = "█".repeat(barFilled) + "░".repeat(Math.max(0, 18 - barFilled));

	return (
		<main ref={pageRef} className={`kd-term-page is-os-${hostOs}${phase === "verdict" ? " is-threat" : ""}`}>
			<section
				className={`kd-term-window is-os-${hostOs}${phase === "verdict" ? " is-glitch-active" : ""}`}
				aria-label="Simulated operating system terminal"
			>
				{/* Native OS-matched window chrome */}
				<header className="kd-term-titlebar">
					{hostOs === "macos" && (
						<>
							<div className="kd-term-traffic" aria-hidden="true">
								<span className="is-close" />
								<span className="is-min" />
								<span className="is-max" />
							</div>
							<div className="kd-term-title">
								visitor — zsh — {phase === "verdict" ? "REDACTED" : "kastrick-docs/v1"}
							</div>
							<div className="kd-term-spacer" aria-hidden="true" />
						</>
					)}

					{hostOs === "windows" && (
						<>
							<div className="kd-term-win-tab">
								<span className="kd-term-ps-icon" aria-hidden="true">&gt;_</span>
								<span>
									{phase === "verdict" ? "PowerShell · PID LOCKED" : "PowerShell · k8d-v1-trace"}
								</span>
							</div>
							<div className="kd-term-win-controls" aria-hidden="true">
								<span>&#x2500;</span>
								<span>&#x25A1;</span>
								<span className="is-win-close">&#x2715;</span>
							</div>
						</>
					)}

					{hostOs === "linux" && (
						<>
							<div className="kd-term-linux-left">
								<span className="kd-term-ps-icon" aria-hidden="true">$</span>
								<span>
									{phase === "verdict"
										? "root@k8d-boundary: [LOCKED]"
										: "visitor@workstation: ~/kastrick-docs"}
								</span>
							</div>
							<div className="kd-term-win-controls" aria-hidden="true">
								<span>&#x2500;</span>
								<span>&#x25A1;</span>
								<span className="is-win-close">&#x2715;</span>
							</div>
						</>
					)}
				</header>

				<div className="kd-term-body" ref={bodyRef} role="log" aria-live="polite">
					{hostOs === "windows" && (
						<div className="kd-term-line is-dim">
							PowerShell 7.4.6 — Kastrick Archive Shell
						</div>
					)}
					{hostOs === "macos" && (
						<div className="kd-term-line is-dim">
							Last login: {diagnostics?.localTime ?? "now"} on ttys001
						</div>
					)}
					{hostOs === "linux" && (
						<div className="kd-term-line is-dim">
							GNU bash, version 5.2 — session tty1
						</div>
					)}

					{script.slice(0, visibleCount).map((line, index) => (
						<div key={index} className={`kd-term-line is-${line.kind}`}>
							{line.text}
						</div>
					))}

					{(phase === "retrieving" || phase === "verdict") && (
						<div className="kd-term-retrieve">
							<div className="kd-term-line is-warn">Retrieving information...</div>
							<div className="kd-term-line is-dim">
								[{progressBar}] {retrievePct}% {retrievePct === 97 ? "— STALLED" : ""}
							</div>
						</div>
					)}

					{phase === "verdict" && (
						<div className={`kd-term-verdict is-${verdict.kind}`}>
							<span className="kd-term-glitch" data-text={glitchedText || verdict.text}>
								{glitchedText || verdict.text}
							</span>
						</div>
					)}

					{doxShown && diagnostics && (
						<div className="kd-term-dox">
							<div className="kd-term-line is-warn">
								[UPLINK] POST https://index.google.internal/v9/dox-ingest --host &quot;{diagnostics.osLabel}&quot;
							</div>
							<div className="kd-term-line is-dim">
								[UPLINK] forwarding gpu={diagnostics.gpu} tz={diagnostics.timezone} viewport={diagnostics.viewport} ... 200 OK
							</div>
							<div className="kd-term-line is-accent">
								[GOOGLE_INDEX] profile archived under session_pid={diagnostics.pid}
							</div>
						</div>
					)}

					<div className="kd-term-cursor-row" aria-hidden="true">
						<span className="kd-term-cursor" />
					</div>
				</div>

				{phase === "verdict" && (
					<footer className="kd-term-footer">
						<nav className="kd-v1-links" aria-label="Return to supported documentation">
							<Link href="/nextjs-engine/docs/3">Generation 3 docs ↗</Link>
							<Link href="/nextjs-engine/docs/2">Generation 2 archive ↗</Link>
							<Link href="/nextjs-engine">Engine overview ↗</Link>
						</nav>
					</footer>
				)}
			</section>

			{eggTwoRevealed && (
				<button
					type="button"
					className={"kd-hidden-egg-num" + (isClaimed ? " is-claimed" : "")}
					onClick={handleClaim}
					disabled={isClaimed}
					aria-label="2"
				>
					2
				</button>
			)}

			<span className="kd-term-watermark" aria-hidden="true">
				sandbox://local
			</span>
		</main>
	);
}
