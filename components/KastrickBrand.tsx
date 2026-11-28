// components/KastrickBrand.tsx — Unified Kastrick Documentation brand lockup.
// Pairs the transparent Kastrick logo mark with the stacked wordmark:
//   - Landing page: "Kastrick" / "(Documentation)"
//   - Project & doc pages: "Kastrick × <Project>" / "(Documentation)"

import Link from "next/link";
import { KastrickWordmark, ProjectNameText } from "@/components/BrandText";

export interface KastrickBrandProps {
	/** Visual sizing preset for header or footer placement. */
	size?: "header" | "footer";
	/** Optional project ID for canonical typography matching. */
	projectId?: string;
	/** Optional project name to display as "Kastrick × <projectName>". */
	projectName?: string;
	/** Collapse the full wordmark to a compact K8D label on narrow screens. */
	showCompactOnMobile?: boolean;
	/** Optional extra CSS class names for layout integration. */
	className?: string;
}

/**
 * Shared brand link used across the top bar and footer on every route.
 * Displays the transparent Kastrick logo with "(Documentation)" on the bottom line.
 */
export default function KastrickBrand({
	size = "header",
	projectId,
	projectName,
	showCompactOnMobile = false,
	className = "",
}: KastrickBrandProps) {
	const isFooter = size === "footer";
	const logoSize = isFooter ? 30 : 28;
	const rootClass = [
		"kd-brand",
		"kd-doc-brand",
		"kd-brand-lockup",
		isFooter ? "kd-brand-lockup-footer" : "",
		showCompactOnMobile ? "kd-brand-lockup-responsive" : "",
		className,
	]
		.filter(Boolean)
		.join(" ");

	const titleText = projectName
		? `Kastrick × ${projectName} (Documentation)`
		: "Kastrick (Documentation)";

	return (
		<Link href="/" className={rootClass} title={titleText}>
			<img
				src="/images/kastrick-logo.png"
				alt=""
				width={logoSize}
				height={logoSize}
				className="kd-brand-logo-img"
				aria-hidden="true"
			/>
			<span className="kd-doc-brand-full">
				<span className="kd-doc-brand-name">
					<KastrickWordmark />
					{projectName && (
						<>
							{" "}
							<span className="kd-doc-brand-cross" aria-hidden="true">×</span>{" "}
							<span className="kd-doc-brand-project">
								<ProjectNameText projectId={projectId} name={projectName} />
							</span>
						</>
					)}
				</span>
				<span className="kd-doc-brand-subtitle">(Documentation)</span>
			</span>
			{showCompactOnMobile && (
				<span className="kd-doc-brand-compact" aria-hidden="true">
					K8D
				</span>
			)}
		</Link>
	);
}
