// Builds the dark, black, eye comfort and light themes from palette.json, packages them, and installs them in VS Code.
// Run: node build_and_install.mjs   then reload the VS Code window.
import { copyFileSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const project_folder = dirname(fileURLToPath(import.meta.url));
const palette = JSON.parse(readFileSync(join(project_folder, "palette.json"), "utf8"));
const theme_name = palette.theme_name;
if (!/^[\w -]+$/.test(theme_name)) throw new Error("theme_name may only use letters, numbers, spaces, - and _");

// Takes a mode ("dark", "light" or "eye_comfort"); returns the palette for that mode, stopping on any invalid hex color.
function read_mode_colors(mode) {
  const colors = Object.fromEntries(Object.entries(palette.colors).map(([component, values]) => {
    if (!/^#[0-9a-fA-F]{6}$/.test(values[mode])) throw new Error(`${component}.${mode} must look like #a1b2c3`);
    return [component, values[mode]];
  }));
  // Saved palettes from before these components existed fall back to the colors they used then.
  return {
    muted_text: colors.comments, accent: colors.strings, interface_blue: colors.functions, interface_magenta: colors.decorators, self_name: colors.keywords,
    bracket_1: colors.punctuation, bracket_2: colors.functions, bracket_3: colors.decorators, ...colors,
  };
}

// Takes one mode's palette; returns the colors that make the left panel look like part of the editor.
// The "modern" keys cover VS Code's newer layout with floating panels.
function make_blended_left_panel_colors(c) {
  const blended_keys = [
    "sideBar.background", "sideBar.border", "sideBarSectionHeader.background", "activityBar.background", "activityBar.border",
    "modernSideBar.background", "modernSideBar.border", "modernActivityBar.background", "modernActivityBar.border",
    "modernUI.shellBackground", "modernUI.inactiveShellBackground",
  ];
  return { ...Object.fromEntries(blended_keys.map((key) => [key, c.background])), "modernPanel.border": c.panel_borders };
}

// Takes one mode's palette and its left panel color; returns the left panel colors that see_through_left_panel.css
// clears when Vibrancy is on, plus slightly translucent pop-ups. Without Vibrancy the panel looks solid.
function make_see_through_colors(c, panel_color) {
  const opacity_suffix_by_key = {
    // Solid: Vibrancy clears these itself, and without Vibrancy they keep the window one even color.
    "": ["modernActivityBar.background", "modernActivityBar.inactiveBackground", "modernUI.shellBackground", "modernUI.inactiveShellBackground"],
    "80": ["sideBar.background", "sideBarTitle.background", "activityBar.background"],
    "bf": ["sideBarStickyScroll.background"],
    "e6": [
      "inlineChat.background", "editorWidget.background", "editorHoverWidget.background", "editorSuggestWidget.background",
      "notifications.background", "notificationCenterHeader.background", "menu.background", "quickInput.background",
    ],
    "00": [
      "modernSideBar.background", "modernSideBar.border", "modernActivityBar.border",
      "sideBarSectionHeader.background", "sideBar.border", "activityBar.border",
    ],
  };
  return Object.fromEntries(Object.entries(opacity_suffix_by_key).flatMap(([suffix, keys]) => keys.map((key) => [key, (suffix === "e6" ? c.background : panel_color) + suffix])));
}

// Takes one mode's palette; returns VS Code's interface colors.
function make_interface_colors(c) {
  const border = c.selection;
  const colors = {
    focusBorder: c.focus_outline + "80", foreground: c.normal_text, descriptionForeground: c.muted_text, errorForeground: c.errors,
    "icon.foreground": c.normal_text, "selection.background": c.selection,
    "textLink.foreground": c.interface_blue, "textLink.activeForeground": c.accent,
    "button.background": c.accent, "button.foreground": c.background, "button.hoverBackground": c.accent + "dd",
    "button.secondaryBackground": c.selection, "button.secondaryForeground": c.bright_text,
    "badge.background": c.selection, "badge.foreground": c.bright_text, "progressBar.background": c.accent,
    "input.background": c.current_line, "input.foreground": c.bright_text, "input.border": border, "input.placeholderForeground": c.muted_text,
    "inputOption.activeBackground": c.selection, "inputOption.activeForeground": c.bright_text,
    "dropdown.background": c.current_line, "dropdown.foreground": c.normal_text, "dropdown.border": border,
    "scrollbarSlider.background": c.line_numbers + "40", "scrollbarSlider.hoverBackground": c.line_numbers + "70", "scrollbarSlider.activeBackground": c.line_numbers + "90",
    "list.activeSelectionBackground": c.selection, "list.activeSelectionForeground": c.bright_text,
    "list.inactiveSelectionBackground": c.selection + "99", "list.inactiveSelectionForeground": c.bright_text,
    "list.hoverBackground": c.selection + "66", "list.focusBackground": c.selection, "list.highlightForeground": c.accent,
    "list.errorForeground": c.errors, "list.warningForeground": c.warnings,
    "editor.background": c.background, "editor.foreground": c.normal_text, "editorCursor.foreground": c.cursor,
    "editor.lineHighlightBackground": c.current_line, "editor.selectionBackground": c.selection,
    "editor.inactiveSelectionBackground": c.selection + "99", "editor.selectionHighlightBackground": c.selection + "99",
    "editor.wordHighlightBackground": c.selection + "99", "editor.wordHighlightStrongBackground": c.selection,
    "editor.findMatchBackground": c.accent + "55", "editor.findMatchHighlightBackground": c.interface_blue + "33",
    "editorLineNumber.foreground": c.line_numbers, "editorLineNumber.activeForeground": c.normal_text,
    "editorIndentGuide.background1": c.selection + "99", "editorIndentGuide.activeBackground1": c.line_numbers,
    "editorWhitespace.foreground": c.line_numbers + "80", "editorRuler.foreground": c.selection,
    "editorBracketMatch.background": c.selection, "editorBracketMatch.border": c.line_numbers,
    "editorInlayHint.background": c.current_line, "editorInlayHint.foreground": c.muted_text, "editorCodeLens.foreground": c.muted_text,
    "editorError.foreground": c.errors, "editorWarning.foreground": c.warnings, "editorInfo.foreground": c.interface_blue,
    "editorGutter.addedBackground": c.git_added, "editorGutter.modifiedBackground": c.git_modified, "editorGutter.deletedBackground": c.git_deleted,
    "editorGroup.border": c.panel_borders, "editorGroupHeader.tabsBackground": c.sidebar,
    "editorWidget.background": c.current_line, "editorWidget.border": border,
    "editorSuggestWidget.background": c.current_line, "editorSuggestWidget.border": border,
    "editorSuggestWidget.selectedBackground": c.selection, "editorSuggestWidget.highlightForeground": c.accent,
    "editorHoverWidget.background": c.current_line, "editorHoverWidget.border": border,
    "diffEditor.insertedTextBackground": c.git_added + "26", "diffEditor.removedTextBackground": c.git_deleted + "26",
    "peekView.border": c.focus_outline, "peekViewEditor.background": c.current_line, "peekViewResult.background": c.sidebar, "peekViewTitle.background": c.sidebar,
    "tab.activeBackground": c.background, "tab.activeForeground": c.bright_text, "tab.inactiveBackground": c.sidebar,
    "tab.inactiveForeground": c.muted_text, "tab.border": c.sidebar, "tab.activeBorderTop": c.accent,
    "activityBar.background": c.sidebar, "activityBar.foreground": c.bright_text, "activityBar.inactiveForeground": c.muted_text,
    "activityBar.border": c.panel_borders, "activityBarBadge.background": c.accent, "activityBarBadge.foreground": c.background,
    "sideBar.background": c.sidebar, "sideBar.foreground": c.normal_text, "sideBar.border": c.panel_borders,
    "sideBarTitle.foreground": c.bright_text, "sideBarSectionHeader.background": c.sidebar, "sideBarSectionHeader.foreground": c.normal_text,
    "statusBar.background": c.sidebar, "statusBar.foreground": c.normal_text, "statusBar.border": c.panel_borders,
    "statusBar.noFolderBackground": c.sidebar, "statusBar.debuggingBackground": c.selection, "statusBar.debuggingForeground": c.bright_text,
    "statusBarItem.remoteBackground": c.selection, "statusBarItem.remoteForeground": c.bright_text,
    "titleBar.activeBackground": c.sidebar, "titleBar.activeForeground": c.normal_text, "titleBar.inactiveBackground": c.sidebar,
    "titleBar.inactiveForeground": c.muted_text, "titleBar.border": c.panel_borders,
    "menu.background": c.current_line, "menu.foreground": c.normal_text, "menu.selectionBackground": c.selection, "menu.selectionForeground": c.bright_text,
    "panel.background": c.background, "panel.border": c.panel_borders, "panelTitle.activeForeground": c.bright_text,
    "panelTitle.inactiveForeground": c.muted_text, "panelTitle.activeBorder": c.accent,
    "notifications.background": c.current_line, "notifications.foreground": c.normal_text, "notifications.border": border,
    "quickInput.background": c.current_line, "quickInput.foreground": c.normal_text, "quickInputList.focusBackground": c.selection,
    "breadcrumb.foreground": c.muted_text, "breadcrumb.focusForeground": c.bright_text, "breadcrumb.activeSelectionForeground": c.bright_text,
    "notebook.cellBorderColor": border, "notebook.focusedCellBorder": c.focus_outline, "notebook.cellEditorBackground": c.current_line,
    "gitDecoration.addedResourceForeground": c.git_added, "gitDecoration.untrackedResourceForeground": c.git_added,
    "gitDecoration.modifiedResourceForeground": c.git_modified, "gitDecoration.deletedResourceForeground": c.git_deleted,
    "gitDecoration.ignoredResourceForeground": c.line_numbers, "gitDecoration.conflictingResourceForeground": c.warnings,
    "terminal.background": c.background, "terminal.foreground": c.normal_text, "terminalCursor.foreground": c.cursor, "terminal.selectionBackground": c.selection,
  };
  [c.bracket_1, c.bracket_2, c.bracket_3].forEach((color, i) => { colors[`editorBracketHighlight.foreground${i + 1}`] = color; });
  const is_dark = parseInt(c.background.slice(1, 3), 16) < 128;
  const terminal = {
    Black: is_dark ? c.selection : c.bright_text, Red: c.errors, Green: c.git_added, Yellow: c.warnings,
    Blue: c.interface_blue, Magenta: c.interface_magenta, Cyan: c.links_and_cyan, White: is_dark ? c.normal_text : c.muted_text,
  };
  for (const [name, color] of Object.entries(terminal)) {
    colors[`terminal.ansi${name}`] = color;
    colors[`terminal.ansiBright${name}`] = name === "Black" ? c.muted_text : name === "White" ? (is_dark ? c.bright_text : c.normal_text) : color;
  }
  return colors;
}

// Takes one mode's palette and whether to use bold definitions and italics; returns syntax rules, with later rules winning ties.
function make_syntax_rules(c, use_bold_definitions, use_italics) {
  const accent_style = use_italics ? "italic" : "";
  const rule = (name, color, scope, fontStyle) => ({ name, scope, settings: { foreground: color, ...(fontStyle !== undefined && { fontStyle }) } });
  return [
    // Python leaves plain names unlabelled until its language server has read the file, so color them here too.
    rule("Plain Python names", c.variables, ["source.python"]),
    rule("Variables", c.variables, ["variable", "meta.definition.variable", "support.variable"]),
    rule("Parameters", c.parameters, ["variable.parameter", "meta.function-call.arguments variable.parameter"]),
    rule("Properties", c.properties, ["variable.other.property", "variable.other.object.property", "meta.object-literal.key", "support.type.property-name", "entity.name.tag.yaml", "entity.other.attribute-name", "meta.attribute.python"]),
    rule("Punctuation", c.punctuation, ["punctuation", "meta.brace"]),
    rule("Keywords", c.keywords, ["keyword", "storage", "storage.type", "storage.modifier"], accent_style),
    rule("self and this", c.self_name, ["variable.language", "variable.parameter.function.language.special"], accent_style),
    rule("Operators", c.operators, ["keyword.operator"], ""),
    rule("Word operators", c.keywords, ["keyword.operator.logical.python", "keyword.operator.new", "keyword.operator.expression"], accent_style),
    rule("Functions", c.functions, ["entity.name.function", "support.function", "meta.function-call.generic", "variable.function"]),
    rule("Types", c.types, ["entity.name.type", "entity.name.class", "entity.other.inherited-class", "support.type", "support.class", "entity.name.namespace"]),
    rule("CSS and JSON property names", c.properties, ["support.type.property-name", "support.type.vendored.property-name"]),
    rule("Numbers and constants", c.numbers, ["constant.numeric", "constant.language", "constant.other", "support.constant", "keyword.other.unit"], ""),
    rule("Strings", c.strings, ["string", "punctuation.definition.string", "markup.inline.raw"]),
    rule("Escapes and formats", c.numbers, ["constant.character.escape", "constant.character.format.placeholder"]),
    rule("String prefixes", c.keywords, ["storage.type.string.python"], ""),
    rule("Decorators", c.decorators, ["entity.name.function.decorator", "punctuation.definition.decorator", "meta.decorator"], accent_style),
    rule("Tags", c.tags, ["entity.name.tag"]),
    rule("YAML keys", c.properties, ["entity.name.tag.yaml"]),
    rule("Comments", c.comments, ["comment", "punctuation.definition.comment", "string.quoted.docstring", "string.quoted.docstring punctuation.definition.string"], accent_style),
    rule("Headings", c.functions, ["markup.heading", "entity.name.section"], "bold"),
    rule("Bold", c.bright_text, ["markup.bold"], "bold"),
    rule("Italic", c.bright_text, ["markup.italic"], "italic"),
    rule("Links", c.links_and_cyan, ["markup.underline.link"]),
    rule("Inserted", c.git_added, ["markup.inserted"]),
    rule("Changed", c.git_modified, ["markup.changed"]),
    rule("Deleted", c.git_deleted, ["markup.deleted"]),
    rule("Invalid", c.errors, ["invalid"]),
    ...(use_bold_definitions ? [
      rule("Function definitions", c.functions, ["meta.function.python entity.name.function.python", "meta.definition.function entity.name.function", "meta.definition.method entity.name.function"], "bold"),
      rule("Class definitions", c.types, ["entity.name.type.class"], "bold"),
    ] : []),
  ];
}

// Takes one mode's palette and whether to use bold definitions and italics; returns colors for tokens that language servers such as Pylance identify.
function make_semantic_rules(c, use_bold_definitions, use_italics) {
  return {
    variable: c.variables, parameter: c.parameters, selfParameter: { foreground: c.self_name, italic: use_italics }, clsParameter: { foreground: c.self_name, italic: use_italics }, property: c.properties,
    function: c.functions, method: c.functions, class: c.types, type: c.types, interface: c.types, enum: c.types,
    typeParameter: c.types, namespace: c.types, module: c.types, enumMember: c.numbers, decorator: { foreground: c.decorators, italic: use_italics },
    ...(use_bold_definitions && {
      "function.declaration": { foreground: c.functions, bold: true },
      "method.declaration": { foreground: c.functions, bold: true },
      "class.declaration": { foreground: c.types, bold: true },
    }),
  };
}

const build_folder = join(project_folder, "build");
const extension_folder = join(build_folder, "extension");
rmSync(build_folder, { recursive: true, force: true });
mkdirSync(join(extension_folder, "themes"), { recursive: true });

// Each mode's name in the theme picker, and whether VS Code treats it as a dark or light theme.
const theme_modes = {
  dark: { label: "Dark", type: "dark" },
  dark_no_italics: { label: "Dark No Italics", type: "dark", palette_mode: "dark", use_italics: false },
  // Black uses the "dark" colors with the black_overrides from palette.json on top.
  black: { label: "Black", type: "dark", palette_mode: "dark", overrides: palette.black_overrides },
  eye_comfort: { label: "Eye Comfort", type: "dark" },
  light: { label: "Light", type: "light" },
};
const theme_entries = Object.entries(theme_modes).map(([mode, { label: mode_label, type, palette_mode = mode, overrides = {}, use_italics = true }]) => {
  const c = { ...read_mode_colors(palette_mode), ...overrides };
  const label = `${theme_name} ${mode_label}`;
  writeFileSync(join(extension_folder, "themes", `${mode}.json`), JSON.stringify({
    name: label, type, semanticHighlighting: true,
    colors: { ...make_interface_colors(c), ...(palette.blend_left_panel[palette_mode] && make_blended_left_panel_colors(c)), ...make_see_through_colors(c, palette.blend_left_panel[palette_mode] ? c.background : c.sidebar) }, semanticTokenColors: make_semantic_rules(c, palette.bold_definitions[palette_mode], use_italics), tokenColors: make_syntax_rules(c, palette.bold_definitions[palette_mode], use_italics),
  }, null, 2));
  return { label, uiTheme: type === "dark" ? "vs-dark" : "vs", path: `./themes/${mode}.json` };
});

// The public web address of the images folder, such as https://raw.githubusercontent.com/NAME/REPOSITORY/main/images
// VS Code only shows web images on an extension's page, so screenshots are left out of the package while this is empty.
const public_images_address = "https://raw.githubusercontent.com/Yared-betsega/nightglass-theme/main/images";

// Returns the README for the package: screenshots point to the public address, or are removed when there isn't one.
function make_packaged_readme() {
  const readme = readFileSync(join(project_folder, "README.md"), "utf8");
  if (public_images_address) return readme.replaceAll("](images/", `](${public_images_address}/`);
  return readme.replace(/<!-- screenshots start -->[\s\S]*?<!-- screenshots end -->\n*/g, "");
}
writeFileSync(join(extension_folder, "README.md"), make_packaged_readme());
copyFileSync(join(project_folder, "see_through_left_panel.css"), join(extension_folder, "see_through_left_panel.css"));
copyFileSync(join(project_folder, "LICENSE"), join(extension_folder, "LICENSE.txt"));

// The identifier stays fixed so renaming the theme updates this extension instead of adding another.
const extension = { name: "nightglass-theme", displayName: theme_name, description: "Calm dark, black, eye comfort and light themes, with an optional see-through left panel.", version: "1.0.0", publisher: "local", license: "MIT", engines: { vscode: "^1.80.0" }, categories: ["Themes"], contributes: { themes: theme_entries } };
writeFileSync(join(extension_folder, "package.json"), JSON.stringify(extension, null, 2));
writeFileSync(join(build_folder, "[Content_Types].xml"), `<?xml version="1.0" encoding="utf-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension=".json" ContentType="application/json"/><Default Extension=".md" ContentType="text/markdown"/><Default Extension=".css" ContentType="text/css"/><Default Extension=".txt" ContentType="text/plain"/><Default Extension=".vsixmanifest" ContentType="text/xml"/></Types>`);
writeFileSync(join(build_folder, "extension.vsixmanifest"), `<?xml version="1.0" encoding="utf-8"?><PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011"><Metadata><Identity Language="en-US" Id="${extension.name}" Version="${extension.version}" Publisher="${extension.publisher}"/><DisplayName>${theme_name}</DisplayName><Description xml:space="preserve">${extension.description}</Description><Categories>Themes</Categories><Properties><Property Id="Microsoft.VisualStudio.Code.Engine" Value="${extension.engines.vscode}"/></Properties><License>extension/LICENSE.txt</License></Metadata><Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation><Dependencies/><Assets><Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/><Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/></Assets></PackageManifest>`);
execFileSync("zip", ["-qr", "nightglass-theme.vsix", "extension", "extension.vsixmanifest", "[Content_Types].xml"], { cwd: build_folder });
execFileSync("code", ["--install-extension", join(build_folder, "nightglass-theme.vsix"), "--force"], { stdio: "inherit" });
