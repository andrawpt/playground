export interface ChatSource {
  label: string;
  href?: string;
}

export interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  content: string;
  source?: ChatSource;
  latencyMs?: number;
  animate?: boolean;
}

export const SUGGESTED_PROMPTS = [
  "Featured GitHub projects",
  "Software & AI stack",
  "Background at ITS",
  "Contact & collaborations",
];

export const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Ask anything about Andra's repositories, Software & AI Engineering stack, or research at ITS.",
};

export function getAssistantReply(rawInput: string): {
  content: string;
  source: ChatSource;
} {
  const q = rawInput.toLowerCase().trim();

  if (/(aissistant|rag|vector|citation)/.test(q)) {
    return {
      content:
        "AIssistant is a domain-specific RAG knowledge assistant built with Python, LangChain, FastAPI, and vector search for grounded, citation-backed document querying.",
      source: {
        label: "andrawpt/aissistant",
        href: "https://github.com/andrawpt/aissistant",
      },
    };
  }

  if (/(resumetrics|resume|cv|ats|parser)/.test(q)) {
    return {
      content:
        "ResuMetrics parses PDF and DOCX resumes into Pydantic-validated JSON schemas and benchmarks skill alignment against role criteria for actionable ATS feedback.",
      source: {
        label: "andrawpt/resumetrics",
        href: "https://github.com/andrawpt/resumetrics",
      },
    };
  }

  if (/(playground|sandbox|groq)/.test(q)) {
    return {
      content:
        "Playground Web is the full-stack AI sandbox behind this site, built with React 19, TypeScript, FastAPI, and Groq for CV screening, document RAG, and live assistant chat.",
      source: {
        label: "andrawpt/playground-web",
        href: "https://github.com/andrawpt/playground-web",
      },
    };
  }

  if (/(project|proyek|repo|github|portfolio|karya|buat apa|featured)/.test(q)) {
    return {
      content:
        "Featured repositories on GitHub: AIssistant (RAG knowledge engine), ResuMetrics (structured CV parser & ATS scorer), Portfolio (React 19 + TypeScript + Tailwind CSS), and Playground Web (FastAPI + Groq live AI sandboxes).",
      source: {
        label: "github.com/andrawpt",
        href: "https://github.com/andrawpt",
      },
    };
  }

  if (/(stack|skill|tech|bahasa|framework|tool|kemampuan|fokus)/.test(q)) {
    return {
      content:
        "Software Engineering: TypeScript, React, Tailwind CSS, FastAPI, PostgreSQL, Docker. AI Engineering: Python, LangChain, LangGraph, pgvector, Pydantic, PyTorch, and Scikit-learn.",
      source: {
        label: "#focus",
        href: "#focus",
      },
    };
  }

  if (/(kuliah|its|gpa|ipk|edu|universit|kampus|sertif|dicoding|background)/.test(q)) {
    return {
      content:
        "Informatics Engineering undergraduate at ITS Surabaya (GPA 3.74 / 4.00), Research Assistant at IIM Lab ITS, and Dicoding × Accenture ML Specialization scholar with 7 certifications.",
      source: {
        label: "#experience",
        href: "#experience",
      },
    };
  }

  if (/(exp|pengalaman|riset|research|lab|organisasi|hmtc|aiesec|musik|schematics)/.test(q)) {
    return {
      content:
        "Research Assistant at Information Intelligent Management Lab (ITS) working on LangGraph agentic AI & RAG, alongside leadership roles at UKM Musik ITS, HMTC ITS, Schematics ITS, and AIESEC.",
      source: {
        label: "#experience",
        href: "#experience",
      },
    };
  }

  if (/(contact|kontak|email|hubungi|hire|intern|magang|collab|linkedin)/.test(q)) {
    return {
      content:
        "Reach Andra directly at andrawpt@gmail.com or via LinkedIn (in/andrawpt). Open to Software Engineering and AI Engineering internships, research, and collaborations.",
      source: {
        label: "andrawpt@gmail.com",
        href: "mailto:andrawpt@gmail.com",
      },
    };
  }

  if (/(hi|hello|halo|hai|hey|siapa|who)/.test(q)) {
    return {
      content:
        "Kadek Andra Wikanjaya Putra (andrawpt) is an ITS Informatics student focused on Software Engineering and AI Engineering — building full-stack web apps, RAG workflows, and LLM pipelines.",
      source: {
        label: "github.com/andrawpt",
        href: "https://github.com/andrawpt",
      },
    };
  }

  return {
    content:
      "Try asking about AIssistant, ResuMetrics, his Software & AI Engineering stack, his research at ITS, or how to get in touch.",
    source: {
      label: "#projects",
      href: "#projects",
    },
  };
}
