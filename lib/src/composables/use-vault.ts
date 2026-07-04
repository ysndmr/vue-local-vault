import { onMounted, onUnmounted, ref, watch, type Ref } from 'vue';
import { useVaultConfig } from '../config/vault-config';
import { decrypt, encrypt } from '../crypto/crypto';
import type { VaultEntry, VaultOptions } from '../types/vault.types';
import { isBrowser, parseDuration } from '../utils/is-browser';

export function useVault<T>(key: string, defaultValue: T, options?: VaultOptions): Ref<T> {
  const config = useVaultConfig();
  const storageKey = config.prefix + key;
  const state = ref(defaultValue) as Ref<T>;

  const getStorage = (): Storage => (config.driver === 'session' ? window.sessionStorage : window.localStorage);

  const readEntry = (): VaultEntry<T> | undefined => {
    const raw = getStorage().getItem(storageKey);
    if (!raw) {
      return undefined;
    }
    try {
      return JSON.parse(decrypt(raw, config.encryptionKey)) as VaultEntry<T>;
    } catch {
      return undefined;
    }
  };

  const persist = (value: T, expiresAt: number | undefined): void => {
    const entry: VaultEntry<T> = expiresAt === undefined ? { value } : { value, expiresAt };
    getStorage().setItem(storageKey, encrypt(JSON.stringify(entry), config.encryptionKey));
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  let expiresAt: number | undefined;
  let suppressPersist = false;

  const clearTimer = (): void => {
    if (timer) {
      clearTimeout(timer);
      timer = undefined;
    }
  };

  const scheduleExpiry = (at: number | undefined, onExpire: () => void): void => {
    clearTimer();
    if (at === undefined) {
      return;
    }
    const remaining = at - Date.now();
    if (remaining <= 0) {
      onExpire();
      return;
    }
    timer = setTimeout(onExpire, remaining);
  };

  const expireNow = (): void => {
    suppressPersist = true;
    getStorage().removeItem(storageKey);
    expiresAt = undefined;
    state.value = defaultValue;
  };

  onMounted(() => {
    if (!isBrowser()) {
      return;
    }

    const stored = readEntry();
    const expired = stored?.expiresAt !== undefined && Date.now() >= stored.expiresAt;

    if (expired) {
      getStorage().removeItem(storageKey);
    }

    if (stored && !expired) {
      expiresAt = stored.expiresAt;

      if (stored.value !== state.value) {
        suppressPersist = true;
        state.value = stored.value;
      }
    }

    scheduleExpiry(expiresAt, expireNow);
  });

  watch(state, (value) => {
    if (suppressPersist) {
      suppressPersist = false;
      return;
    }

    expiresAt = options?.expiresIn ? Date.now() + parseDuration(options.expiresIn) : undefined;
    persist(value, expiresAt);
    scheduleExpiry(expiresAt, expireNow);
  });

  onUnmounted(() => {
    clearTimer();
  });

  return state;
}
