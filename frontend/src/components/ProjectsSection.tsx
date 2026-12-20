import type { KeyboardEvent } from "react";
import { ArrowUpRight, FolderGit2 } from "lucide-react";
import { REPO_PROJECTS, type RepoProject } from "../data/portfolio";
import { resetCardSpotlight, trackCardSpotlight } from "../lib/spotlight";
import { Section } from "./ui/Section";
import { Badge } from "./ui/Badge";
import { Reveal } from "./ui/Reveal";

interface ProjectsSectionProps {
  onOpenGuide: (project: RepoProject) => void;
}

export function ProjectsSection({ onOpenGuide }: ProjectsSectionProps) {
  const [leadProject, ...secondaryProjects] = REPO_PROJECTS;

  const handleCardKeyDown = (event: KeyboardEvent<HTMLElement>, project: RepoProject) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpenGuide(project);
    }
  };

  return (
    <Section
      id="projects"
      headingId="projects-heading"
      title="Selected repositories"
      description={
        <>
          Open-source work spanning RAG retrieval, structured resume evaluation, and frontend architecture under{" "}
          <a
            href="https://github.com/andrawpt"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-sm font-medium text-ink underline underline-offset-4 hover:text-accent"
          >
            github.com/andrawpt
          </a>
          .
        </>
      }
    >
      <div className="space-y-6">
        <Reveal delayMs={80}>
          <article
            role="button"
            tabIndex={0}
            aria-label={`Open setup guide for ${leadProject.name}`}
            onClick={() => onOpenGuide(leadProject)}
            onKeyDown={(e) => handleCardKeyDown(e, leadProject)}
            onPointerMove={trackCardSpotlight}
            onPointerLeave={resetCardSpotlight}
            className="surface-elevated surface-interactive surface-spotlight flex cursor-pointer flex-col justify-between rounded-[16px] p-6 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent sm:p-7"
          >
            <div className="relative z-10 space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink-muted">
                  <FolderGit2 className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
                  {leadProject.repoPath}
                </span>
                <span className="text-xs font-medium text-ink-subtle">
                  {leadProject.domain}
                </span>
              </div>

              <h3 className="text-lg font-normal tracking-[-0.01em] leading-[1.3] text-ink sm:text-xl">
                {leadProject.name}
              </h3>

              <p className="max-w-[65ch] text-sm leading-[1.6] text-ink-muted">
                {leadProject.summary}
              </p>
            </div>

            <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-4">
              <div className="flex flex-wrap gap-1.5">
                {leadProject.stack.map((tech) => (
                  <Badge key={tech}>{tech}</Badge>
                ))}
              </div>

              <a
                href={leadProject.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="group inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-ink transition-colors hover:text-accent"
              >
                <span>Open repo</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </a>
            </div>
          </article>
        </Reveal>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {secondaryProjects.map((proj, idx) => (
            <Reveal key={proj.id} delayMs={140 + idx * 100} className="h-full">
              <article
                role="button"
                tabIndex={0}
                aria-label={`Open setup guide for ${proj.name}`}
                onClick={() => onOpenGuide(proj)}
                onKeyDown={(e) => handleCardKeyDown(e, proj)}
                onPointerMove={trackCardSpotlight}
                onPointerLeave={resetCardSpotlight}
                className="surface-elevated surface-interactive surface-spotlight flex h-full cursor-pointer flex-col justify-between rounded-[16px] p-6 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent sm:p-7"
              >
                <div className="relative z-10 space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink-muted">
                      <FolderGit2 className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
                      {proj.repoPath}
                    </span>
                    <span className="text-xs font-medium text-ink-subtle">
                      {proj.domain}
                    </span>
                  </div>

                  <h3 className="text-lg font-normal tracking-[-0.01em] leading-[1.3] text-ink sm:text-xl">
                    {proj.name}
                  </h3>

                  <p className="text-sm leading-[1.6] text-ink-muted">
                    {proj.summary}
                  </p>
                </div>

                <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-4">
                  <div className="flex flex-wrap gap-1.5">
                    {proj.stack.slice(0, 3).map((tech) => (
                      <Badge key={tech}>{tech}</Badge>
                    ))}
                  </div>

                  <a
                    href={proj.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="group inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-ink transition-colors hover:text-accent"
                  >
                    <span>Open repo</span>
                    <ArrowUpRight
                      className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  );
}
