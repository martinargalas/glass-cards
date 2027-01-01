/*
 * What the editor's own file (dist/glass-editor.js) hands to the cards – see ./lazy, which
 * downloads it. `loadEditor` goes back to it as a check that both files are of one build.
 */
export * as specs from "./specs";
export { makeEditor } from "./editor";
export { openStudio, openStandaloneStudio } from "./studio";
export { addDemoDashboard, bundledPopups, checkDemos } from "./store";
export { loadEditor } from "./lazy";
