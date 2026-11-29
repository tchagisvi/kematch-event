export const THEME_KEY = "kematch.theme";

/** Runs before hydration (inline in <head>) to avoid a flash of the wrong theme. Default: system preference. */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark")}}catch(e){}`;
