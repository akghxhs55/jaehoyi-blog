/** Maps the language names Notion uses to the ids Prism expects. */
const LANGUAGE_ALIASES: Record<string, string> = {
  // C family
  "c#": "csharp",
  cs: "csharp",
  "f#": "fsharp",
  fs: "fsharp",
  "c++": "cpp",
  cplusplus: "cpp",
  "obj-c": "objectivec",
  "objective-c": "objectivec",
  objc: "objectivec",
  // Web
  html: "markup",
  xhtml: "markup",
  xml: "markup",
  svg: "markup",
  mathml: "markup",
  js: "javascript",
  ts: "typescript",
  // Shells
  shell: "bash",
  sh: "bash",
  zsh: "bash",
  console: "bash",
  pwsh: "powershell",
  ps: "powershell",
  ps1: "powershell",
  // Others
  py: "python",
  rb: "ruby",
  yml: "yaml",
  md: "markdown",
  golang: "go",
  dockerfile: "docker",
}

export const toPrismLanguage = (language: string) => {
  const name = language.toLowerCase().trim()
  const compactName = name.replace(/[^a-z0-9]+/g, "")

  return (
    LANGUAGE_ALIASES[name] ??
    LANGUAGE_ALIASES[compactName] ??
    name.replace(/[^a-z0-9]+/g, "-")
  )
}
