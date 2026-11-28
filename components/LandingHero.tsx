// components/LandingHero.tsx — Tight, fluff-free landing page for Kastrick Documentation.

import Link from "next/link";
import type { CSSProperties } from "react";
import HeroArchitectureSvg from "@/components/HeroArchitectureSvg";
import KastrickBrand from "@/components/KastrickBrand";
import LandingTopbar from "@/components/LandingTopbar";

export interface LandingProject {
	id: string;
	name: string;
	description: string;
	repo: string;
	repoUrl: string;
	originalSiteUrl: string;
	established: boolean;
	status: string;
	badge: string;
	version: string;
	accentColor: string;
	referenceCount: number;
	guideCount: number;
	pageCount: number;
	generationLabels: string[];
	startHref: string;
	guideHref?: string;
}

export interface LandingSiteData {
	license: { name: string; url: string };
	projects: LandingProject[];
}

const projectKinds: Record<string, string> = {
	rbe: "SYSTEMS / RUST",
	"nextjs-engine": "WEB PLATFORM",
	packagex: "INSTALLATION INFRASTRUCTURE",
	packx: "BUILD TOOLING",
	"packagex-sdks": "DEVELOPER TOOLING",
	"kastricks-utility": "CREATOR SOFTWARE",
};

/** Maps raw project status metadata to a concise UI pill label. */
function statusLabel(project: LandingProject): string {
	if (!project.established) return "In preparation";
	if (project.status.toLowerCase() === "alpha") return "Alpha";
	if (project.status.toLowerCase() === "active") return "Active";
	return "Published";
}

/** Card for an established project with published documentation pages. */
function ProjectCard({ project, index }: { project: LandingProject; index: number }) {
	const accentStyle = { "--project-accent": project.accentColor } as CSSProperties;

	return (
		<article className="kd-home2-project-card" style={accentStyle}>
			<div className="kd-home2-card-top">
				<div className="kd-home2-project-index">
					<span>{String(index + 1).padStart(2, "0")}</span>
					<span>{projectKinds[project.id] ?? "KASTRICK PROJECT"}</span>
				</div>
				<span className="kd-home2-status">{statusLabel(project)}</span>
			</div>

			<div className="kd-home2-project-heading">
				<h3>
					<Link href={`/${project.id}`}>{project.name}</Link>
				</h3>
				{project.badge && <span className="kd-home2-project-badge">{project.badge}</span>}
			</div>

			<p className="kd-home2-project-description">{project.description}</p>

			{project.generationLabels.length > 0 && (
				<div className="kd-home2-generation-list" aria-label="Published documentation generations">
					{project.generationLabels.map((label) => (
						<span key={label}>{label}</span>
					))}
				</div>
			)}

			<div className="kd-home2-project-meta">
				<span>
					<strong>{project.referenceCount}</strong>{" "}
					{project.referenceCount === 1 ? "reference" : "references"}
				</span>
				<span>
					<strong>{project.guideCount}</strong>{" "}
					{project.guideCount === 1 ? "guide" : "guides"}
				</span>
				<span>
					<strong>{project.pageCount}</strong>{" "}
					{project.pageCount === 1 ? "page" : "pages"}
				</span>
			</div>

			<footer className="kd-home2-project-actions">
				<Link href={project.startHref} className="kd-home2-card-primary">
					Open docs <span aria-hidden="true">↗</span>
				</Link>
				<a
					href={project.repoUrl}
					target="_blank"
					rel="noopener noreferrer"
					className="kd-home2-card-source"
				>
					Source <span aria-hidden="true">↗</span>
				</a>
			</footer>
		</article>
	);
}

/** Compact card for upcoming (NOT_EST) projects whose docs are not yet published. */
function InPreparationCard({ project }: { project: LandingProject }) {
	const accentStyle = { "--project-accent": project.accentColor } as CSSProperties;

	return (
		<article className="kd-home2-upcoming-card" style={accentStyle}>
			<div className="kd-home2-upcoming-marker" aria-hidden="true" />
			<div className="kd-home2-upcoming-copy">
				<div className="kd-home2-upcoming-title">
					<h3>
						<Link href={`/${project.id}`}>{project.name}</Link>
					</h3>
					<span className="kd-badge-notest">In preparation</span>
				</div>
				<p>{project.description}</p>
				<small>{project.repo}</small>
			</div>
			<a
				href={project.repoUrl}
				target="_blank"
				rel="noopener noreferrer"
				aria-label={`View ${project.name} source repository`}
			>
				↗
			</a>
		</article>
	);
}

