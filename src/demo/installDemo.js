import { DEMO_CHATS } from './demoData.js';

const CHATS_KEY = 'ts.assistant.chats.v1';
const SEED_KEY = 'ts.demo.seeded.v1';

/**
 * Seed the assistant history and clear any stale auth on first demo load.
 * Runs once per browser profile so later edits to the chats are kept.
 */
export function installDemo() {
  try {
    if (localStorage.getItem(SEED_KEY) === '1') return;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.setItem(CHATS_KEY, JSON.stringify(DEMO_CHATS));
    localStorage.setItem(SEED_KEY, '1');
  } catch {
    // Storage may be disabled; the demo still works with in-memory state.
  }
}

export default installDemo;
