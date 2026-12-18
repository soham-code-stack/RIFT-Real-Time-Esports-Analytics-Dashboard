import { useEffect, useState } from "react";
import { TrendingDown, Moon, Calendar, Trophy, Flame, Sparkles, MessageCircleQuestion } from "lucide-react";
import api from "../api/axios.js";

const ICONS = {
  "trending-down": TrendingDown,
  moon: Moon,
  calendar: Calendar,
  trophy: Trophy,
  flame: Flame,
};

export default function AutoInsights({ autoInsights }) {
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [askingId, setAskingId] = useState(null);

  useEffect(() => {
    api.get("/matches/ask").then(({ data }) => setQuestions(data));
  }, []);

  async function handleAsk(id) {
    setAskingId(id);
    try {
      const { data } = await api.get(`/matches/ask/${id}`);
      setAnswers((prev) => ({ ...prev, [id]: data.answer }));
    } catch {
      setAnswers((prev) => ({ ...prev, [id]: "Could not compute an answer right now." }));
    } finally {
      setAskingId(null);
    }
  }

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2">
        <Sparkles size={18} className="text-cyan" />
        <h3 className="font-display text-lg font-600">Auto Insights</h3>
      </div>
      <p className="text-xs text-ink-muted mt-0.5">
        Plain-language patterns found in your own match history — every line here is a real,
        checkable comparison, not a guess.
      </p>

      {!autoInsights?.available ? (
        <p className="text-sm text-ink-muted mt-4">{autoInsights?.reason}</p>
      ) : autoInsights.insights.length === 0 ? (
        <p className="text-sm text-ink-muted mt-4">No standout patterns yet — keep logging matches.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {autoInsights.insights.map((insight) => {
            const Icon = ICONS[insight.icon] || Sparkles;
            return (
              <li key={insight.id} className="flex items-start gap-3 text-sm">
                <Icon size={16} className="text-cyan mt-0.5 shrink-0" />
                <span>{insight.text}</span>
              </li>
            );
          })}
        </ul>
      )}

      {questions.length > 0 && (
        <div className="mt-5 pt-4 border-t border-line">
          <div className="flex items-center gap-2 mb-2.5">
            <MessageCircleQuestion size={16} className="text-ink-muted" />
            <p className="text-xs uppercase tracking-wide text-ink-muted">Ask your data</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {questions.map((q) => (
              <button
                key={q.id}
                onClick={() => handleAsk(q.id)}
                disabled={askingId === q.id}
                className="focus-ring text-xs px-3 py-1.5 rounded-full border border-line hover:border-cyan/50 hover:text-cyan transition-colors disabled:opacity-50"
              >
                {q.question}
              </button>
            ))}
          </div>
          <div className="mt-3 space-y-1.5">
            {Object.entries(answers).map(([id, answer]) => {
              const q = questions.find((item) => item.id === id);
              return (
                <p key={id} className="text-sm">
                  <span className="text-ink-muted">{q?.question}</span>{" "}
                  <span className="font-medium">{answer}</span>
                </p>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
