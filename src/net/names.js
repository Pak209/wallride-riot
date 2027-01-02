// What somebody may be called where others can read it.
export const cleanName = (s) =>
  String(s ?? "")
    .replace(/[^\p{L}\p{N} _.!-]/gu, "")
    .trim()
    .slice(0, 14) || "Skater";
