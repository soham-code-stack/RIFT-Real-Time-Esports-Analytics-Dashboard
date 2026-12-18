// Pure functions that turn a player's raw match history into two derived
// insights that no stat tracker we looked at (op.gg, Tracker.gg) offers:
//
// 1. Form Index — a single 0-100 number blending recency-weighted win rate
//    and K/D, so a player can see "am I hot or cold right now" at a glance,
//    independent of which game each match was in.
//
// 2. Tilt Detection — compares performance on matches that immediately
//    follow 2+ consecutive losses against baseline performance, to surface
//    a real behavioral pattern ("you play worse right after a losing
//    streak") rather than just displaying raw stats.
//
// Both are intentionally simple, explainable formulas — no ML, no black
// box — so every number on the dashboard can be justified in one sentence.

const MIN_MATCHES_FOR_FORM_INDEX = 3;
const MIN_SAMPLES_FOR_TILT = 3; // need at least this many matches in EACH bucket to compare
const RECENCY_DECAY = 0.85; // each match back in time counts ~15% less
const KD_REFERENCE = 2.0; // a K/D of 2.0 maps to a perfect 100 on the K/D sub-score
const FORM_TREND_THRESHOLD = 5; // point difference to call it "up"/"down" vs "flat"

function computeKD(match) {
  return match.deaths === 0 ? match.kills : match.kills / match.deaths;
}

/**
 * @param {Array} matches - chronological (oldest first) array of
 *   { result, kills, deaths, playedAt }
 */
function computeFormIndex(matches) {
  if (matches.length < MIN_MATCHES_FOR_FORM_INDEX) {
    return { available: false, reason: `Log at least ${MIN_MATCHES_FOR_FORM_INDEX} matches to unlock this.` };
  }

  // Most recent matches first, weighted so recent form matters more.
  const recent = [...matches].sort((a, b) => new Date(b.playedAt) - new Date(a.playedAt));

  function scoreFor(subset) {
    let weightedWinSum = 0;
    let weightedKDSum = 0;
    let totalWeight = 0;

    subset.forEach((m, i) => {
      const weight = Math.pow(RECENCY_DECAY, i);
      weightedWinSum += weight * (m.result === "win" ? 1 : 0);
      weightedKDSum += weight * computeKD(m);
      totalWeight += weight;
    });

    const winRateScore = (weightedWinSum / totalWeight) * 100;
    const kdScore = Math.min(100, (weightedKDSum / totalWeight / KD_REFERENCE) * 100);
    return Math.round(0.5 * winRateScore + 0.5 * kdScore);
  }

  const score = scoreFor(recent);

  // Trend: compare the most recent half against the prior half, when
  // there's enough data to make that comparison meaningful.
  let trend = "flat";
  if (recent.length >= 6) {
    const half = Math.floor(recent.length / 2);
    const newerScore = scoreFor(recent.slice(0, half));
    const olderScore = scoreFor(recent.slice(half));
    const diff = newerScore - olderScore;
    if (diff > FORM_TREND_THRESHOLD) trend = "up";
    else if (diff < -FORM_TREND_THRESHOLD) trend = "down";
  }

  return { available: true, score, trend, matchesConsidered: recent.length };
}

/**
 * @param {Array} matches - chronological (oldest first) array of
 *   { result, kills, deaths, playedAt }
 */
function computeTiltDetection(matches) {
  if (matches.length < MIN_SAMPLES_FOR_TILT * 2) {
    return {
      available: false,
      reason: `Log a few more matches — need at least ${MIN_SAMPLES_FOR_TILT} after a 2-loss streak and ${MIN_SAMPLES_FOR_TILT} baseline matches to compare.`,
    };
  }

  const afterLosses = [];
  const baseline = [];

  for (let i = 0; i < matches.length; i++) {
    const precededByTwoLosses =
      i >= 2 && matches[i - 1].result === "loss" && matches[i - 2].result === "loss";
    (precededByTwoLosses ? afterLosses : baseline).push(matches[i]);
  }

  if (afterLosses.length < MIN_SAMPLES_FOR_TILT || baseline.length < MIN_SAMPLES_FOR_TILT) {
    return {
      available: false,
      reason: `Not enough matches played right after a 2-loss streak yet (${afterLosses.length} so far) to draw a reliable comparison.`,
    };
  }

  function avgKD(subset) {
    return subset.reduce((sum, m) => sum + computeKD(m), 0) / subset.length;
  }
  function winRate(subset) {
    return (subset.filter((m) => m.result === "win").length / subset.length) * 100;
  }

  const baselineKD = avgKD(baseline);
  const afterLossesKD = avgKD(afterLosses);
  const baselineWinRate = winRate(baseline);
  const afterLossesWinRate = winRate(afterLosses);

  const kdDeltaPct = baselineKD === 0 ? 0 : Number((((afterLossesKD - baselineKD) / baselineKD) * 100).toFixed(1));
  const winRateDeltaPts = Number((afterLossesWinRate - baselineWinRate).toFixed(1));

  return {
    available: true,
    sampleSize: afterLosses.length,
    baselineKD: Number(baselineKD.toFixed(2)),
    afterLossesKD: Number(afterLossesKD.toFixed(2)),
    kdDeltaPct,
    baselineWinRate: Number(baselineWinRate.toFixed(1)),
    afterLossesWinRate: Number(afterLossesWinRate.toFixed(1)),
    winRateDeltaPts,
    // A simple, honest read: only call it "tilting" if BOTH K/D and win
    // rate drop after a losing streak — a drop in just one metric is too
    // weak a signal to call out.
    isTilting: kdDeltaPct < -10 && winRateDeltaPts < -5,
  };
}

