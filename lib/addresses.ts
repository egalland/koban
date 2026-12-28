export const pagesOrigin = "https://egalland.github.io";
export const pagesPath = "/games/koban/";
export const siteOrigin = "https://koban.emmanuel-galland117.chatgpt.site";

export function onPages() {
  return typeof location !== "undefined" && location.origin === pagesOrigin;
}
export function gameApi(path: "/api/game" | "/api/scores") {
  return onPages() ? siteOrigin + path : path;
}
export function inviteLink(origin: string, code: string) {
  const url = new URL(origin === pagesOrigin ? pagesPath : "/", origin);
  url.hash = "salon=" + encodeURIComponent(code);
  return url.href;
}