export default function LandingHero({ data }: { data: LandingSiteData }) {
	const published = data.projects.filter((project) => project.established);
	const upcoming = data.projects.filter((project) => !project.established);
	const totalPages = published.reduce((sum, project) => sum + project.pageCount, 0);
	const featured = published.find((project) => project.id === "nextjs-engine") ?? published[0];
	const firstGuideProject = published.find((project) => project.guideHref);
	const featuredGuideHref =
		featured?.guideHref ?? firstGuideProject?.guideHref ?? featured?.startHref ?? "#ecosystem";

	return (
		<div className="kd-doc-home-root kd-home2-root">
			<LandingTopbar projects={data.projects} />

			<main className="kd-home2-main">
				<section className="kd-home2-hero" aria-labelledby="kd-home2-title">
					<div className="kd-home2-hero-copy">
						<p className="kd-home2-eyebrow">
							<span /> KASTRICK DOCS
						</p>
						<h1 id="kd-home2-title">
							Build with <em className="kd-brand-small-caps">Kastrick.</em>
						</h1>
						<p className="kd-home2-hero-lead">
							References, guides, and versioned docs for every Kastrick project.
						</p>
						<div className="kd-home2-hero-actions">
							{featured && (
								<Link href={featured.startHref} className="kd-home2-button-primary">
									Start reading <span aria-hidden="true">↗</span>
								</Link>
							)}
							<a href="#ecosystem" className="kd-home2-button-secondary">
								Explore projects <span aria-hidden="true">↓</span>
							</a>
						</div>
					</div>

					<HeroArchitectureSvg />
				</section>

				<section className="kd-home2-stats" aria-label="Documentation overview">
					<div>
						<strong>{published.length.toString().padStart(2, "0")}</strong>
						<span>Published projects</span>
					</div>
					<div>
						<strong>{totalPages.toString().padStart(2, "0")}</strong>
						<span>Indexed pages</span>
					</div>
					<div>
						<strong>{data.projects.length.toString().padStart(2, "0")}</strong>
						<span>Projects tracked</span>
					</div>
					<p>Synced straight from source repositories.</p>
				</section>

				<section id="ecosystem" className="kd-home2-section" aria-labelledby="kd-home2-ecosystem-title">
					<div className="kd-home2-section-heading">
						<div>
							<p className="kd-home2-section-kicker">01 / ECOSYSTEM</p>
							<h2 id="kd-home2-ecosystem-title">Projects</h2>
						</div>
						<p>Select a project for its references, guides, and source links.</p>
					</div>

					<div className="kd-home2-project-grid">
						{published.map((project, index) => (
							<ProjectCard key={project.id} project={project} index={index} />
						))}
					</div>
				</section>

				{upcoming.length > 0 && (
					<section
						id="workbench"
						className="kd-home2-section kd-home2-upcoming-section"
						aria-labelledby="kd-home2-upcoming-title"
					>
						<div className="kd-home2-section-heading kd-home2-section-heading-compact">
							<div>
								<p className="kd-home2-section-kicker">02 / WORKBENCH</p>
								<h2 id="kd-home2-upcoming-title">In preparation</h2>
							</div>
							<p>Tracked projects whose documentation is still being written.</p>
						</div>
						<div className="kd-home2-upcoming-grid">
							{upcoming.map((project) => (
								<InPreparationCard key={project.id} project={project} />
							))}
						</div>
					</section>
				)}

				<section id="library" className="kd-home2-section" aria-labelledby="kd-home2-library-title">
					<div className="kd-home2-section-heading">
						<div>
							<p className="kd-home2-section-kicker">03 / LIBRARY</p>
							<h2 id="kd-home2-library-title">Quick entry</h2>
						</div>
						<p>Jump straight into API references, task guides, or source code.</p>
					</div>

					<div className="kd-home2-entry-grid">
						<Link href={featured?.startHref ?? "#ecosystem"} className="kd-home2-entry-card">
							<span className="kd-home2-entry-number">01</span>
							<div>
								<h3>Reference</h3>
								<p>APIs, architecture, and configuration specs.</p>
							</div>
							<span className="kd-home2-entry-arrow" aria-hidden="true">
								↗
							</span>
						</Link>
						<Link href={featuredGuideHref} className="kd-home2-entry-card">
							<span className="kd-home2-entry-number">02</span>
							<div>
								<h3>Guides</h3>
								<p>Step-by-step setup and practical walkthroughs.</p>
							</div>
							<span className="kd-home2-entry-arrow" aria-hidden="true">
								↗
							</span>
						</Link>
						<a
							href={featured?.repoUrl ?? "https://github.com/Kate-alt-69/kastrick-docs"}
							target="_blank"
							rel="noopener noreferrer"
							className="kd-home2-entry-card"
						>
							<span className="kd-home2-entry-number">03</span>
							<div>
								<h3>Source</h3>
								<p>Browse the repositories behind every page.</p>
							</div>
							<span className="kd-home2-entry-arrow" aria-hidden="true">
								↗
							</span>
						</a>
					</div>
				</section>
			</main>

			<footer className="kd-doc-site-footer kd-home2-footer">
				<div className="kd-home2-footer-inner">
					<KastrickBrand size="footer" />
					<p>
						Licensed under{" "}
						<a href={data.license.url} target="_blank" rel="noopener noreferrer">
							{data.license.name}
						</a>
						.
					</p>
					<div>
						<a href="https://kastrick.vercel.app" target="_blank" rel="noopener noreferrer">
							Kastrick ↗
						</a>
						<a
							href="https://github.com/Kate-alt-69/kastrick-docs"
							target="_blank"
							rel="noopener noreferrer"
						>
							GitHub ↗
						</a>
					</div>
				</div>
			</footer>
		</div>
	);
}
