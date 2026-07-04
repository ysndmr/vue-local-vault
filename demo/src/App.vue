<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useVault } from 'vue-local-vault';

interface DemoProfile {
  name: string;
  token: string;
}

function readRawStorage(): string {
  return localStorage.getItem('demo_profile') ?? 'empty — nothing saved yet';
}

const theme = useVault<'light' | 'dark'>('theme', 'light');
const profile = useVault<DemoProfile | null>('profile', null, { expiresIn: '1m' });

const nameInput = ref('');
const tokenInput = ref('');
const savedAt = ref<number | null>(null);
const now = ref(Date.now());
const rawStorage = ref(readRawStorage());

let pollTimer: ReturnType<typeof setInterval> | undefined;

onMounted(() => {
  document.documentElement.setAttribute('data-theme', theme.value);
  pollTimer = setInterval(() => {
    now.value = Date.now();
    rawStorage.value = readRawStorage();
  }, 500);
});

onUnmounted(() => {
  if (pollTimer) {
    clearInterval(pollTimer);
  }
});

watch(theme, (value) => {
  document.documentElement.setAttribute('data-theme', value);
});

watch(profile, (value) => {
  if (value === null) {
    savedAt.value = null;
  }
});

const secondsLeft = computed(() => {
  if (savedAt.value === null) {
    return 0;
  }
  return Math.max(60 - Math.floor((now.value - savedAt.value) / 1000), 0);
});

function toggleTheme(): void {
  theme.value = theme.value === 'light' ? 'dark' : 'light';
}

function saveProfile(): void {
  const name = nameInput.value.trim();
  const token = tokenInput.value.trim();
  if (!name || !token) {
    return;
  }
  profile.value = { name, token };
  savedAt.value = Date.now();
  nameInput.value = '';
  tokenInput.value = '';
}
</script>

<template>
  <main class="page">
    <header class="topbar">
      <span class="brand">vue-local-vault</span>
      <button type="button" class="theme-toggle" @click="toggleTheme">
        {{ theme === 'dark' ? '🌙 Dark' : '☀️ Light' }}
      </button>
    </header>

    <section class="hero">
      <p class="eyebrow">&lt; 2KB gzipped · zero dependencies · SSR-safe</p>
      <h1>Reactive, encrypted browser storage for Vue.</h1>
      <p class="lede">
        vue-local-vault wraps localStorage and sessionStorage in a composable. Read it, write it,
        forget about persistence — encryption and TTL expiry happen automatically.
      </p>
    </section>

    <section class="demo-grid">
      <article class="card">
        <h2>01 — Reactive theme switcher</h2>
        <p class="dim">
          Backed by <code>useVault('theme', 'light')</code>. Refresh the page — the theme sticks.
        </p>
        <button type="button" class="primary" @click="toggleTheme">
          Switch to {{ theme === 'dark' ? 'light' : 'dark' }} mode
        </button>
        <p class="current-value">Current value: <strong>{{ theme }}</strong></p>
      </article>

      <article class="card">
        <h2>02 — Secure data with TTL</h2>
        <p class="dim">Save a mock profile. It's encrypted at rest and self-destructs after 60 seconds.</p>

        <form class="profile-form" @submit.prevent="saveProfile">
          <input type="text" placeholder="Name" v-model="nameInput" />
          <input type="text" placeholder="Token" v-model="tokenInput" />
          <button type="submit" class="primary">Save with 60s TTL</button>
        </form>

        <div v-if="profile" class="profile-live">
          <p class="dim">Decrypted, reactive value your app sees:</p>
          <pre class="code-block">{{ JSON.stringify(profile, null, 2) }}</pre>
          <p class="countdown">Expires in {{ secondsLeft }}s</p>
        </div>
        <p v-else class="dim">No active session.</p>

        <div class="raw-view">
          <p class="dim">Raw localStorage['demo_profile']:</p>
          <pre class="code-block cipher">{{ rawStorage }}</pre>
        </div>
      </article>
    </section>

    <section class="snippets">
      <h2>The entire API</h2>
      <pre class="code-block">app.use(createVault({ prefix: 'app_', encryptionKey: 'my-secret' }));</pre>
      <pre class="code-block">const theme = useVault('theme', 'light');
theme.value = 'dark';</pre>
      <pre class="code-block">const token = useVault('token', null, { expiresIn: '1m' });</pre>
    </section>

    <footer class="footer">
      <p>MIT licensed · Built with the Vue Composition API</p>
    </footer>
  </main>
</template>
