export type TerminalOS = "unix" | "windows";

export interface RepoGuideStep {
  title: string;
  description: string;
  commands: Record<TerminalOS, string[]>;
  tip?: string;
}

export interface RepoQuickstart {
  overview: string;
  highlights: string[];
  requires: { label: string; note: string; url: string }[];
  steps: RepoGuideStep[];
}

export interface RepoProject {
  id: "aissistant" | "resumetrics" | "portfolio" | "playground-web";
  name: string;
  repoPath: string;
  githubUrl: string;
  domain: string;
  status: string;
  summary: string;
  architectureNote: string;
  stack: string[];
  quickstart: RepoQuickstart;
  stages: { label: string; detail: string }[];
}

export interface FocusDomain {
  title: string;
  description: string;
  capabilities: string[];
  tools: string[];
}

export type TechCategory = "AI & ML" | "Frontend" | "Backend & Data" | "Tools & Cloud";

export interface TechStackItem {
  name: string;
  role: string;
  category: TechCategory;
}

export interface TimelineItem {
  period: string;
  role: string;
  organization: string;
  location: string;
  summary: string;
  tags: string[];
}

export const REPO_PROJECTS: RepoProject[] = [
  {
    id: "aissistant",
    name: "AIssistant",
    repoPath: "andrawpt/aissistant",
    githubUrl: "https://github.com/andrawpt/aissistant",
    domain: "RAG Systems",
    status: "Active",
    summary:
      "Domain-specific Retrieval-Augmented Generation assistant engineered for citation-backed document querying with hybrid vector retrieval and custom chunking.",
    architectureNote:
      "Documents are chunked, embedded into vector storage, re-ranked against user queries, and synthesized into grounded answers with source citations.",
    stack: ["Python", "LangChain", "FastAPI", "Vector DB", "LLMs"],
    quickstart: {
      overview:
        "AIssistant is a Retrieval-Augmented Generation (RAG) backend built with Python, LangChain, and FastAPI. Instead of letting an LLM guess from memory, it splits source documents into semantic chunks, indexes them in a vector store, retrieves the most relevant passages, and returns grounded answers with citations.",
      highlights: [
        "Semantic chunking with overlap metadata to preserve cross-paragraph context.",
        "Hybrid vector retrieval + re-ranking to reduce hallucinations on domain questions.",
        "FastAPI REST endpoints with automatic OpenAPI Swagger documentation at /docs.",
      ],
      requires: [
        { label: "Git", note: "clone repository", url: "https://git-scm.com/downloads" },
        { label: "Python 3.11+", note: "includes venv & pip", url: "https://www.python.org/downloads/" },
      ],
      steps: [
        {
          title: "Install Git & Python (first-time setup)",
          description:
            "If you are starting from scratch, install Git and Python 3.11+ first. Python already bundles venv and pip, so you do not need separate installers for them.",
          commands: {
            unix: [
              "brew install git python@3.12",
              "git --version && python3 --version",
            ],
            windows: [
              "winget install Git.Git Python.Python.3.12",
              "git --version && python --version",
            ],
          },
          tip: "Restart your terminal after installing so git and python are available in PATH.",
        },
        {
          title: "Clone repository & create virtual environment",
          description:
            "Download the source code and create an isolated .venv folder so project dependencies stay separate from your global Python installation.",
          commands: {
            unix: [
              "git clone https://github.com/andrawpt/aissistant.git && cd aissistant",
              "python3 -m venv .venv && source .venv/bin/activate",
            ],
            windows: [
              "git clone https://github.com/andrawpt/aissistant.git && cd aissistant",
              "python -m venv .venv && .venv\\Scripts\\activate",
            ],
          },
          tip: "Once activated, your terminal prompt will start with (.venv).",
        },
        {
          title: "Install dependencies & configure .env",
          description:
            "Install all required Python packages and copy the environment template to add your LLM / API key before running.",
          commands: {
            unix: [
              "pip install -r requirements.txt",
              "cp .env.example .env",
            ],
            windows: [
              "pip install -r requirements.txt",
              "copy .env.example .env",
            ],
          },
          tip: "Open .env in any editor and fill in your API credentials.",
        },
        {
          title: "Start the local API server",
          description:
            "Run FastAPI with hot-reload enabled so you can test queries right away.",
          commands: {
            unix: ["uvicorn app.main:app --reload --port 8000"],
            windows: ["uvicorn app.main:app --reload --port 8000"],
          },
          tip: "Server runs at http://localhost:8000 — visit /docs for interactive Swagger UI.",
        },
      ],
    },
    stages: [
      { label: "Ingest & Chunk", detail: "Semantic splitting with overlap metadata" },
      { label: "Vector Retrieve", detail: "Dense similarity search + top-k filter" },
      { label: "Re-Rank", detail: "Context compression for high precision" },
      { label: "Cited Output", detail: "Grounded answer with source references" },
    ],
  },
  {
    id: "resumetrics",
    name: "ResuMetrics",
    repoPath: "andrawpt/resumetrics",
    githubUrl: "https://github.com/andrawpt/resumetrics",
    domain: "NLP & Parsing",
    status: "Active",
    summary:
      "Automated resume parsing and evaluation pipeline that extracts structured JSON schemas from CVs and benchmarks skill alignment against role criteria.",
    architectureNote:
      "Strict schema validation guarantees deterministic ATS scoring across skills, clarity, and keyword coverage.",
    stack: ["Python", "FastAPI", "Pydantic", "LLM Pipelines", "NLP"],
    quickstart: {
      overview:
        "ResuMetrics automates resume parsing and ATS evaluation using Python, FastAPI, and strict Pydantic schemas. It extracts structured experience, skills, and impact metrics from raw CVs, then benchmarks them against target role requirements to produce consistent, actionable feedback.",
      highlights: [
        "Deterministic JSON output enforced by strict Pydantic validation models.",
        "Role-keyword alignment and bullet-impact scoring for ATS readiness.",
        "Modular FastAPI service that can plug into web frontends or batch scripts.",
      ],
      requires: [
        { label: "Git", note: "clone repository", url: "https://git-scm.com/downloads" },
        { label: "Python 3.11+", note: "includes venv & pip", url: "https://www.python.org/downloads/" },
      ],
      steps: [
        {
          title: "Install Git & Python (first-time setup)",
          description:
            "Install Git and Python 3.11+ if they are not on your machine yet. Both venv and pip come pre-installed with Python.",
          commands: {
            unix: [
              "brew install git python@3.12",
              "git --version && python3 --version",
            ],
            windows: [
              "winget install Git.Git Python.Python.3.12",
              "git --version && python --version",
            ],
          },
          tip: "Verify both commands print a version number before moving to step 2.",
        },
        {
          title: "Clone repository & activate virtual environment",
          description:
            "Clone ResuMetrics locally and isolate its Python packages inside a .venv directory.",
          commands: {
            unix: [
              "git clone https://github.com/andrawpt/resumetrics.git && cd resumetrics",
              "python3 -m venv .venv && source .venv/bin/activate",
            ],
            windows: [
              "git clone https://github.com/andrawpt/resumetrics.git && cd resumetrics",
              "python -m venv .venv && .venv\\Scripts\\activate",
            ],
          },
        },
        {
          title: "Install dependencies & configure .env",
          description:
            "Install the parsing and API dependencies, then create your local .env file from the provided template.",
          commands: {
            unix: [
              "pip install -r requirements.txt",
              "cp .env.example .env",
            ],
            windows: [
              "pip install -r requirements.txt",
              "copy .env.example .env",
            ],
          },
          tip: "Add your LLM provider API key inside .env before starting the server.",
        },
        {
          title: "Run the evaluation API locally",
          description:
            "Launch the FastAPI server and send a sample resume payload via Swagger UI or curl.",
          commands: {
            unix: ["uvicorn app.main:app --reload --port 8000"],
            windows: ["uvicorn app.main:app --reload --port 8000"],
          },
          tip: "Open http://localhost:8000/docs to test resume scoring directly in the browser.",
        },
      ],
    },
    stages: [
      { label: "PDF / DOCX Parse", detail: "Clean section & text extraction" },
      { label: "Schema Extract", detail: "Pydantic-validated JSON structure" },
      { label: "ATS Benchmark", detail: "Role-keyword & impact scoring" },
      { label: "Actionable Report", detail: "Structured recommendations" },
    ],
  },
  {
    id: "portfolio",
    name: "Portfolio",
    repoPath: "andrawpt/portfolio",
    githubUrl: "https://github.com/andrawpt/portfolio",
    domain: "Frontend Architecture",
    status: "Live",
    summary:
      "Interactive personal web portfolio built with React 19, TypeScript, and Tailwind CSS — combining responsive layouts, accessible controls, and smooth GPU motion.",
    architectureNote:
      "Modular feature-based frontend architecture focused on clean design tokens, keyboard accessibility, and fast Vite builds.",
    stack: ["React 19", "TypeScript", "Tailwind CSS", "Vite", "Motion"],
    quickstart: {
      overview:
        "My main personal website (andrawpt.com) built with React 19, TypeScript, Vite, and Tailwind CSS v4. Designed with a modular feature-based structure, GPU-composited animations, semantic light/dark design tokens, and strict keyboard accessibility.",
      highlights: [
        "Feature-based React 19 + strict TypeScript architecture with zero runtime bloat.",
        "Tailwind CSS v4 semantic tokens for cohesive light and dark themes.",
        "Smooth 60fps liquid-glass navigation and reduced-motion accessibility support.",
      ],
      requires: [
        { label: "Git", note: "clone repository", url: "https://git-scm.com/downloads" },
        { label: "Node.js 20+", note: "includes npm", url: "https://nodejs.org/en/download" },
      ],
      steps: [
        {
          title: "Install Git & Node.js (first-time setup)",
          description:
            "Install Git and Node.js 20 LTS. Installing Node.js automatically includes npm, the package manager needed to install dependencies and run Vite.",
          commands: {
            unix: [
              "brew install git node",
              "git --version && node -v && npm -v",
            ],
            windows: [
              "winget install Git.Git OpenJS.NodeJS.LTS",
              "git --version && node -v && npm -v",
            ],
          },
          tip: "Or use the official GUI installers above if you prefer not to use brew or winget.",
        },
        {
          title: "Clone repository & install packages",
          description:
            "Download the repository and install all frontend packages listed in package.json.",
          commands: {
            unix: [
              "git clone https://github.com/andrawpt/portfolio.git && cd portfolio",
              "npm install",
            ],
            windows: [
              "git clone https://github.com/andrawpt/portfolio.git && cd portfolio",
              "npm install",
            ],
          },
        },
        {
          title: "Start the Vite development server",
          description:
            "Launch the local dev server with instant Hot Module Replacement (HMR) as you edit files.",
          commands: {
            unix: ["npm run dev"],
            windows: ["npm run dev"],
          },
          tip: "Open http://localhost:5173 in your browser. Run `npm run build` for a production bundle.",
        },
      ],
    },
    stages: [
      { label: "Design Tokens", detail: "Light/dark semantic CSS variables" },
      { label: "UI Components", detail: "Accessible, composable React modules" },
      { label: "GPU Motion", detail: "Transform-only transitions & springs" },
      { label: "Static Bundle", detail: "Tree-shaken Vite production build" },
    ],
  },
  {
    id: "playground-web",
    name: "Playground Web",
    repoPath: "andrawpt/playground-web",
    githubUrl: "https://github.com/andrawpt/playground-web",
    domain: "Full-Stack AI",
    status: "Live",
    summary:
      "Full-stack AI sandbox powering this site — combining a FastAPI + Groq inference backend for CV screening, grounded document Q&A, and real-time assistant chat with a React 19 + TypeScript UI.",
    architectureNote:
      "React 19 + Vite frontend communicating with FastAPI REST endpoints backed by Groq LLM inference, PyPDF text extraction, and Pydantic schema validation.",
    stack: ["React 19", "TypeScript", "FastAPI", "Groq", "Tailwind CSS"],
    quickstart: {
      overview:
        "Playground Web (andrawpt/playground-web) is the full-stack repository behind these live AI sandboxes. It pairs a FastAPI + Groq backend (ResuMetrics PDF evaluation, grounded Document Q&A, and scoped portfolio chat) with a React 19, TypeScript, and Tailwind CSS v4 frontend.",
      highlights: [
        "Schema-enforced ATS CV screening and grounded PDF Q&A via FastAPI + Groq.",
        "Scoped portfolio assistant with server-side prompt-injection guardrails.",
        "Clean React 19 + TypeScript + Tailwind CSS v4 UI with live streaming feedback.",
      ],
      requires: [
        { label: "Git", note: "clone repository", url: "https://git-scm.com/downloads" },
        { label: "Python 3.11+", note: "backend & venv", url: "https://www.python.org/downloads/" },
        { label: "Node.js 20+", note: "frontend & npm", url: "https://nodejs.org/en/download" },
      ],
      steps: [
        {
          title: "Clone repository",
          description:
            "Clone the playground-web repository to your machine.",
          commands: {
            unix: ["git clone https://github.com/andrawpt/playground-web.git && cd playground-web"],
            windows: ["git clone https://github.com/andrawpt/playground-web.git && cd playground-web"],
          },
        },
        {
          title: "Set up and run the FastAPI backend",
          description:
            "Create a virtual environment inside backend/, install dependencies, configure your Groq API key in .env, and start Uvicorn on port 8000.",
          commands: {
            unix: [
              "cd backend && python3 -m venv .venv && source .venv/bin/activate",
              "pip install -r requirements.txt && cp .env.example .env",
              "uvicorn app.main:app --reload --port 8000",
            ],
            windows: [
              "cd backend && python -m venv .venv && .venv\\Scripts\\activate",
              "pip install -r requirements.txt && copy .env.example .env",
              "uvicorn app.main:app --reload --port 8000",
            ],
          },
          tip: "Add your GROQ_API_KEY in backend/.env before starting the server.",
        },
        {
          title: "Start the React frontend",
          description:
            "In a new terminal tab, install frontend dependencies and launch the Vite dev server.",
          commands: {
            unix: ["cd frontend && npm install", "npm run dev"],
            windows: ["cd frontend && npm install", "npm run dev"],
          },
          tip: "Open http://localhost:5173 while the FastAPI backend is running on port 8000.",
        },
      ],
    },
    stages: [
      { label: "React UI", detail: "Interactive sandboxes & PDF upload" },
      { label: "FastAPI Layer", detail: "Pydantic validation & PyPDF parse" },
      { label: "Groq Inference", detail: "Low-latency structured LLM calls" },
      { label: "Live Output", detail: "ATS score, grounded Q&A & chat" },
    ],
  },
];