module.exports = { computeFormIndex, computeTiltDetection, generateAutoInsights, computeWhatIfSimulator, answerQuestion };

// ---------------------------------------------------------------------------
// Auto Insights — a short feed of plain-language observations mined from the
// player's own match history. Each one is a simple, checkable comparison
// (never an ML prediction) so it can always be explained in one sentence.
// ---------------------------------------------------------------------------

const MIN_MATCHES_FOR_AUTO_INSIGHTS = 5;

function winRateOf(subset) {
  if (subset.length === 0) return null;
  return (subset.filter((m) => m.result === "win").length / subset.length) * 100;
}

function avgKDOf(subset) {
  if (subset.length === 0) return null;
  return subset.reduce((sum, m) => sum + computeKD(m), 0) / subset.length;
}

function generateAutoInsights(matches) {
  if (matches.length < MIN_MATCHES_FOR_AUTO_INSIGHTS) {
    return {
      available: false,
      reason: `Log at least ${MIN_MATCHES_FOR_AUTO_INSIGHTS} matches to unlock auto insights.`,
    };
  }

  const insights = [];

  // 1. Tilt-style K/D drop (reuses the same comparison as Tilt Detection,
  // phrased as a headline number rather than a full breakdown).
  const tilt = computeTiltDetection(matches);
  if (tilt.available) {
    const kdDrop = Number((tilt.baselineKD - tilt.afterLossesKD).toFixed(2));
    if (kdDrop > 0.1) {
      insights.push({
        id: "tilt-kd",
        icon: "trending-down",
        text: `Your K/D drops by ${kdDrop} right after a 2-loss streak (${tilt.afterLossesKD} vs your usual ${tilt.baselineKD}).`,
      });
    }
  }

  // 2. Late-night performance (00:00–04:59 local time the match was logged at).
  const lateNight = matches.filter((m) => {
    const hour = new Date(m.playedAt).getHours();
    return hour >= 0 && hour < 5;
  });
  const notLateNight = matches.filter((m) => {
    const hour = new Date(m.playedAt).getHours();
    return !(hour >= 0 && hour < 5);
  });
  if (lateNight.length >= 3 && notLateNight.length >= 3) {
    const lateWinRate = winRateOf(lateNight);
    const normalWinRate = winRateOf(notLateNight);
    if (normalWinRate - lateWinRate > 15) {
      insights.push({
        id: "late-night",
        icon: "moon",
        text: `You lose more between midnight and 5am — ${Math.round(100 - lateWinRate)}% loss rate late at night vs ${Math.round(100 - normalWinRate)}% otherwise.`,
      });
    }
  }

  // 3. Weekday vs weekend split.
  const weekend = matches.filter((m) => [0, 6].includes(new Date(m.playedAt).getDay()));
  const weekday = matches.filter((m) => ![0, 6].includes(new Date(m.playedAt).getDay()));
  if (weekend.length >= 3 && weekday.length >= 3) {
    const weekendWinRate = winRateOf(weekend);
    const weekdayWinRate = winRateOf(weekday);
    const diff = weekendWinRate - weekdayWinRate;
    if (Math.abs(diff) > 15) {
      insights.push({
        id: "weekend-split",
        icon: "calendar",
        text: `You win ${Math.round(Math.abs(diff))} percentage points more on ${diff > 0 ? "weekends" : "weekdays"} than ${diff > 0 ? "weekdays" : "weekends"}.`,
      });
    }
  }

  // 4. Best-performing game (only worth mentioning if they play more than one).
  const gameGroups = {};
  matches.forEach((m) => {
    if (!gameGroups[m.game]) gameGroups[m.game] = [];
    gameGroups[m.game].push(m);
  });
  const gamesPlayed = Object.keys(gameGroups);
  if (gamesPlayed.length >= 2) {
    const ranked = gamesPlayed
      .map((game) => ({ game, matches: gameGroups[game], winRate: winRateOf(gameGroups[game]) }))
      .filter((g) => g.matches.length >= 3)
      .sort((a, b) => b.winRate - a.winRate);
    if (ranked.length >= 2) {
      const best = ranked[0];
      insights.push({
        id: "best-game",
        icon: "trophy",
        text: `Your best game is ${best.game} — ${Math.round(best.winRate)}% win rate across ${best.matches.length} matches.`,
      });
    }
  }

  // 5. Longest win streak on record.
  let longestStreak = 0;
  let currentStreak = 0;
  matches.forEach((m) => {
    currentStreak = m.result === "win" ? currentStreak + 1 : 0;
    longestStreak = Math.max(longestStreak, currentStreak);
  });
  if (longestStreak >= 3) {
    insights.push({
      id: "win-streak",
      icon: "flame",
      text: `Your longest win streak so far is ${longestStreak} matches in a row.`,
    });
  }

  return { available: true, insights };
}

