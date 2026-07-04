import { inject, type App, type InjectionKey } from 'vue';
import type { VaultConfig } from '../types/vault.types';

export const DEFAULT_VAULT_CONFIG: VaultConfig = {
  prefix: 'vault_',
  encryptionKey: 'vue-local-vault',
  driver: 'local'
};

export const VAULT_CONFIG_KEY: InjectionKey<VaultConfig> = Symbol('vault-config');

export interface VaultPlugin {
  install(app: App): void;
}

export function createVault(config?: Partial<VaultConfig>): VaultPlugin {
  const resolved: VaultConfig = { ...DEFAULT_VAULT_CONFIG, ...config };

  return {
    install(app: App): void {
      app.provide(VAULT_CONFIG_KEY, resolved);
    }
  };
}

export function useVaultConfig(): VaultConfig {
  return inject(VAULT_CONFIG_KEY, DEFAULT_VAULT_CONFIG);
}
