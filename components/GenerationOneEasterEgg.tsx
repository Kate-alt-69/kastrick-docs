"use client";

// components/GenerationOneEasterEgg.tsx — OS-native simulated terminal Easter egg
// for /nextjs-engine/v1. Detects the visitor's OS to render a matching Windows
// Terminal, macOS Terminal, or Linux Bash window and streams harmless local-only
// browser diagnostics styled as real shell commands. Zero network calls are made.

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { EngineBrowser } from "@/engine";

type HostOs = "windows" | "macos" | "linux";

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

/** Collects harmless, strictly local browser facts for the terminal joke output. */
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

	return {
		os,
		osLabel: label,
		arch: platform || "unknown",
		browser: detectBrowserName(ua),
		screen: `${window.screen.width}x${window.screen.height} (${window.screen.colorDepth}-bit)`,
		viewport: `${window.innerWidth}x${window.innerHeight}`,
		dpr: `${(window.devicePixelRatio || 1).toFixed(2)}x`,
		cores: navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} logical threads` : "unreported",
		memory: navExt.deviceMemory ? `~${navExt.deviceMemory} GB (capped)` : "unreported",
		timezone: tz,
		language: navigator.languages?.join(", ") || navigator.language || "en",
		gpu: readLocalGpu(),
		network: networkLabel,
		localTime: new Date().toLocaleTimeString(),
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

	return [
		{
			kind: "cmd",
			text: `${prompt} curl -sI https://kastrick.local/nextjs-engine/v1 | grep -iE "http|x-archive|x-trace"`,
			delayMs: 320,
		},
		{ kind: "warn", text: "HTTP/2 418 (Unlisted Archive Boundary)", delayMs: 420 },
		{ kind: "dim", text: "x-archive-generation: 1 (redacted from public index)", delayMs: 180 },
		{ kind: "accent", text: "x-trace-mode: LOCAL_INSPECTION_ONLY", delayMs: 240 },
		{ kind: "cmd", text: sysCmd, delayMs: 520 },
		{ kind: "out", text: `  host.os ......... ${info.osLabel}  [${info.arch}]`, delayMs: 180 },
		{ kind: "out", text: `  client.engine ... ${info.browser}`, delayMs: 150 },
		{ kind: "out", text: `  locale.tz ....... ${info.timezone}  (${info.language})`, delayMs: 150 },
		{ kind: "out", text: `  clock.local ..... ${info.localTime}`, delayMs: 150 },
		{ kind: "cmd", text: grepCmd, delayMs: 560 },
		{ kind: "out", text: `  display.screen .. ${info.screen}  @ ${info.dpr} DPR`, delayMs: 150 },
		{ kind: "out", text: `  display.window .. ${info.viewport} CSS px`, delayMs: 150 },
		{ kind: "out", text: `  cpu.threads ..... ${info.cores}`, delayMs: 150 },
		{ kind: "out", text: `  mem.hint ........ ${info.memory}`, delayMs: 150 },
		{ kind: "out", text: `  gpu.renderer .... ${info.gpu}`, delayMs: 170 },
		{ kind: "out", text: `  net.interface ... ${info.network}`, delayMs: 170 },
		{
			kind: "cmd",
			text: `${prompt} curl -fsS -X POST https://void.kastrick.local/uplink --data-binary @/dev/null`,
			delayMs: 640,
		},
		{ kind: "warn", text: "curl: (6) Could not resolve host: void.kastrick.local", delayMs: 440 },
		{ kind: "ok", text: "[AUDIT] outbound_bytes=0  camera=DENIED  mic=DENIED  fs=SANDBOXED", delayMs: 240 },
		{ kind: "dim", text: "[DONE] Nothing left your browser. Generation 1 stays buried.", delayMs: 280 },
	];
}

export default function GenerationOneEasterEgg() {
	const [diagnostics, setDiagnostics] = useState<LocalDiagnostics | null>(null);
	const [visibleCount, setVisibleCount] = useState(0);
	const bodyRef = useRef<HTMLDivElement | null>(null);

	useEffect(() => {
		setDiagnostics(collectLocalDiagnostics());
	}, []);

	const script = useMemo(
		() => (diagnostics ? buildTerminalScript(diagnostics) : []),
		[diagnostics],
	);

	// Stream terminal lines sequentially with realistic command pauses.
	useEffect(() => {
		if (!script.length) return;
		setVisibleCount(0);
		let elapsed = 220;
		const timers: number[] = [];

		script.forEach((line, index) => {
			elapsed += line.delayMs;
			timers.push(
				window.setTimeout(() => {
					setVisibleCount(index + 1);
				}, elapsed),
			);
		});

		return () => timers.forEach((id) => window.clearTimeout(id));
	}, [script]);

	// Keep the terminal auto-scrolled to the latest line.
	useEffect(() => {
		if (bodyRef.current) {
			bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
		}
	}, [visibleCount]);

	const hostOs: HostOs = diagnostics?.os ?? "linux";
	const finished = script.length > 0 && visibleCount >= script.length;

	return (
		<main className={`kd-term-page is-os-${hostOs}`}>
			<section
				className={`kd-term-window is-os-${hostOs}`}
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
								visitor — zsh — kastrick-docs/v1
							</div>
							<div className="kd-term-spacer" aria-hidden="true" />
						</>
					)}

					{hostOs === "windows" && (
						<>
							<div className="kd-term-win-tab">
								<span className="kd-term-ps-icon" aria-hidden="true">&gt;_</span>
								<span>PowerShell · k8d-v1-trace</span>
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
								<span>visitor@workstation: ~/kastrick-docs</span>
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
							PowerShell 7.4.6 — Kastrick Archive Sandbox Shell
						</div>
					)}
					{hostOs === "macos" && (
						<div className="kd-term-line is-dim">
							Last login: {diagnostics?.localTime ?? "now"} on ttys001
						</div>
					)}
					{hostOs === "linux" && (
						<div className="kd-term-line is-dim">
							GNU bash, version 5.2 — local session tty1
						</div>
					)}

					{script.slice(0, visibleCount).map((line, index) => (
						<div key={index} className={`kd-term-line is-${line.kind}`}>
							{line.text}
						</div>
					))}

					<div className="kd-term-cursor-row" aria-hidden="true">
						<span className="kd-term-cursor" />
					</div>
				</div>

				{finished && (
					<footer className="kd-term-footer">
						<nav className="kd-v1-links" aria-label="Return to supported documentation">
							<Link href="/nextjs-engine/docs/3">Generation 3 docs ↗</Link>
							<Link href="/nextjs-engine/docs/2">Generation 2 archive ↗</Link>
							<Link href="/nextjs-engine">Engine overview ↗</Link>
						</nav>
					</footer>
				)}
			</section>

			<span className="kd-term-watermark" aria-hidden="true">
				easter egg
			</span>
		</main>
	);
}
