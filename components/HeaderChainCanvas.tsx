"use client";

// components/HeaderChainCanvas.tsx — EngineCanvas overlay drawing the dense,
// scroll-driven Kastrick logo-outline chain:
//   - Pointy apex of every Kastrick logo link LEADS forward along the chain.
//   - Moves ONLY when the user scrolls (or EngineScroll moves the page), settling
//     completely still when the page stops moving.
//   - At top of page: dense chain along the Acrylic header bottom edge + a
//     quarter-circle (1/4th visible) Creative-Commons-style corner seal at the
//     top-right with a desaturated black-and-white 70%-faded logo inside.
//   - When scrolled: smoothly hugs the live 3-state Acrylic island (tiny logo-only
//     pill at rest, or expanded floating header when hovering the top area).

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, type RefObject } from "react";
import { drawKastrickLogoOutline } from "@/lib/logoOutline";

const EngineCanvas = dynamic(
	() => import("@/engine").then((module) => module.EngineCanvas),
	{ ssr: false },
);

export type HeaderIslandState = "full" | "logo-island" | "floating-expanded";

export interface HeaderChainCanvasProps {
	/** Reference to the live header element so the chain hugs its exact bounds during morphs. */
	headerRef: RefObject<HTMLElement | null>;
	/** Current visual state of the top header. */
	islandState: HeaderIslandState;
}

interface PathSample {
	x: number;
	y: number;
	angle: number;
}

// Local rotation offset (+90deg) so the pointy top apex of the Kastrick logo
// leads forward along the chain direction (angle = 0 points right).
const POINTY_LEAD_OFFSET = Math.PI * 0.5;

/**
 * Samples a point and tangent angle along a rounded-rectangle (stadium/pill) perimeter
 * at distance `s` in [0, totalPerimeter), moving clockwise.
 */
function sampleRoundedRectPerimeter(
	left: number,
	top: number,
	width: number,
	height: number,
	radius: number,
	s: number,
): PathSample {
	const r = Math.max(0, Math.min(radius, width * 0.5, height * 0.5));
	const straightX = Math.max(0, width - r * 2);
	const straightY = Math.max(0, height - r * 2);
	const arcLen = Math.PI * 0.5 * r;
	const total = straightX * 2 + straightY * 2 + arcLen * 4;
	if (total <= 0) return { x: left, y: top, angle: 0 };

	let d = ((s % total) + total) % total;

	if (d <= straightX) {
		return { x: left + r + d, y: top, angle: 0 };
	}
	d -= straightX;

	if (d <= arcLen && r > 0) {
		const a = -Math.PI * 0.5 + d / r;
		return {
			x: left + width - r + Math.cos(a) * r,
			y: top + r + Math.sin(a) * r,
			angle: a + Math.PI * 0.5,
		};
	}
	d -= arcLen;

	if (d <= straightY) {
		return { x: left + width, y: top + r + d, angle: Math.PI * 0.5 };
	}
	d -= straightY;

	if (d <= arcLen && r > 0) {
		const a = d / r;
		return {
			x: left + width - r + Math.cos(a) * r,
			y: top + height - r + Math.sin(a) * r,
			angle: a + Math.PI * 0.5,
		};
	}
	d -= arcLen;

	if (d <= straightX) {
		return { x: left + width - r - d, y: top + height, angle: Math.PI };
	}
	d -= straightX;

	if (d <= arcLen && r > 0) {
		const a = Math.PI * 0.5 + d / r;
		return {
			x: left + r + Math.cos(a) * r,
			y: top + height - r + Math.sin(a) * r,
			angle: a + Math.PI * 0.5,
		};
	}
	d -= arcLen;

	if (d <= straightY) {
		return { x: left, y: top + height - r - d, angle: -Math.PI * 0.5 };
	}
	d -= straightY;

	const a = r > 0 ? Math.PI + d / r : -Math.PI * 0.5;
	return {
		x: left + r + Math.cos(a) * r,
		y: top + r + Math.sin(a) * r,
		angle: a + Math.PI * 0.5,
	};
}

/** Draws a tiny metallic connector pin between adjacent logo-outline links. */
function drawChainPin(
	ctx: CanvasRenderingContext2D,
	x1: number,
	y1: number,
	x2: number,
	y2: number,
	alpha: number,
): void {
	const mx = (x1 + x2) * 0.5;
	const my = (y1 + y2) * 0.5;
	const dx = x2 - x1;
	const dy = y2 - y1;
	const len = Math.hypot(dx, dy);
	if (len < 2) return;
	const ux = dx / len;
	const uy = dy / len;
	const pinHalf = Math.min(2.4, len * 0.2);

	ctx.save();
	ctx.beginPath();
	ctx.moveTo(mx - ux * pinHalf, my - uy * pinHalf);
	ctx.lineTo(mx + ux * pinHalf, my + uy * pinHalf);
	ctx.strokeStyle = `rgba(226, 232, 240, ${(0.34 * alpha).toFixed(3)})`;
	ctx.lineWidth = 1.0;
	ctx.lineCap = "round";
	ctx.stroke();
	ctx.restore();
}

