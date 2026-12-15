export const APP_CONFIG = {
  apiBase: "/api/v1",
  getWsUrl(roomCode, queryParams) {
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const qs = new URLSearchParams(queryParams).toString();
    return `${proto}//${window.location.host}/ws/rooms/${encodeURIComponent(roomCode)}?${qs}`;
  },
  cdnBase() {
    return ["https", "://", "cdn.jsdelivr.net"].join("");
  },
};
