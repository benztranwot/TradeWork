import * as SecureStore from "expo-secure-store";

const key = "tradework.session";

export function readSession() {
  return SecureStore.getItemAsync(key);
}

export function writeSession(value: string) {
  return SecureStore.setItemAsync(key, value);
}

export function clearSession() {
  return SecureStore.deleteItemAsync(key);
}