/**
 * Computes link color from scroll-driven phase (stays completely calm when idle
 * and glints cleanly in cyan/gold as the page scrolls).
 */
function getScrollLinkStyle(
	index: number,
	total: number,
	scrollPhase: number,
	alphaScale: number,
): { stroke: string; fill?: string; backing: string; width: number } {
	const phase = (index / Math.max(1, total) - scrollPhase) % 1;
	const wrapped = phase < 0 ? phase + 1 : phase;

	const cyanDist = Math.min(wrapped, 1 - wrapped);
	const cyanGlow = Math.exp(-Math.pow(cyanDist / 0.075, 2));

	const goldPhase = (wrapped + 0.5) % 1;
	const goldDist = Math.min(goldPhase, 1 - goldPhase);
	const goldGlow = Math.exp(-Math.pow(goldDist / 0.055, 2));

	const backing = `rgba(9, 9, 11, ${(0.72 * alphaScale).toFixed(3)})`;

	if (goldGlow > 0.35) {
		const a = (0.58 + goldGlow * 0.38) * alphaScale;
		return {
			stroke: `rgba(250, 204, 21, ${a.toFixed(3)})`,
			fill: `rgba(250, 204, 21, ${(0.14 * goldGlow * alphaScale).toFixed(3)})`,
			backing,
			width: 1.25,
		};
	}

	if (cyanGlow > 0.28) {
		const a = (0.56 + cyanGlow * 0.4) * alphaScale;
		return {
			stroke: `rgba(56, 189, 248, ${a.toFixed(3)})`,
			fill: `rgba(56, 189, 248, ${(0.14 * cyanGlow * alphaScale).toFixed(3)})`,
			backing,
			width: 1.25,
		};
	}

	return {
		stroke: `rgba(226, 232, 240, ${(0.52 * alphaScale).toFixed(3)})`,
		backing,
		width: 1.05,
	};
}

