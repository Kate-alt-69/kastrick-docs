"use client";

// components/LogoCanvasAnimation.tsx — EngineCanvas-powered animated Kastrick logo.
// Renders the transparent Kastrick logo inside a GPU-accelerated 2D EngineCanvas with
// kinetic orbital loading arcs, telemetry ticks, and smooth breathing motion.
// Supports both a full "hero" stage for the landing page and a compact "loader" badge
// for route navigation progress.

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef } from "react";

// Load EngineCanvas client-side only so SSR emits a clean layout placeholder.
const EngineCanvas = dynamic(
	() => import("@/engine").then((module) => module.EngineCanvas),
	{ ssr: false },
);

export interface LogoCanvasAnimationProps {
	/** "hero" renders the full landing telemetry stage; "loader" renders a compact spinner. */
	variant?: "hero" | "loader";
	/** Optional CSS class applied to the canvas wrapper. */
	className?: string;
}

const LOADING_PHASES = [
	"SYNCING REPOS",
	"INDEXING DOCS",
	"BUILDING ROUTES",
	"LIBRARY READY",
];

/**
 * Draws a crisp fallback chevron silhouette if the PNG image is still decoding.
 */
function drawFallbackMark(
	ctx: CanvasRenderingContext2D,
	cx: number,
	cy: number,
	size: number,
) {
	ctx.save();
	ctx.translate(cx, cy);
	ctx.strokeStyle = "#facc15";
	ctx.lineWidth = Math.max(2, size * 0.14);
	ctx.lineCap = "round";
	ctx.lineJoin = "round";
	ctx.beginPath();
	ctx.moveTo(-size * 0.22, size * 0.34);
	ctx.lineTo(-size * 0.12, -size * 0.3);
	ctx.lineTo(size * 0.34, -size * 0.04);
	ctx.stroke();
	ctx.restore();
}

