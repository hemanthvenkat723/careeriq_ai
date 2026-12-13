"""Shared skill taxonomy, normalization helpers, and career role knowledge base."""

from dataclasses import dataclass
import re
from typing import Dict, List


@dataclass(frozen=True)
class RoleProfile:
    """Structured competency profile for a student/entry-level career path."""

    id: str
    title: str
    category: str
    description: str
    core_skills: tuple[str, ...]
    supporting_skills: tuple[str, ...]
    keywords: tuple[str, ...]
    sample_projects: tuple[str, ...]


# Canonical skill name -> tuple of case-insensitive match aliases
SKILL_TAXONOMY: Dict[str, tuple[str, ...]] = {
    "Python": ("python", "py"),
    "JavaScript": ("javascript", "js", "ecmascript"),
    "TypeScript": ("typescript", "ts"),
    "Java": ("java",),
    "C++": ("c++", "cpp"),
    "C": ("c programming",),
    "C#": ("c#", "csharp"),
    "Go": ("golang", "go programming"),
    "SQL": ("sql", "structured query language"),
    "HTML": ("html", "html5"),
    "CSS": ("css", "css3"),
    "React": ("react", "react.js", "reactjs"),
    "Next.js": ("next.js", "nextjs"),
    "Vue.js": ("vue", "vue.js", "vuejs"),
    "Angular": ("angular",),
    "Tailwind CSS": ("tailwind", "tailwind css", "tailwindcss"),
    "Node.js": ("node.js", "nodejs", "node"),
    "Express.js": ("express", "express.js", "expressjs"),
    "FastAPI": ("fastapi",),
    "Django": ("django",),
    "Flask": ("flask",),
    "Spring Boot": ("spring boot", "springboot"),
    "REST APIs": ("rest api", "rest apis", "restful", "rest"),
    "GraphQL": ("graphql",),
    "PostgreSQL": ("postgresql", "postgres"),
    "MySQL": ("mysql",),
    "SQLite": ("sqlite", "sqlite3"),
    "MongoDB": ("mongodb", "mongo"),
    "Redis": ("redis",),
    "Pandas": ("pandas",),
    "NumPy": ("numpy",),
    "Scikit-learn": ("scikit-learn", "sklearn", "scikit learn"),
    "PyTorch": ("pytorch", "torch"),
    "TensorFlow": ("tensorflow", "tf"),
    "NLP": ("nlp", "natural language processing", "spacy", "nltk", "transformers"),
    "Machine Learning": ("machine learning", "ml", "supervised learning", "unsupervised learning"),
    "Deep Learning": ("deep learning", "neural networks", "cnn", "rnn", "llm"),
    "Data Visualization": ("matplotlib", "seaborn", "plotly", "tableau", "power bi", "data visualization"),
    "Statistics": ("statistics", "statistical analysis", "probability", "hypothesis testing", "a/b testing"),
    "Docker": ("docker", "containers", "containerization"),
    "Kubernetes": ("kubernetes", "k8s"),
    "AWS": ("aws", "amazon web services", "ec2", "s3", "lambda"),
    "Azure": ("azure", "microsoft azure"),
    "GCP": ("gcp", "google cloud", "google cloud platform"),
    "Linux": ("linux", "ubuntu", "bash", "shell scripting"),
    "CI/CD": ("ci/cd", "github actions", "jenkins", "gitlab ci"),
    "Terraform": ("terraform", "iac", "infrastructure as code"),
    "Git": ("git", "github", "gitlab", "version control"),
    "Unit Testing": ("pytest", "jest", "junit", "unit testing", "testing"),
    "System Design": ("system design", "microservices", "distributed systems"),
    "Data Structures & Algorithms": ("data structures", "algorithms", "dsa", "leetcode"),
    "Cybersecurity": ("cybersecurity", "network security", "owasp", "penetration testing", "siem"),
    "Networking": ("tcp/ip", "networking", "dns", "http", "wireshark"),
    "Agile / Scrum": ("agile", "scrum", "jira", "sprint"),
    "Communication": ("communication", "presentation", "technical writing", "documentation"),
    "Product Thinking": ("product management", "user research", "wireframing", "roadmap"),
    "Figma": ("figma", "ui/ux", "prototyping"),
}

