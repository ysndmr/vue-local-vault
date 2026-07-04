import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { createVault } from '../config/vault-config';
import { useVault } from './use-vault';

function makeWrapper<T>(key: string, defaultValue: T, options?: { expiresIn?: string }) {
  const component = defineComponent({
    setup() {
      const state = useVault(key, defaultValue, options);
      return { state };
    },
    render() {
      return h('div', String(this.state));
    }
  });

  return mount(component, {
    global: {
      plugins: [createVault({ prefix: 'test_', encryptionKey: 'test-key' })]
    }
  });
}

describe('useVault', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('persists updates to localStorage, encrypted', async () => {
    const wrapper = makeWrapper('theme', 'light');
    await nextTick();

    wrapper.vm.state = 'dark';
    await nextTick();

    const raw = localStorage.getItem('test_theme');
    expect(raw).not.toBeNull();
    expect(raw).not.toContain('dark');
  });

  it('hydrates from a previously stored value', async () => {
    const first = makeWrapper('count', 0);
    await nextTick();
    first.vm.state = 5;
    await nextTick();

    const second = makeWrapper('count', 0);
    await nextTick();
    expect(second.vm.state).toBe(5);
  });
});
