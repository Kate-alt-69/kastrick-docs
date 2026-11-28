// components/LandingHero.tsx — Tight, fluff-free landing page for Kastrick Documentation.

import Link from "next/link";
import type { CSSProperties } from "react";
import {
	EngineWordmark,
	KastrickWordmark,
	ProjectNameText,
	getProjectLogo,
} from "@/components/BrandText";
import HeroArchitectureSvg from "@/components/HeroArchitectureSvg";
import KastrickBrand from "@/components/KastrickBrand";
import LandingTopbar from "@/components/LandingTopbar";
import SmoothScrollButton from "@/components/SmoothScrollButton";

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

interface EngineLearningTrack {
	number: string;
	title: string;
	description: string;
	href: string;
}

const projectKinds: Record<string, string> = {
	rbe: "SYSTEMS / RUST",
	"nextjs-engine": "WEB PLATFORM",
	packagex: "INSTALLATION INFRASTRUCTURE",
	packx: "BUILD TOOLING",
	"packagex-sdks": "DEVELOPER TOOLING",
	"kastricks-utility": "CREATOR SOFTWARE",
};

/** Verified Generation 3 documentation entry points for the Learn nextjs-engine section. */
const engineLearningTracks: EngineLearningTrack[] = [
	{
		number: "01",
		title: "Getting Started",
		description: "Install the engine, wire up withEngine, and author your first schema page.",
		href: "/nextjs-engine/docs/3/guides/getting-started",
	},
	{
		number: "02",
		title: "Compiler & Runtime",
		description: "Server-first execution plans, client islands, and static schema analysis.",
		href: "/nextjs-engine/docs/3/ne/compiler",
	},
	{
		number: "03",
		title: "Engine Modules",
		description: "EngineScroll, EngineCanvas, EngineImage, EngineForms, and core primitives.",
		href: "/nextjs-engine/docs/3/module",
	},
	{
		number: "04",
		title: "Migrating from Gen 2",
		description: "Upgrade path and breaking changes moving from Generation 2.x to Gen 3.",
		href: "/nextjs-engine/docs/3/guides/migrating-from-gen2",
	},
];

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
	const logo = getProjectLogo(project.id);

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
				{logo && (
					<img
						src={logo.badge}
						alt={logo.alt}
						width={32}
						height={32}
						className="kd-project-card-logo"
					/>
				)}
				<h3>
					<Link href={`/${project.id}`}>
						<ProjectNameText projectId={project.id} name={project.name} />
					</Link>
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

