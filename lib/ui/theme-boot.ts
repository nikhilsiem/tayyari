// Inline <head> script (server-safe module): applies a forced theme before first paint, no flash.
// Key must match prefs.ts ("tayyari.theme").
export const THEME_BOOT = `try{var t=JSON.parse(localStorage.getItem("tayyari.theme")||"null");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}`;
