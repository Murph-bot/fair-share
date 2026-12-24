// Classic blocking script placed right after the prerendered #app in dist/index.html.
// The prerender is the default home (English, no recent trips). Before the browser paints,
// re-render it for visitors whose saved language or browser language is Greek, or who have
// recent trips on this device, so they do not see the default home flash and shift.
// It also holds back submits of the prerendered forms until main.ts has attached its handlers.
import { initLanguage } from "./i18n";
import { loadRecents } from "./recents";
import { homeHtml } from "./screens/home";

const app = document.getElementById("app");
if (app?.querySelector("main.home")) {
  initLanguage();
  if (document.documentElement.lang !== "en" || loadRecents().length > 0) {
    app.innerHTML = homeHtml(document.baseURI);
  }
}

document.addEventListener(
  "submit",
  (event) => {
    if (!document.documentElement.hasAttribute("data-hydrated")) {
      event.preventDefault();
    }
  },
  true,
);
