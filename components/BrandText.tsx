// components/BrandText.tsx — Shared brand wordmark typography and project logo helpers.
// Enforces consistent typographic styling across the documentation site:
//   - "Kastrick": capital K with small-caps "astrick" (.kd-wordmark-kastrick)
//   - "nextjs-engine" / "nexjs-engine": all-lowercase small caps (.kd-wordmark-engine)
//   - Project logos: maps established projects to their public/images/ assets

import type { ReactNode } from "react";

export interface ProjectLogoAsset {
	/** Circular full-background badge for high contrast on dark surfaces. */
	badge: string;
	/** Transparent-background mark for frosted or mid-tone surfaces. */
	nobg: string;
	/** Accessible alt text for standalone logo usage. */
	alt: string;
}

const PROJECT_LOGOS: Record<string, ProjectLogoAsset> = {
	"nextjs-engine": {
		badge: "/images/nextjs-engine.png",
		nobg: "/images/nextjs-engine-nobg.png",
		alt: "nextjs-engine logo",
	},
};

/** Look up logo assets for a project ID, if registered. */
export function getProjectLogo(projectId?: string): ProjectLogoAsset | undefined {
	if (!projectId) return undefined;
	return PROJECT_LOGOS[projectId];
}

/** Check whether a project ID or display name refers to nextjs-engine. */
export function isNextjsEngineName(projectId?: string, name?: string): boolean {
	if (projectId === "nextjs-engine") return true;
	if (!name) return false;
	return /^next\.?js[- ]engine$/i.test(name.trim());
}

/** Renders "Kastrick" with capital K and small-caps "astrick". */
export function KastrickWordmark({ className = "" }: { className?: string }) {
	const classes = ["kd-wordmark-kastrick", className].filter(Boolean).join(" ");
	return <span className={classes}>Kastrick</span>;
}

/**
 * Renders "nextjs-engine" (current) or "nexjs-engine" (Gen 3 rebrand)
 * in all-lowercase small caps.
 */
export function EngineWordmark({
	variant = "current",
	className = "",
}: {
	variant?: "current" | "gen3";
	className?: string;
}) {
	const classes = ["kd-wordmark-engine", className].filter(Boolean).join(" ");
	return (
		<span className={classes}>
			{variant === "gen3" ? "nexjs-engine" : "nextjs-engine"}
		</span>
	);
}

/**
 * Formats a project display name with the appropriate brand typography:
 *   - nextjs-engine -> all-lowercase small caps
 *   - Kastrick's Utility -> small-caps Kastrick prefix + normal suffix
 *   - All other projects (including RBE) -> rendered verbatim
 */
export function ProjectNameText({
	projectId,
	name,
	className = "",
}: {
	projectId?: string;
	name: string;
	className?: string;
}): ReactNode {
	if (isNextjsEngineName(projectId, name)) {
		return <EngineWordmark variant="current" className={className} />;
	}
	if (/^nexjs-engine$/i.test(name.trim())) {
		return <EngineWordmark variant="gen3" className={className} />;
	}
	const kastrickMatch = name.match(/^(Kastrick)(.*)$/i);
	if (kastrickMatch) {
		return (
			<span className={className || undefined}>
				<KastrickWordmark />
				{kastrickMatch[2]}
			</span>
		);
	}
	return className ? <span className={className}>{name}</span> : name;
}
