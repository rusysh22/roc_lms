const KEY = "excelhack-theme";
/** Runs before first paint so the page never flashes the wrong theme. */
export const themeBoot = `try{var t=localStorage.getItem('${KEY}')}catch(e){}document.documentElement.dataset.theme=t==='dark'||t==='light'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'`;
export function setTheme(next: "light" | "dark") {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* Storage can be blocked. The theme still applies to this page. */
  }
}
