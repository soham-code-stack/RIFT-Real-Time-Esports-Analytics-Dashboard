import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";

const LABELS = {
  dashboard: "Dashboard",
  login: "Log in",
  register: "Create account",
};

export default function Breadcrumbs() {
  const location = useLocation();
  const segments = location.pathname.split("/").filter(Boolean);

  if (segments.length === 0) return null; // no breadcrumb on the landing page itself

  return (
    <nav aria-label="Breadcrumb" className="max-w-7xl mx-auto px-6 pt-4">
      <ol className="flex items-center gap-1.5 text-sm text-ink-muted">
        <li className="flex items-center gap-1.5">
          <Link to="/" className="flex items-center gap-1 hover:text-ink transition-colors">
            <Home size={14} />
            Home
          </Link>
        </li>
        {segments.map((segment, i) => {
          const path = "/" + segments.slice(0, i + 1).join("/");
          const isLast = i === segments.length - 1;
          const label = LABELS[segment] || segment;
          return (
            <li key={path} className="flex items-center gap-1.5">
              <ChevronRight size={14} className="text-ink-muted/50" />
              {isLast ? (
                <span className="text-ink font-medium capitalize">{label}</span>
              ) : (
                <Link to={path} className="capitalize hover:text-ink transition-colors">
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
