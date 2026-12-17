import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export const sessionStore = {
  getItem(key: string): Promise<string | null> {
    return Platform.OS === 'web'
      ? Promise.resolve(globalThis.localStorage.getItem(key))
      : SecureStore.getItemAsync(key);
  },
  setItem(key: string, value: string): Promise<void> {
    return Platform.OS === 'web'
      ? Promise.resolve(globalThis.localStorage.setItem(key, value))
      : SecureStore.setItemAsync(key, value);
  },
  deleteItem(key: string): Promise<void> {
    return Platform.OS === 'web'
      ? Promise.resolve(globalThis.localStorage.removeItem(key))
      : SecureStore.deleteItemAsync(key);
  },
};