export default function HeaderChainCanvas({
	headerRef,
	islandState,
}: HeaderChainCanvasProps) {
	const islandStateRef = useRef<HeaderIslandState>(islandState);
	islandStateRef.current = islandState;

	const collapseProgressRef = useRef(islandState === "full" ? 0 : 1);
	const smoothScrollRef = useRef(0);
	const colorTimeRef = useRef(0);
	const logoImageRef = useRef<HTMLImageElement | null>(null);
	const logoReadyRef = useRef(false);

	// Preload the transparent Kastrick logo for the desaturated monochrome quarter-circle seal.
	useEffect(() => {
		smoothScrollRef.current = window.scrollY;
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

	const handleDraw = useCallback(
		(
			rawCtx: CanvasRenderingContext2D | WebGLRenderingContext | WebGL2RenderingContext,
			canvas: HTMLCanvasElement,
			delta: number,
		) => {
			if (!(rawCtx instanceof CanvasRenderingContext2D)) return;
			const ctx = rawCtx;

			const vw = canvas.clientWidth || window.innerWidth;
			const vh = canvas.clientHeight || window.innerHeight;
			ctx.clearRect(0, 0, vw, vh);

			const headerEl = headerRef.current;
			if (!headerEl) return;

			const rect = headerEl.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return;

			const safeDelta = Math.min(Math.max(delta, 0), 50) / 1000;

			// Track page scroll smoothly (including EngineScroll programmatic scrolls) —
			// zero idle movement when the page is stationary.
			const targetScroll = window.scrollY;
			const scrollLerp = 1 - Math.exp(-safeDelta * 14);
			smoothScrollRef.current += (targetScroll - smoothScrollRef.current) * scrollLerp;
			if (Math.abs(targetScroll - smoothScrollRef.current) < 0.05) {
				smoothScrollRef.current = targetScroll;
			}
			const scrollPx = smoothScrollRef.current;
			colorTimeRef.current += safeDelta;
			// Color sheen flows smoothly over time while physical link positions stay scroll-driven.
			const scrollPhase = colorTimeRef.current * 0.14 + scrollPx * 0.00045;

			// Smooth transition between full top bar (0) and island states (1).
			const targetCollapse = islandStateRef.current === "full" ? 0 : 1;
			const collapseLerp = 1 - Math.exp(-safeDelta * 11);
			collapseProgressRef.current += (targetCollapse - collapseProgressRef.current) * collapseLerp;
			const p = collapseProgressRef.current;

			// ── 1. Full Topbar Mode: Header Bottom Chain + Top-Right 1/4th B&W Circle Seal ──
			const expandedAlpha = Math.max(0, 1 - p * 1.45);
			if (expandedAlpha > 0.01) {
				const headerBottom = rect.bottom;

				// Subtle hairline along the bottom edge of the Acrylic header
				ctx.save();
				ctx.beginPath();
				ctx.moveTo(rect.left + 8, headerBottom);
				ctx.lineTo(rect.right - 8, headerBottom);
				ctx.strokeStyle = `rgba(255, 255, 255, ${(0.12 * expandedAlpha).toFixed(3)})`;
				ctx.lineWidth = 1;
				ctx.stroke();
				ctx.restore();

				// Dense directional chain along the bottom edge of the header (pointy apex leads right)
				const edgeSpacing = 13.5;
				const edgeStart = rect.left + 14;
				const edgeEnd = rect.right - 14;
				const edgeSpan = Math.max(0, edgeEnd - edgeStart);
				const edgeCount = Math.floor(edgeSpan / edgeSpacing);
				const edgeDrift = ((scrollPx * 0.38) % edgeSpacing + edgeSpacing) % edgeSpacing;
				let prevEdgeX: number | null = null;

				for (let i = 0; i <= edgeCount; i++) {
					const x = edgeStart + i * edgeSpacing + edgeDrift;
					if (x > edgeEnd) continue;
					const edgeFade = Math.min(1, (x - edgeStart) / 24, (edgeEnd - x) / 24);
					const style = getScrollLinkStyle(i, Math.max(edgeCount, 24), scrollPhase, expandedAlpha * edgeFade);
					if (prevEdgeX !== null) {
						drawChainPin(ctx, prevEdgeX, headerBottom, x, headerBottom, expandedAlpha * edgeFade);
					}
					prevEdgeX = x;
					drawKastrickLogoOutline(
						ctx,
						x,
						headerBottom,
						7.8,
						POINTY_LEAD_OFFSET,
						style.stroke,
						style.width,
						style.fill,
						style.backing,
					);
				}

				// Top-right 1/4th Creative-Commons-style circle seal:
				// Centered at the top-right corner (rect.right, headerBottom) so only the
				// bottom-left quarter peeks cleanly out onto the landing page.
				if (vw >= 720) {
					const sealRadius = vw >= 1280 ? 132 : 102;
					const sealCx = rect.right;
					const sealCy = headerBottom;

					ctx.save();
					// Clip strictly below the header so the quarter-circle tucks cleanly beneath the bar
					ctx.beginPath();
					ctx.rect(0, headerBottom, vw, vh - headerBottom);
					ctx.clip();

					// Subtle dark circular medallion fill
					ctx.beginPath();
					ctx.arc(sealCx, sealCy, sealRadius - 3, 0, Math.PI * 2);
					ctx.fillStyle = `rgba(11, 13, 18, ${(0.52 * expandedAlpha).toFixed(3)})`;
					ctx.fill();

					// Concentric inner hairline ring
					ctx.beginPath();
					ctx.arc(sealCx, sealCy, sealRadius - 10, 0, Math.PI * 2);
					ctx.strokeStyle = `rgba(255, 255, 255, ${(0.11 * expandedAlpha).toFixed(3)})`;
					ctx.lineWidth = 1;
					ctx.stroke();

					// Outer perimeter guide line
					ctx.beginPath();
					ctx.arc(sealCx, sealCy, sealRadius, 0, Math.PI * 2);
					ctx.strokeStyle = `rgba(255, 255, 255, ${(0.16 * expandedAlpha).toFixed(3)})`;
					ctx.lineWidth = 1;
					ctx.stroke();

					// Pure black-and-white desaturated Kastrick logo inside the visible quarter,
					// faded 70% (0.30 alpha) for a crisp watermark emblem look.
					const logoDrawSize = sealRadius * 0.64;
					const logoX = sealCx - sealRadius * 0.43;
					const logoY = sealCy + sealRadius * 0.43;
					ctx.save();
					ctx.globalAlpha = 0.30 * expandedAlpha;
					ctx.filter = "grayscale(100%) contrast(140%) brightness(110%)";
					if (logoReadyRef.current && logoImageRef.current) {
						ctx.drawImage(
							logoImageRef.current,
							logoX - logoDrawSize * 0.5,
							logoY - logoDrawSize * 0.5,
							logoDrawSize,
							logoDrawSize,
						);
					} else {
						drawKastrickLogoOutline(
							ctx,
							logoX,
							logoY,
							logoDrawSize * 0.78,
							0,
							"rgba(255, 255, 255, 0.9)",
							2.0,
							"rgba(255, 255, 255, 0.14)",
						);
					}
					ctx.restore();

					// Dense directional logo-outline chain orbiting the quarter-circle rim
					// (moves strictly with scroll!).
					const circumference = Math.PI * 2 * sealRadius;
					const sealLinkSpacing = 12.8;
					const sealLinkCount = Math.max(36, Math.round(circumference / sealLinkSpacing));
					const angleStep = (Math.PI * 2) / sealLinkCount;
					const scrollAngle = scrollPx * 0.0032;

					const ringPoints: PathSample[] = [];
					for (let i = 0; i < sealLinkCount; i++) {
						const a = i * angleStep + scrollAngle;
						ringPoints.push({
							x: sealCx + Math.cos(a) * sealRadius,
							y: sealCy + Math.sin(a) * sealRadius,
							angle: a + Math.PI * 0.5,
						});
					}

					for (let i = 0; i < sealLinkCount; i++) {
						const curr = ringPoints[i];
						const next = ringPoints[(i + 1) % sealLinkCount];
						// Skip pins completely outside the visible quadrant
						if (curr.x > vw + 20 && next.x > vw + 20) continue;
						if (curr.y < headerBottom - 20 && next.y < headerBottom - 20) continue;
						drawChainPin(ctx, curr.x, curr.y, next.x, next.y, expandedAlpha);
					}

					for (let i = 0; i < sealLinkCount; i++) {
						const pt = ringPoints[i];
						if (pt.x > vw + 16 || pt.y < headerBottom - 16) continue;
						const style = getScrollLinkStyle(i, sealLinkCount, scrollPhase, expandedAlpha);
						drawKastrickLogoOutline(
							ctx,
							pt.x,
							pt.y,
							7.8,
							pt.angle + POINTY_LEAD_OFFSET,
							style.stroke,
							style.width,
							style.fill,
							style.backing,
						);
					}

					ctx.restore();
				}
			}

			// ── 2. Collapsed / Hover-Expanded Island Mode: Dense Full-Perimeter Chain ──
			const islandAlpha = Math.max(0, (p - 0.14) / 0.86);
			if (islandAlpha > 0.01) {
				const pad = 3.2;
				const left = rect.left - pad;
				const top = rect.top - pad;
				const width = rect.width + pad * 2;
				const height = rect.height + pad * 2;
				const radius = height * 0.5;

				const straightX = Math.max(0, width - radius * 2);
				const straightY = Math.max(0, height - radius * 2);
				const perimeter = straightX * 2 + straightY * 2 + Math.PI * 2 * radius;

				// Crisp continuous rounded-pill rail hugging the live island bounds
				ctx.save();
				ctx.beginPath();
				ctx.moveTo(left + radius, top);
				ctx.arcTo(left + width, top, left + width, top + height, radius);
				ctx.arcTo(left + width, top + height, left, top + height, radius);
				ctx.arcTo(left, top + height, left, top, radius);
				ctx.arcTo(left, top, left + width, top, radius);
				ctx.closePath();
				ctx.strokeStyle = `rgba(56, 189, 248, ${(0.22 * islandAlpha).toFixed(3)})`;
				ctx.lineWidth = 1.05;
				ctx.stroke();
				ctx.restore();

				// Dense directional logo-outline links orbiting the island (moves strictly with scroll!)
				const linkSpacing = 12.6;
				const linkCount = Math.max(14, Math.round(perimeter / linkSpacing));
				const actualSpacing = perimeter / linkCount;
				const orbitOffset = ((scrollPx * 0.42) % perimeter + perimeter) % perimeter;

				const samples: PathSample[] = [];
				for (let i = 0; i < linkCount; i++) {
					const s = (i * actualSpacing + orbitOffset) % perimeter;
					samples.push(sampleRoundedRectPerimeter(left, top, width, height, radius, s));
				}

				for (let i = 0; i < linkCount; i++) {
					const curr = samples[i];
					const next = samples[(i + 1) % linkCount];
					drawChainPin(ctx, curr.x, curr.y, next.x, next.y, islandAlpha);
				}

				for (let i = 0; i < linkCount; i++) {
					const sample = samples[i];
					const style = getScrollLinkStyle(i, linkCount, scrollPhase, islandAlpha);
					drawKastrickLogoOutline(
						ctx,
						sample.x,
						sample.y,
						7.6,
						sample.angle + POINTY_LEAD_OFFSET,
						style.stroke,
						style.width,
						style.fill,
						style.backing,
					);
				}
			}
		},
		[headerRef],
	);

	return (
		<div className="kd-header-chain-layer" aria-hidden="true">
			<EngineCanvas
				mode="2d"
				alpha
				responsive
				pauseWhenOffscreen={false}
				pauseWhenHidden
				onDraw={handleDraw}
				style={{ width: "100%", height: "100%" }}
			/>
		</div>
	);
}
