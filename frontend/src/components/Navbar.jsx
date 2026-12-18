import { Link, useNavigate } from "react-router-dom";
import { Zap, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-20 glass border-b border-line">
      <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
        <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2">
          <Zap size={20} className="text-cyan" fill="currentColor" strokeWidth={0} />
          <span className="font-display text-2xl font-700 tracking-wide text-ink">
            RIFT<span className="text-cyan">.</span>
          </span>
        </Link>

        {user ? (
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-sm text-ink-muted">
              <span
                className="w-7 h-7 rounded-full grid place-items-center text-xs font-semibold text-void"
                style={{ background: user.avatarColor || "#7B7FFF" }}
              >
                {user.username?.[0]?.toUpperCase()}
              </span>
              <span>{user.gamerTag || user.username}</span>
            </div>
            <button
              onClick={handleLogout}
              className="focus-ring flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-md border border-line text-ink-muted hover:text-ink hover:border-cyan/50 transition-colors"
            >
              <LogOut size={14} />
              Log out
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="focus-ring text-sm px-3 py-1.5 rounded-md text-ink-muted hover:text-ink transition-colors"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="focus-ring text-sm px-4 py-1.5 rounded-md bg-cyan text-void font-semibold hover:brightness-110 transition"
            >
              Get started
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
