/** Client-side presentation hint only; the server still authenticates every API request. */
export const subscribeLocal = () => () => {};
export const localSnapshot = () => { try { return window.location.hostname === "127.0.0.1" && Boolean(sessionStorage.getItem("insurai-demo-csrf")); } catch { return false; } };
export const serverLocalSnapshot = () => false;