CAREER_ROLES: tuple[RoleProfile, ...] = (
    RoleProfile(
        id="fullstack-developer",
        title="Full Stack Developer",
        category="Software Engineering",
        description="Builds end-to-end web applications across React/frontend UIs, REST APIs, and relational databases.",
        core_skills=("JavaScript", "TypeScript", "React", "Node.js", "SQL", "REST APIs", "Git"),
        supporting_skills=("Python", "FastAPI", "Tailwind CSS", "PostgreSQL", "Docker", "Unit Testing"),
        keywords=("web application", "frontend", "backend", "api", "responsive", "authentication", "deployment"),
        sample_projects=(
            "Full-stack SaaS task or career platform with JWT auth and REST APIs",
            "Interactive React dashboard backed by FastAPI/Node and PostgreSQL/SQLite",
        ),
    ),
    RoleProfile(
        id="backend-engineer",
        title="Backend Software Engineer",
        category="Software Engineering",
        description="Designs scalable server-side APIs, data models, authentication, and reliable distributed services.",
        core_skills=("Python", "SQL", "REST APIs", "PostgreSQL", "Git", "Unit Testing", "Docker"),
        supporting_skills=("FastAPI", "Django", "Node.js", "Redis", "System Design", "CI/CD", "Linux"),
        keywords=("api", "database", "latency", "authentication", "microservices", "caching", "orm"),
        sample_projects=(
            "High-throughput REST API with caching, rate limiting, and automated test suite",
            "Containerized backend service with CI/CD pipeline and schema migrations",
        ),
    ),
    RoleProfile(
        id="frontend-developer",
        title="Frontend Engineer",
        category="Software Engineering",
        description="Crafts accessible, responsive, high-performance web interfaces and client-side state architectures.",
        core_skills=("JavaScript", "TypeScript", "React", "HTML", "CSS", "Tailwind CSS", "Git"),
        supporting_skills=("Next.js", "REST APIs", "Unit Testing", "Figma", "CI/CD"),
        keywords=("ui", "ux", "accessibility", "component", "responsive", "state management", "vite"),
        sample_projects=(
            "Component library and interactive data visualization dashboard",
            "Accessible multi-step web workflow with client-side validation and testing",
        ),
    ),
    RoleProfile(
        id="data-scientist",
        title="Data Scientist & ML Engineer",
        category="Data & AI",
        description="Transforms raw data into predictive models, NLP pipelines, and measurable business or product insights.",
        core_skills=("Python", "SQL", "Pandas", "NumPy", "Scikit-learn", "Machine Learning", "Statistics"),
        supporting_skills=("NLP", "PyTorch", "TensorFlow", "Data Visualization", "Deep Learning", "FastAPI", "Git"),
        keywords=("modeling", "feature engineering", "classification", "regression", "nlp", "evaluation", "dataset"),
        sample_projects=(
            "End-to-end NLP or tabular ML prediction pipeline served via FastAPI",
            "Exploratory data analysis and A/B test evaluation notebook with clear metrics",
        ),
    ),
    RoleProfile(
        id="ai-engineer",
        title="AI Application Engineer",
        category="Data & AI",
        description="Integrates LLMs, NLP pipelines, vector/structured retrieval, and evaluation harnesses into production apps.",
        core_skills=("Python", "REST APIs", "NLP", "Machine Learning", "FastAPI", "Git", "SQL"),
        supporting_skills=("Deep Learning", "PyTorch", "Scikit-learn", "React", "Docker", "Unit Testing"),
        keywords=("llm", "prompt", "embeddings", "inference", "rag", "evaluation", "fallback"),
        sample_projects=(
            "AI-powered assistant with deterministic fallback, structured outputs, and API integration",
            "Document parsing and semantic matching engine with evaluation tests",
        ),
    ),
    RoleProfile(
        id="cloud-devops-engineer",
        title="Cloud & DevOps Engineer",
        category="Infrastructure",
        description="Automates deployments, container orchestration, cloud infrastructure, and observability.",
        core_skills=("Linux", "Docker", "CI/CD", "Git", "AWS", "Networking", "Python"),
        supporting_skills=("Kubernetes", "Terraform", "Azure", "GCP", "Unit Testing", "System Design"),
        keywords=("deployment", "automation", "pipeline", "monitoring", "cloud", "infrastructure", "container"),
        sample_projects=(
            "Automated CI/CD build, test, and containerized deployment pipeline",
            "Infrastructure-as-code environment with health checks and logging",
        ),
    ),
    RoleProfile(
        id="cybersecurity-analyst",
        title="Cybersecurity Analyst",
        category="Security",
        description="Protects applications, networks, and cloud workloads through vulnerability assessment and secure engineering.",
        core_skills=("Cybersecurity", "Networking", "Linux", "Python", "Git"),
        supporting_skills=("SQL", "AWS", "Docker", "CI/CD", "Communication"),
        keywords=("vulnerability", "threat", "owasp", "audit", "encryption", "authentication", "incident"),
        sample_projects=(
            "Automated web vulnerability scanner or OWASP security audit report",
            "Log monitoring and anomaly alerting lab using Linux and Python",
        ),
    ),
    RoleProfile(
        id="data-product-analyst",
        title="Data & Product Analyst",
        category="Analytics & Product",
        description="Bridges data querying, experimentation, and product thinking to guide product decisions.",
        core_skills=("SQL", "Python", "Pandas", "Statistics", "Data Visualization", "Communication"),
        supporting_skills=("Product Thinking", "Figma", "Agile / Scrum", "Machine Learning"),
        keywords=("metrics", "funnel", "kpi", "dashboard", "experiment", "stakeholder", "cohort"),
        sample_projects=(
            "Interactive KPI analytics dashboard analyzing user retention and conversion funnels",
            "Product teardown backed by SQL cohort analysis and experimentation plan",
        ),
    ),
)

