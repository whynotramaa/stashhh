const bannedPhrases = [
  "idiot",
  "stupid",
  "hate you",
  "kill",
  "terror",
  "bomb",
  "violent",
  "nsfw",
  "sex",
  "nude",
  "racist",
  "harass",
  "spam",
];

export type ModerationSeverity = "low" | "medium" | "high";

export interface ModerationReport {
  flagged: boolean;
  reasons: string[];
  severity: ModerationSeverity;
  confidence: number;
}

export function moderateContent(input: string): ModerationReport {
  const content = input.toLowerCase();
  const reasons = new Set<string>();

  for (const phrase of bannedPhrases) {
    if (content.includes(phrase)) {
      reasons.add(`Contains phrase: "${phrase}"`);
    }
  }

  const uppercaseCharacters = input.replace(/[^A-Z]/g, "");
  if (uppercaseCharacters.length > 25) {
    reasons.add("Excessive uppercase usage detected");
  }

  if (/http\S+/i.test(input)) {
    reasons.add("Contains unsolicited links");
  }

  const wordCount = input.trim().split(/\s+/).length;
  if (wordCount <= 2) {
    reasons.add("Content too short / possible spam");
  }

  let severity: ModerationSeverity = "low";
  if (reasons.size >= 3) {
    severity = "high";
  } else if (reasons.size === 2) {
    severity = "medium";
  }

  return {
    flagged: reasons.size > 0,
    reasons: Array.from(reasons),
    severity,
    confidence: reasons.size === 0 ? 0 : Math.min(0.4 + reasons.size * 0.2, 0.95),
  };
}
