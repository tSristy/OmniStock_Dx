import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Token + user are kept in the device Keychain/Keystore until the user logs out.
const KEY = 'omnistock.session';

export async function saveSession(session) {
  try {
    const v = JSON.stringify(session);
    if (Platform.OS === 'web') localStorage.setItem(KEY, v);
    else await SecureStore.setItemAsync(KEY, v);
  } catch (e) { /* storage unavailable: user simply has to log in next time */ }
}

export async function loadSession() {
  try {
    const v = Platform.OS === 'web' ? localStorage.getItem(KEY) : await SecureStore.getItemAsync(KEY);
    return v ? JSON.parse(v) : null;
  } catch (e) {
    return null;
  }
}

export async function clearSession() {
  try {
    if (Platform.OS === 'web') localStorage.removeItem(KEY);
    else await SecureStore.deleteItemAsync(KEY);
  } catch (e) { /* ignore */ }
}

// "Remember me": company, login code and password are kept in the device's
// encrypted Keychain/Keystore (SecureStore) and prefilled on the login screen.
// Logging out does not clear them; unticking "Remember me" and signing in does.
const REMEMBER_KEY = 'omnistock.remember';

export async function saveRemembered(data) {
  try {
    const v = JSON.stringify(data);
    if (Platform.OS === 'web') localStorage.setItem(REMEMBER_KEY, v);
    else await SecureStore.setItemAsync(REMEMBER_KEY, v);
  } catch (e) { /* ignore */ }
}

export async function loadRemembered() {
  try {
    const v = Platform.OS === 'web' ? localStorage.getItem(REMEMBER_KEY) : await SecureStore.getItemAsync(REMEMBER_KEY);
    return v ? JSON.parse(v) : null;
  } catch (e) {
    return null;
  }
}

export async function clearRemembered() {
  try {
    if (Platform.OS === 'web') localStorage.removeItem(REMEMBER_KEY);
    else await SecureStore.deleteItemAsync(REMEMBER_KEY);
  } catch (e) { /* ignore */ }
} 