export const FOCUS_DOMAINS: FocusDomain[] = [
  {
    title: "Software Engineering",
    description:
      "Building clean, maintainable full-stack web applications with strong type safety, responsive interfaces, and well-structured backend APIs.",
    capabilities: [
      "Component-driven frontend architecture with React & TypeScript",
      "RESTful API design, data validation, and PostgreSQL modeling",
      "Accessible UI engineering with clear typography and keyboard support",
      "Git workflows, containerization fundamentals, and clean code structure",
    ],
    tools: ["TypeScript", "React", "Tailwind CSS", "FastAPI", "PostgreSQL", "Docker", "Git"],
  },
  {
    title: "AI Engineering",
    description:
      "Designing practical LLM workflows, Retrieval-Augmented Generation pipelines, and agentic systems grounded in deterministic validation.",
    capabilities: [
      "Retrieval-Augmented Generation (RAG) with pgvector & semantic search",
      "Multi-agent state orchestration using LangGraph and LangChain",
      "Structured LLM outputs enforced with Pydantic validation guardrails",
      "Applied machine learning pipelines and analytical data workflows",
    ],
    tools: ["Python", "LangGraph", "LangChain", "pgvector", "Pydantic", "PyTorch", "Scikit-learn"],
  },
];

export const TECH_STACK: TechStackItem[] = [
  { name: "Python", role: "Core Language", category: "AI & ML" },
  { name: "LangGraph", role: "Agent Orchestration", category: "AI & ML" },
  { name: "LangChain", role: "RAG Workflows", category: "AI & ML" },
  { name: "pgvector", role: "Vector Search", category: "AI & ML" },
  { name: "Pydantic", role: "Schema Guardrails", category: "AI & ML" },
  { name: "PyTorch", role: "Deep Learning", category: "AI & ML" },
  { name: "Scikit-learn", role: "Machine Learning", category: "AI & ML" },
  { name: "TensorFlow", role: "Neural Networks", category: "AI & ML" },
  { name: "TypeScript", role: "Type-Safe Web", category: "Frontend" },
  { name: "React", role: "UI Architecture", category: "Frontend" },
  { name: "Tailwind CSS", role: "Design Systems", category: "Frontend" },
  { name: "Vite", role: "Build Tooling", category: "Frontend" },
  { name: "FastAPI", role: "Async Python APIs", category: "Backend & Data" },
  { name: "PostgreSQL", role: "Relational DB", category: "Backend & Data" },
  { name: "Pandas", role: "Data Processing", category: "Backend & Data" },
  { name: "NumPy", role: "Numerical Computing", category: "Backend & Data" },
  { name: "Docker", role: "Containers", category: "Tools & Cloud" },
  { name: "Git", role: "Version Control", category: "Tools & Cloud" },
  { name: "Linux", role: "Server Runtime", category: "Tools & Cloud" },
  { name: "Azure & AWS", role: "Cloud & GenAI", category: "Tools & Cloud" },
];

