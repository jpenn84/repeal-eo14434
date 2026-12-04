(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.RepealEO14434 = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // Match "a Super Intelligence" -> "an Artificial Intelligence" while preserving case.
  const ARTICLE_SUPER_INTELLIGENCE_RE =
    /\b([Aa])([\s\u00A0]+)(super)([\s\u00A0]+)(intelligence)\b/gi;

  // Match "Super Intelligence" (with any whitespace/NBSP) while preserving case.
  const SUPER_INTELLIGENCE_RE = /\b(super)([\s\u00A0]+)(intelligence)\b/gi;

  // Match standalone uppercase "SI".
  const SI_RE = /\bSI\b/g;

  // Narrow guards to avoid altering International System of Units (SI) references (e.g., on NIST.gov).
  const SI_METRIC_AFTER_RE =
    /^[\s\u00A0]+(?:units?|base[\s\u00A0]+units?|derived[\s\u00A0]+units?|prefix(?:es)?|brochure)\b/i;
  const SI_METRIC_BEFORE_RE =
    /(?:System of Units|Syst[eè]me International)[\s\u00A0]*\([\s\u00A0]*$/i;

  function applyCasePattern(source, target) {
    if (source === source.toUpperCase()) {
      return target.toUpperCase();
    }
    if (source === source.toLowerCase()) {
      return target.toLowerCase();
    }
    if (
      source[0] === source[0].toUpperCase() &&
      source.slice(1) === source.slice(1).toLowerCase()
    ) {
      return target[0].toUpperCase() + target.slice(1).toLowerCase();
    }
    return target;
  }

  function replaceSuperIntelligenceWords(superWord, space, intelligenceWord) {
    const artificial = applyCasePattern(superWord, "Artificial");
    const intelligence = applyCasePattern(intelligenceWord, "Intelligence");
    return artificial + space + intelligence;
  }

  function isMetricSIReference(fullText, offset, matchLength) {
    const before = fullText.slice(Math.max(0, offset - 40), offset);
    if (SI_METRIC_BEFORE_RE.test(before)) {
      return true;
    }
    const after = fullText.slice(offset + matchLength, offset + matchLength + 30);
    if (SI_METRIC_AFTER_RE.test(after)) {
      return true;
    }
    return false;
  }

  function replaceTextWithCount(input) {
    if (typeof input !== "string" || input.length === 0) {
      return { text: input, count: 0 };
    }

    // Fast path: skip regex work if neither phrase nor "SI" can possibly appear.
    if (!input.includes("SI") && !/super/i.test(input)) {
      return { text: input, count: 0 };
    }

    let count = 0;

    let text = input.replace(
      ARTICLE_SUPER_INTELLIGENCE_RE,
      function (_match, article, space1, superWord, space2, intelligenceWord) {
        count += 1;
        const isAllCaps =
          article === "A" &&
          superWord === superWord.toUpperCase() &&
          intelligenceWord === intelligenceWord.toUpperCase();
        const newArticle = isAllCaps ? "AN" : article === "A" ? "An" : "an";
        return (
          newArticle +
          space1 +
          replaceSuperIntelligenceWords(superWord, space2, intelligenceWord)
        );
      }
    );

    text = text.replace(
      SUPER_INTELLIGENCE_RE,
      function (_match, superWord, space, intelligenceWord) {
        count += 1;
        return replaceSuperIntelligenceWords(superWord, space, intelligenceWord);
      }
    );

    text = text.replace(SI_RE, function (match, offset, fullText) {
      if (isMetricSIReference(fullText, offset, match.length)) {
        return match;
      }
      count += 1;
      return "AI";
    });

    return { text, count };
  }

  function replaceText(input) {
    return replaceTextWithCount(input).text;
  }

  function isGovHostname(hostname) {
    if (typeof hostname !== "string") {
      return false;
    }
    const normalized = hostname.trim().toLowerCase().replace(/\.$/, "");
    return normalized === "gov" || normalized.endsWith(".gov");
  }

  return {
    replaceText,
    replaceTextWithCount,
    isGovHostname,
  };
});
