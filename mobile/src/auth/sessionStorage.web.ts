const key = "tradework.session";

export async function readSession() {
  return window.sessionStorage.getItem(key);
}

export async function writeSession(value: string) {
  window.sessionStorage.setItem(key, value);
}

export async function clearSession() {
  window.sessionStorage.removeItem(key);
}
