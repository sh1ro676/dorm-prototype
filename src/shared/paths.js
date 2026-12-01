// Browser resource URLs are relative to index.html, NOT to src/ or dist/.
// No leading slash: this also works below GitHub Pages' /dorm-prototype/ prefix.
// User-provided image and snapshot URLs remain relative to the page as before.
export const runtimePaths = Object.freeze({
  v86: "vendor/v86/",
  builtinOs: "vendor/os/kolibri.img",
  osConfig: "config/os-config.json"
});