export const TIMELINE_ITEMS: TimelineItem[] = [
  {
    period: "Sept 2026 – Present",
    role: "Research Assistant (Agentic AI & RAG)",
    organization: "Information Intelligent Management Lab, ITS",
    location: "Surabaya",
    summary:
      "Designing a closed-loop agentic AI architecture with LangGraph, pgvector RAG, and Pydantic guardrails to process IoT sensor streams and optical feeds for microalgae bioremediation.",
    tags: ["LangGraph", "pgvector", "Pydantic", "RAG"],
  },
  {
    period: "May 2026 – Present",
    role: "Expert Staff, Data Coordination Officer",
    organization: "Schematics ITS",
    location: "Surabaya",
    summary:
      "Managed centralized databases to validate and structure records for 1,000+ national competition participants across event divisions.",
    tags: ["Database", "Data Validation", "Operations"],
  },
  {
    period: "Mar 2026 – Present",
    role: "Vice Project Officer & Pubdok Head",
    organization: "HMTC ITS",
    location: "Surabaya",
    summary:
      "Directed a 50+ staff committee coordinating graduation events for 300+ graduates and standardized cross-divisional workflow SOPs.",
    tags: ["Leadership", "Coordination", "SOPs"],
  },
  {
    period: "Mar 2025 – Present",
    role: "General Secretary & HR Staff",
    organization: "UKM Musik ITS",
    location: "Surabaya",
    summary:
      "Built an automated correspondence tracking workflow that improved turnaround speed by 60% and trained 50+ staff members on operational protocols.",
    tags: ["Workflow Automation", "Operations", "HR"],
  },
  {
    period: "Apr 2025 – Jun 2025",
    role: "Project Manager & Delegate",
    organization: "AIESEC Future Leaders",
    location: "Surabaya",
    summary:
      "Led planning and stakeholder pitch defense for the 'Noona' capstone business case grounded in human-centric UN SDGs frameworks.",
    tags: ["Project Management", "Strategy"],
  },
  {
    period: "Aug 2024 – Present",
    role: "B.Sc. in Informatics Engineering",
    organization: "Institut Teknologi Sepuluh Nopember (ITS)",
    location: "Surabaya",
    summary:
      "GPA 3.74 / 4.00. Coursework spanning Artificial Intelligence, Machine Learning, Data Structures & Algorithms, Database Systems, and Operating Systems. Dicoding × Accenture ML Specialization Scholar (7 certifications).",
    tags: ["GPA 3.74 / 4.00", "7 Certifications"],
  },
];

export const CONTACT_INFO = {
  email: "andrawpt@gmail.com",
  github: "https://github.com/andrawpt",
  linkedin: "https://linkedin.com/in/andrawpt",
  instagram: "https://instagram.com/andrawpz",
  website: "https://andrawpt.com",
};