_ALIAS_TO_CANONICAL: Dict[str, str] = {}
for canonical, aliases in SKILL_TAXONOMY.items():
    _ALIAS_TO_CANONICAL[canonical.lower()] = canonical
    for alias in aliases:
        _ALIAS_TO_CANONICAL[alias.lower()] = canonical


def normalize_skill_name(skill: str) -> str:
    """Map known aliases to canonical skill names while preserving clean casing for unknowns."""
    cleaned = " ".join(skill.split())
    if not cleaned:
        return ""
    return _ALIAS_TO_CANONICAL.get(cleaned.lower(), cleaned)


def extract_skills_from_text(text: str) -> List[str]:
    """Extract canonical skills from freeform text using boundary-safe regex matching."""
    if not text:
        return []
    lowered = text.lower()
    found: List[str] = []
    for canonical, aliases in SKILL_TAXONOMY.items():
        patterns = [canonical.lower(), *aliases]
        matched = False
        for term in patterns:
            escaped = re.escape(term)
            # Use custom token boundaries to handle C++, C#, Node.js cleanly
            pattern = rf"(?<![a-z0-9]){escaped}(?![a-z0-9])"
            if re.search(pattern, lowered):
                matched = True
                break
        if matched:
            found.append(canonical)
    return found


def find_role_profile(role_query: str | None) -> RoleProfile | None:
    """Find the best matching RoleProfile by id, title, or fuzzy substring."""
    if not role_query or not role_query.strip():
        return None
    query = role_query.strip().lower()
    for role in CAREER_ROLES:
        if role.id == query or role.title.lower() == query:
            return role
    for role in CAREER_ROLES:
        if query in role.title.lower() or role.title.lower() in query:
            return role
    # Word overlap match for queries like "ML Engineer" or "Software Developer"
    query_tokens = set(re.findall(r"[a-z0-9]+", query))
    best_role: RoleProfile | None = None
    best_overlap = 0
    for role in CAREER_ROLES:
        role_tokens = set(re.findall(r"[a-z0-9]+", role.title.lower()))
        overlap = len(query_tokens & role_tokens)
        if overlap > best_overlap:
            best_overlap = overlap
            best_role = role
    return best_role if best_overlap > 0 else None
