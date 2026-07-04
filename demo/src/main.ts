import { createApp } from 'vue';
import { createVault } from 'vue-local-vault';
import App from './App.vue';
import './style.css';

createApp(App)
  .use(createVault({ prefix: 'demo_', encryptionKey: 'vault-secret' }))
  .mount('#app');