export default function LogoCanvasAnimation({
	variant = "hero",
	className = "",
}: LogoCanvasAnimationProps) {
	const reducedMotionRef = useRef(false);
	const logoImageRef = useRef<HTMLImageElement | null>(null);
	const logoReadyRef = useRef(false);
	const elapsedRef = useRef(0);

	// Slow the cadence gently when the OS requests reduced motion rather than hiding the canvas.
	useEffect(() => {
		const media = window.matchMedia("(prefers-reduced-motion: reduce)");
		const syncPreference = () => {
			reducedMotionRef.current = media.matches;
		};
		syncPreference();
		media.addEventListener("change", syncPreference);
		return () => media.removeEventListener("change", syncPreference);
	}, []);

	// Preload the transparent Kastrick logo once for crisp 2D canvas blitting.
	useEffect(() => {
		const img = new Image();
		img.decoding = "async";
		img.onload = () => {
			logoImageRef.current = img;
			logoReadyRef.current = true;
		};
		img.src = "/images/kastrick-logo.png";
		return () => {
			img.onload = null;
		};
	}, []);

	const isLoader = variant === "loader";
	const canvasWidth = isLoader ? 34 : 460;
	const canvasHeight = isLoader ? 34 : 310;

	const handleSetup = useCallback(() => {
		elapsedRef.current = 0;
	}, []);

	const handleDraw = useCallback(
		(
			rawCtx: CanvasRenderingContext2D | WebGLRenderingContext | WebGL2RenderingContext,
			_canvas: HTMLCanvasElement,
			delta: number,
		) => {
			if (!(rawCtx instanceof CanvasRenderingContext2D)) return;
			const ctx = rawCtx;

			// Clamp delta to avoid large jumps after tab-switch resumes.
			const speedScale = reducedMotionRef.current ? 0.25 : 1;
			const safeDelta = Math.min(Math.max(delta, 0), 64) * speedScale;
			elapsedRef.current += safeDelta;
			const t = elapsedRef.current / 1000;

			ctx.clearRect(0, 0, canvasWidth, canvasHeight);

			const cx = canvasWidth / 2;
			const cy = isLoader ? canvasHeight / 2 : canvasHeight / 2 - 8;

			if (isLoader) {
				// Compact route-loading spinner: sweeping cyan/gold arc + gently pulsing logo.
				const ringRadius = 14;

				ctx.beginPath();
				ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
				ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
				ctx.lineWidth = 1.75;
				ctx.stroke();

				const startAngle = t * 3.2;
				const sweep = 1.65 + Math.sin(t * 2.4) * 0.55;
				ctx.beginPath();
				ctx.arc(cx, cy, ringRadius, startAngle, startAngle + sweep);
				ctx.strokeStyle = "#38bdf8";
				ctx.lineWidth = 2;
				ctx.lineCap = "round";
				ctx.stroke();

				const goldStart = -t * 2.1;
				ctx.beginPath();
				ctx.arc(cx, cy, ringRadius - 3, goldStart, goldStart + 0.9);
				ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
				ctx.lineWidth = 1.25;
				ctx.lineCap = "round";
				ctx.stroke();

				const pulse = 1 + Math.sin(t * 4.2) * 0.06;
				const logoDrawSize = 18 * pulse;
				if (logoReadyRef.current && logoImageRef.current) {
					ctx.drawImage(
						logoImageRef.current,
						cx - logoDrawSize / 2,
						cy - logoDrawSize / 2,
						logoDrawSize,
						logoDrawSize,
					);
				} else {
					drawFallbackMark(ctx, cx, cy, logoDrawSize);
				}
				return;
			}

			// ── Hero Stage Variant ────────────────────────────────────────────
			// 1. Subtle radial ambient glow tying docs cyan (#38bdf8) with logo gold (#facc15).
			const glowRadius = 112 + Math.sin(t * 1.4) * 10;
			const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, glowRadius);
			glow.addColorStop(0, "rgba(250, 204, 21, 0.16)");
			glow.addColorStop(0.45, "rgba(56, 189, 248, 0.10)");
			glow.addColorStop(1, "rgba(9, 9, 11, 0)");
			ctx.fillStyle = glow;
			ctx.fillRect(0, 0, canvasWidth, canvasHeight);

			// 2. Precision crosshair guides matching the technical docs aesthetic.
			ctx.save();
			ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(cx - 148, cy);
			ctx.lineTo(cx + 148, cy);
			ctx.moveTo(cx, cy - 112);
			ctx.lineTo(cx, cy + 112);
			ctx.stroke();
			ctx.restore();

			// 3. Outer dashed calibration ring (slow clockwise rotation).
			const outerRadius = 96;
			ctx.save();
			ctx.translate(cx, cy);
			ctx.rotate(t * 0.18);
			ctx.setLineDash([4, 8]);
			ctx.beginPath();
			ctx.arc(0, 0, outerRadius, 0, Math.PI * 2);
			ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
			ctx.lineWidth = 1;
			ctx.stroke();
			ctx.setLineDash([]);
			ctx.restore();

			// 4. Primary kinetic loading arc (docs cyan #38bdf8).
			const mainRadius = 80;
			const cycleDuration = 4.0;
			const cycleProgress = (t % cycleDuration) / cycleDuration;
			const easedProgress = 0.5 - 0.5 * Math.cos(cycleProgress * Math.PI * 2);
			const arcStart = t * 1.35 - Math.PI / 2;
			const arcSweep = 0.85 + easedProgress * 2.55;

			ctx.beginPath();
			ctx.arc(cx, cy, mainRadius, 0, Math.PI * 2);
			ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
			ctx.lineWidth = 2;
			ctx.stroke();

			ctx.beginPath();
			ctx.arc(cx, cy, mainRadius, arcStart, arcStart + arcSweep);
			ctx.strokeStyle = "#38bdf8";
			ctx.lineWidth = 2.5;
			ctx.lineCap = "round";
			ctx.stroke();

			const headX = cx + Math.cos(arcStart + arcSweep) * mainRadius;
			const headY = cy + Math.sin(arcStart + arcSweep) * mainRadius;
			ctx.beginPath();
			ctx.arc(headX, headY, 3.5, 0, Math.PI * 2);
			ctx.fillStyle = "#bae6fd";
			ctx.fill();

			// 5. Inner counter-rotating gold arc echoing the Kastrick logo palette.
			const innerRadius = 64;
			const innerStart = -t * 0.95;
			ctx.beginPath();
			ctx.arc(cx, cy, innerRadius, innerStart, innerStart + 1.4);
			ctx.strokeStyle = "rgba(250, 204, 21, 0.65)";
			ctx.lineWidth = 1.6;
			ctx.lineCap = "round";
			ctx.stroke();

			ctx.beginPath();
			ctx.arc(cx, cy, innerRadius, innerStart + Math.PI, innerStart + Math.PI + 0.7);
			ctx.strokeStyle = "rgba(250, 204, 21, 0.3)";
			ctx.lineWidth = 1.4;
			ctx.lineCap = "round";
			ctx.stroke();

			// 6. Smoothly floating & breathing transparent Kastrick logo in the center.
			const bobY = Math.sin(t * 2.1) * 4.5;
			const tilt = Math.sin(t * 1.35) * 0.045;
			const scale = 1 + Math.sin(t * 2.1 + 0.5) * 0.025;
			const logoSize = 98;

			ctx.save();
			ctx.translate(cx, cy + bobY);
			ctx.rotate(tilt);
			ctx.scale(scale, scale);

			ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
			ctx.shadowBlur = 18;
			ctx.shadowOffsetY = 8;

			if (logoReadyRef.current && logoImageRef.current) {
				ctx.drawImage(
					logoImageRef.current,
					-logoSize / 2,
					-logoSize / 2,
					logoSize,
					logoSize,
				);
			} else {
				drawFallbackMark(ctx, 0, 0, logoSize);
			}
			ctx.restore();

			// 7. Bottom monospace loading-cycle progress bar & status label.
			const phaseIndex = Math.floor((t / 2.6) % LOADING_PHASES.length);
			const phasePct = Math.round(((t % 2.6) / 2.6) * 100);
			const barWidth = 196;
			const barX = cx - barWidth / 2;
			const barY = canvasHeight - 28;

			ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
			ctx.fillRect(barX, barY, barWidth, 3);

			const fillGradient = ctx.createLinearGradient(barX, barY, barX + barWidth, barY);
			fillGradient.addColorStop(0, "#38bdf8");
			fillGradient.addColorStop(1, "#facc15");
			ctx.fillStyle = fillGradient;
			ctx.fillRect(barX, barY, barWidth * (phasePct / 100), 3);

			ctx.font = "500 10px 'JetBrains Mono', monospace";
			ctx.fillStyle = "#a1a1aa";
			ctx.textAlign = "left";
			ctx.fillText(LOADING_PHASES[phaseIndex], barX, barY - 8);

			ctx.textAlign = "right";
			ctx.fillStyle = "#38bdf8";
			ctx.fillText(`${String(phasePct).padStart(2, "0")}%`, barX + barWidth, barY - 8);
		},
		[canvasWidth, canvasHeight, isLoader],
	);

	return (
		<EngineCanvas
			mode="2d"
			alpha
			width={canvasWidth}
			height={canvasHeight}
			pauseWhenOffscreen={!isLoader}
			pauseWhenHidden
			onSetup={handleSetup}
			onDraw={handleDraw}
			className={`kd-logo-canvas ${isLoader ? "is-loader" : "is-hero"} ${className}`.trim()}
			style={
				isLoader
					? { width: "34px", height: "34px" }
					: { width: "min(100%, 460px)", height: "auto", aspectRatio: "460 / 310" }
			}
		/>
	);
}
