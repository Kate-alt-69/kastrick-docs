"use client";

// components/ReadingScrollRail.tsx — Vertical viewport-locked reading progress rail.
// Moves the current project's logo (or the outlined Kastrick logo silhouette as a
// fallback for projects without a dedicated logo, such as RBE) from top to bottom
// according to exact 0%–100% document reading progress.

import { getProjectLogo } from "@/components/BrandText";
import { KASTRICK_LOGO_OUTLINE } from "@/lib/logoOutline";

export interface ReadingScrollRailProps {
	/** Active project ID used to pick the project logo or Kastrick outline fallback. */
	projectId: string;
	/** Active project display name for accessible labeling. */
	projectName: string;
	/** Reading progress percentage clamped to 0..100. */
	progress: number;
	/** Whether the 2x-scroll document-bottom latch is currently holding before the footer. */
	bottomLocked?: boolean;
	/** Remaining downward scroll gestures needed to unlock the footer (0..2). */
	unlockRemaining?: number;
}

/** Build a smooth closed SVG path string from KASTRICK_LOGO_OUTLINE vertices. */
function buildKastrickOutlinePath(): string {
	const pts = KASTRICK_LOGO_OUTLINE;
	const scale = 10;
	const cx = 12;
	const cy = 12;
	const mapped = pts.map((p) => ({
		x: Number((cx + p.x * scale).toFixed(2)),
		y: Number((cy + p.y * scale).toFixed(2)),
	}));
	return (
		mapped.map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x} ${pt.y}`).join(" ") + " Z"
	);
}

const KASTRICK_SVG_PATH = buildKastrickOutlinePath();

/**
 * Slim vertical scroll track rendered beside the unboxed "On this page" rail.
 * Keeps the sliding project mark visible inside the viewport at all times.
 */
export default function ReadingScrollRail({
	projectId,
	projectName,
	progress,
	bottomLocked = false,
	unlockRemaining = 0,
}: ReadingScrollRailProps) {
	const clamped = Math.max(0, Math.min(100, progress));
	const logo = getProjectLogo(projectId);

	return (
		<div
			className={"kd-scroll-rail" + (bottomLocked ? " is-bottom-locked" : "")}
			aria-hidden="true"
			title={
				bottomLocked
					? `End of document · scroll ${unlockRemaining}× to reach footer`
					: `${projectName} reading progress: ${clamped}%`
			}
		>
			<div className="kd-scroll-rail-track">
				<div className="kd-scroll-rail-fill" style={{ height: `${clamped}%` }} />
				<div className="kd-scroll-rail-thumb" style={{ top: `${clamped}%` }}>
					{logo ? (
						<img
							src={logo.badge}
							alt=""
							width={20}
							height={20}
							className="kd-scroll-rail-logo"
						/>
					) : (
						<svg
							viewBox="0 0 24 24"
							width={20}
							height={20}
							className="kd-scroll-rail-outline-svg"
							fill="none"
						>
							<path
								d={KASTRICK_SVG_PATH}
								stroke="currentColor"
								strokeWidth="1.65"
								strokeLinejoin="round"
								strokeLinecap="round"
							/>
						</svg>
					)}
				</div>
			</div>
		</div>
	);
}
