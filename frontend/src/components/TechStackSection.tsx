import type { ComponentType } from "react";
import { Database, GitBranch } from "lucide-react";
import {
  SiCplusplus,
  SiDocker,
  SiFastapi,
  SiGit,
  SiJavascript,
  SiLangchain,
  SiLinux,
  SiNumpy,
  SiPandas,
  SiPostgresql,
  SiPydantic,
  SiPython,
  SiPytorch,
  SiReact,
  SiScikitlearn,
  SiTailwindcss,
  SiTensorflow,
  SiTypescript,
  SiVite,
} from "react-icons/si";
import { Section } from "./ui/Section";
import { Reveal } from "./ui/Reveal";

interface TechItem {
  name: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

interface TechGroup {
  title: string;
  items: TechItem[];
}

const TECH_GROUPS: TechGroup[] = [
  {
    title: "Programming Languages",
    items: [
      { name: "Python", icon: SiPython },
      { name: "TypeScript", icon: SiTypescript },
      { name: "JavaScript", icon: SiJavascript },
      { name: "C/C++", icon: SiCplusplus },
    ],
  },
  {
    title: "Web & Backend",
    items: [
      { name: "React", icon: SiReact },
      { name: "Tailwind CSS", icon: SiTailwindcss },
      { name: "FastAPI", icon: SiFastapi },
      { name: "Vite", icon: SiVite },
      { name: "Docker", icon: SiDocker },
    ],
  },
  {
    title: "AI & Machine Learning",
    items: [
      { name: "LangChain", icon: SiLangchain },
      { name: "LangGraph", icon: GitBranch },
      { name: "PyTorch", icon: SiPytorch },
      { name: "TensorFlow", icon: SiTensorflow },
      { name: "Scikit-learn", icon: SiScikitlearn },
      { name: "Pydantic", icon: SiPydantic },
      { name: "Pandas", icon: SiPandas },
      { name: "NumPy", icon: SiNumpy },
    ],
  },
  {
    title: "Database & Tools",
    items: [
      { name: "PostgreSQL", icon: SiPostgresql },
      { name: "pgvector", icon: Database },
      { name: "Git", icon: SiGit },
      { name: "Linux", icon: SiLinux },
    ],
  },
];

export function TechStackSection() {
  return (
    <Section
      id="stack"
      headingId="stack-heading"
      title="Tech stack"
      description="Languages, frameworks, and tools across Software Engineering and AI Engineering."
    >
      <div className="grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-2">
        {TECH_GROUPS.map((group, idx) => (
          <Reveal key={group.title} delayMs={60 + idx * 80}>
            <div className="space-y-4">
              <h3 className="border-b border-divider pb-3 text-base font-normal tracking-[-0.01em] text-ink">
                {group.title}
              </h3>

              <ul
                aria-label={group.title}
                className="flex flex-wrap items-center gap-2.5"
              >
                {group.items.map((item) => {
                  const IconComp = item.icon;
                  return (
                    <li key={item.name}>
                      {/* Optical alignment: 2px less padding on leading icon side */}
                      <div className="chip-elevated group inline-flex items-center gap-2 rounded-[10px] py-2 pl-3 pr-3.5 text-xs font-medium text-ink">
                        <IconComp
                          className="h-4 w-4 shrink-0 text-ink-muted transition-colors duration-200 group-hover:text-ink"
                          aria-hidden={true}
                        />
                        <span>{item.name}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