/** Dedicated landing section introducing nextjs-engine (rebranding to nexjs-engine for Gen 3). */
function LearnEngineSection({ project }: { project: LandingProject }) {
	const logo = getProjectLogo(project.id);
	const accentStyle = { "--project-accent": project.accentColor } as CSSProperties;

	return (
		<section
			id="learn-nextjs-engine"
			className="kd-home2-section kd-engine-spotlight-section"
			aria-labelledby="kd-learn-engine-title"
			style={accentStyle}
		>
			<div className="kd-home2-section-heading">
				<div>
					<p className="kd-home2-section-kicker">02 / LEARN ENGINE</p>
					<h2 id="kd-learn-engine-title">
						Learn <EngineWordmark />
					</h2>
				</div>
				<p>
					Schema-driven pages, static compilation, and built-in engine modules for React 19
					and Next.js 16.
				</p>
			</div>

			<div className="kd-engine-spotlight">
				<div className="kd-engine-spotlight-intro">
					<div className="kd-engine-spotlight-brand">
						{logo && (
							<img
								src={logo.badge}
								alt={logo.alt}
								width={64}
								height={64}
								className="kd-engine-badge-logo"
							/>
						)}
						<div>
							<p className="kd-engine-spotlight-name">
								<EngineWordmark />
							</p>
							<div className="kd-engine-spotlight-pills">
								<span className="kd-home2-status">Gen 3 Alpha</span>
								<span>Gen 2 stable archive</span>
							</div>
						</div>
					</div>

					<p className="kd-engine-spotlight-copy">{project.description}</p>

					<aside className="kd-engine-rebrand-note" role="note">
						<span className="kd-engine-rebrand-label">Gen 3 note</span>
						<p>
							<EngineWordmark /> is rebranding to{" "}
							<strong>
								<EngineWordmark variant="gen3" />
							</strong>{" "}
							for Generation 3. Existing <EngineWordmark /> routes and Generation 2
							archives remain intact.
						</p>
					</aside>

					<div className="kd-engine-spotlight-actions">
						<Link href={project.startHref} className="kd-home2-button-primary">
							Start Gen 3 docs <span aria-hidden="true">↗</span>
						</Link>
						<Link
							href={project.guideHref ?? "/nextjs-engine/docs/3/guides/getting-started"}
							className="kd-home2-button-secondary"
						>
							Guides <span aria-hidden="true">↗</span>
						</Link>
						<Link href="/nextjs-engine/docs/2" className="kd-home2-card-source">
							Gen 2 archive <span aria-hidden="true">↗</span>
						</Link>
					</div>
				</div>

				<div className="kd-engine-spotlight-tracks">
					<div className="kd-engine-track-grid">
						{engineLearningTracks.map((track) => (
							<Link key={track.href} href={track.href} className="kd-engine-track-card">
								<div className="kd-engine-track-top">
									<span className="kd-home2-entry-number">{track.number}</span>
									<span className="kd-home2-entry-arrow" aria-hidden="true">
										↗
									</span>
								</div>
								<h3>{track.title}</h3>
								<p>{track.description}</p>
							</Link>
						))}
					</div>

					<div className="kd-engine-spotlight-bar">
						<div className="kd-engine-nobg-lockup">
							{logo && (
								<span className="kd-engine-nobg-frame" aria-hidden="true">
									<img
										src={logo.nobg}
										alt=""
										width={28}
										height={28}
										className="kd-engine-nobg-logo"
									/>
								</span>
							)}
							<div className="kd-engine-nobg-meta">
								<span>
									<EngineWordmark variant="gen3" /> · branch <code>main-3</code>
								</span>
								<small>
									{project.referenceCount} references · {project.guideCount} guides
								</small>
							</div>
						</div>
						<Link href={`/${project.id}`} className="kd-home2-card-primary">
							Full index <span aria-hidden="true">→</span>
						</Link>
					</div>
				</div>
			</div>
		</section>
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
						<Link href={`/${project.id}`}>
							<ProjectNameText projectId={project.id} name={project.name} />
						</Link>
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
	const engineProject = published.find((project) => project.id === "nextjs-engine");
	const featured = engineProject ?? published[0];
	const firstGuideProject = published.find((project) => project.guideHref);
	const featuredGuideHref =
		featured?.guideHref ?? firstGuideProject?.guideHref ?? featured?.startHref ?? "#ecosystem";
	const workbenchNumber = engineProject ? "03" : "02";
	const libraryNumber = engineProject ? "04" : "03";

	return (
		<div className="kd-doc-home-root kd-home2-root">
			<LandingTopbar projects={data.projects} />

			<main className="kd-home2-main">
				<section className="kd-home2-hero" aria-labelledby="kd-home2-title">
					<div className="kd-home2-hero-copy">
						<p className="kd-home2-eyebrow">
							<span className="kd-eyebrow-dot" aria-hidden="true" />
							<span>
								<KastrickWordmark /> DOCS
							</span>
						</p>
						<h1 id="kd-home2-title">
							Build with{" "}
							<em>
								<KastrickWordmark />.
							</em>
						</h1>
						<p className="kd-home2-hero-lead">
							References, guides, and versioned docs for every <KastrickWordmark /> project.
						</p>
						<div className="kd-home2-hero-actions">
							<SmoothScrollButton
								target={engineProject ? "#learn-nextjs-engine" : "#ecosystem"}
								className="kd-home2-button-primary"
							>
								Start learning <span aria-hidden="true">↓</span>
							</SmoothScrollButton>
							<SmoothScrollButton
								target="#ecosystem"
								className="kd-home2-button-secondary"
							>
								Explore projects <span aria-hidden="true">↓</span>
							</SmoothScrollButton>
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

				{engineProject && <LearnEngineSection project={engineProject} />}

				{upcoming.length > 0 && (
					<section
						id="workbench"
						className="kd-home2-section kd-home2-upcoming-section"
						aria-labelledby="kd-home2-upcoming-title"
					>
						<div className="kd-home2-section-heading kd-home2-section-heading-compact">
							<div>
								<p className="kd-home2-section-kicker">{workbenchNumber} / WORKBENCH</p>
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
							<p className="kd-home2-section-kicker">{libraryNumber} / LIBRARY</p>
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
							<KastrickWordmark /> ↗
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