// ---------------------------------------------------------------------------
// What-If Simulator — replays match history under a simple house rule
// ("stop playing for the day after N losses in a row") and compares the
// resulting win rate against what actually happened. Sessions are grouped
// by calendar day of `playedAt` since we don't track explicit session
// boundaries.
// ---------------------------------------------------------------------------

const MIN_MATCHES_FOR_WHAT_IF = 5;

function dayKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function computeWhatIfSimulator(matches, stopAfterLosses = 2) {
  if (matches.length < MIN_MATCHES_FOR_WHAT_IF) {
    return {
      available: false,
      reason: `Log at least ${MIN_MATCHES_FOR_WHAT_IF} matches to unlock the What-If Simulator.`,
    };
  }

  // Group into calendar-day "sessions", each already chronological since
  // the input array is sorted oldest-first.
  const sessions = {};
  matches.forEach((m) => {
    const key = dayKey(m.playedAt);
    if (!sessions[key]) sessions[key] = [];
    sessions[key].push(m);
  });

  const keptMatches = [];
  let skippedCount = 0;

  Object.values(sessions).forEach((sessionMatches) => {
    let consecutiveLosses = 0;
    let stopped = false;
    sessionMatches.forEach((m) => {
      if (stopped) {
        skippedCount++;
        return;
      }
      keptMatches.push(m);
      consecutiveLosses = m.result === "loss" ? consecutiveLosses + 1 : 0;
      if (consecutiveLosses >= stopAfterLosses) stopped = true;
    });
  });

  const actualWinRate = Number(winRateOf(matches).toFixed(1));
  const simulatedWinRate = keptMatches.length ? Number(winRateOf(keptMatches).toFixed(1)) : actualWinRate;

  return {
    available: true,
    stopAfterLosses,
    actualWinRate,
    simulatedWinRate,
    matchesSkipped: skippedCount,
    matchesConsidered: matches.length,
  };
}

// ---------------------------------------------------------------------------
// Canned "ask a question about your data" answers. Not free-form NLP — a
// fixed set of questions, each backed by a real computation over the
// player's own matches, so answers are always exact rather than guessed.
// ---------------------------------------------------------------------------

const QUESTIONS = {
  "best-game": {
    question: "What's my best game?",
    answer(matches) {
      const groups = {};
      matches.forEach((m) => {
        (groups[m.game] ||= []).push(m);
      });
      const ranked = Object.entries(groups)
        .filter(([, ms]) => ms.length >= 2)
        .map(([game, ms]) => ({ game, winRate: winRateOf(ms), count: ms.length }))
        .sort((a, b) => b.winRate - a.winRate);
      if (!ranked.length) return "Log at least 2 matches in a couple of different games to compare.";
      const top = ranked[0];
      return `${top.game}, with a ${Math.round(top.winRate)}% win rate across ${top.count} matches.`;
    },
  },
  "longest-win-streak": {
    question: "What's my longest win streak?",
    answer(matches) {
      let longest = 0;
      let current = 0;
      matches.forEach((m) => {
        current = m.result === "win" ? current + 1 : 0;
        longest = Math.max(longest, current);
      });
      return `${longest} match${longest === 1 ? "" : "es"} in a row.`;
    },
  },
  "weekend-vs-weekday": {
    question: "Do I play better on weekends?",
    answer(matches) {
      const weekend = matches.filter((m) => [0, 6].includes(new Date(m.playedAt).getDay()));
      const weekday = matches.filter((m) => ![0, 6].includes(new Date(m.playedAt).getDay()));
      if (weekend.length < 2 || weekday.length < 2) {
        return "Not enough matches on both weekends and weekdays yet to compare.";
      }
      const weekendWR = winRateOf(weekend);
      const weekdayWR = winRateOf(weekday);
      const better = weekendWR >= weekdayWR ? "weekends" : "weekdays";
      return `Yes — you win more on ${better} (${Math.round(Math.max(weekendWR, weekdayWR))}% vs ${Math.round(Math.min(weekendWR, weekdayWR))}%).`;
    },
  },
  "overall-kd": {
    question: "What's my overall K/D?",
    answer(matches) {
      const kd = avgKDOf(matches);
      return kd === null ? "Log a match first." : `${kd.toFixed(2)} average across ${matches.length} matches.`;
    },
  },
};

function answerQuestion(questionId, matches) {
  const entry = QUESTIONS[questionId];
  if (!entry) return { error: "Unknown question." };
  return { question: entry.question, answer: entry.answer(matches) };
}

module.exports.QUESTIONS = QUESTIONS;
