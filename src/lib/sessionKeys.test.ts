import assert from 'node:assert/strict';
import test from 'node:test';
import { LOCAL_STORAGE_KEY, SESSION_STORAGE_KEY, syncBrowserSession } from './sessionKeys.ts';

function storage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

test('una pestaña abierta adopta el identificador de un nuevo inicio de sesión', () => {
  const local = storage();
  const tab = storage();
  syncBrowserSession(local, tab, () => 'first-login');
  local.setItem(LOCAL_STORAGE_KEY, 'new-login-in-another-tab');

  // Loading the inactivity settings reruns the effect in the already-open tab.
  syncBrowserSession(local, tab, () => { throw new Error('No debe crear otra sesión'); });
  assert.equal(tab.getItem(SESSION_STORAGE_KEY), 'new-login-in-another-tab');
  assert.equal(local.getItem(LOCAL_STORAGE_KEY), 'new-login-in-another-tab');
});

test('dos pestañas y las reinicializaciones comparten el mismo identificador', () => {
  const local = storage();
  const firstTab = storage();
  const secondTab = storage();
  let created = 0;
  const generate = () => `session-${++created}`;
  syncBrowserSession(local, firstTab, generate);
  syncBrowserSession(local, secondTab, generate);
  syncBrowserSession(local, firstTab, generate);
  assert.equal(created, 1);
  assert.equal(firstTab.getItem(SESSION_STORAGE_KEY), secondTab.getItem(SESSION_STORAGE_KEY));
});

test('recupera marcadores borrados durante un nuevo inicio de sesión', () => {
  const local = storage();
  const tab = storage();
  tab.setItem(SESSION_STORAGE_KEY, 'previous-login');
  syncBrowserSession(local, tab, () => 'new-login');
  assert.equal(local.getItem(LOCAL_STORAGE_KEY), 'new-login');
  assert.equal(tab.getItem(SESSION_STORAGE_KEY), 'new-login');
});

test('el almacenamiento bloqueado no interrumpe el control de inactividad', () => {
  const blocked = {
    getItem: () => { throw new Error('Storage blocked'); },
    setItem: () => { throw new Error('Storage blocked'); },
  };
  assert.doesNotThrow(() => syncBrowserSession(blocked, storage(), () => 'unused'));
  assert.doesNotThrow(() => syncBrowserSession(storage(), blocked, () => 'session'));
});
