/**
 * Neutral Shiki theme for the Obsidian identity.
 *
 * Values resolve to Obsidian tokens only: well background, foreground text,
 * faint comments, muted strings, accent inserted, danger deleted/invalid.
 */
export const terminalShikiTheme = {
  name: "obsidian",
  type: "dark" as const,
  colors: {
    "editor.background": "#050607",
    "editor.foreground": "#dfe4ea",
  },
  settings: [
    {
      settings: { foreground: "#dfe4ea" },
    },
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "#7e8896" },
    },
    {
      scope: ["string", "constant.other.symbol", "markup.inline.raw"],
      settings: { foreground: "#a0aab6" },
    },
    {
      scope: ["keyword", "storage", "entity.name.tag", "support.type"],
      settings: { foreground: "#f4f6f8", fontStyle: "bold" },
    },
    {
      scope: ["constant.numeric", "constant.language", "variable.other"],
      settings: { foreground: "#dfe4ea" },
    },
    {
      scope: ["entity.name.function", "support.function", "entity.name.type"],
      settings: { foreground: "#dfe4ea" },
    },
    {
      scope: ["invalid", "invalid.illegal", "message.error"],
      settings: { foreground: "#e56464" },
    },
    {
      scope: ["markup.inserted"],
      settings: { foreground: "#3ee082" },
    },
    {
      scope: ["markup.deleted"],
      settings: { foreground: "#e56464" },
    },
  ],
};
