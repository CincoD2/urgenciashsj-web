export const SESSION_STORAGE_KEY = "uhsj_tab_session";
export const LOCAL_STORAGE_KEY = "uhsj_active_session";

type SessionStorage = Pick<Storage, "getItem" | "setItem">;

// Cookies determine authentication. These browser markers only coordinate tabs:
// an old marker in another tab must never invalidate a freshly authenticated session.
export function syncBrowserSession(
  local: SessionStorage,
  tab: SessionStorage,
  generateId: () => string,
) {
  try {
    const sessionId = local.getItem(LOCAL_STORAGE_KEY) || generateId();
    local.setItem(LOCAL_STORAGE_KEY, sessionId);
    if (tab.getItem(SESSION_STORAGE_KEY) !== sessionId) {
      tab.setItem(SESSION_STORAGE_KEY, sessionId);
    }
  } catch {
    // Authentication and inactivity timers still work when storage is unavailable.
  }
}
