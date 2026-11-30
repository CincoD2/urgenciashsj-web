import assert from 'node:assert/strict';
import test from 'node:test';
import { createResourceSearch } from './resourceSearch.ts';

test('ignora tildes, mayúsculas, separadores y orden entre campos', () => {
  const fields = ['Cardiología', 'Fibrilación auricular', 'anticoagulación'];
  for (const query of ['fibrilacion', 'CARDIOLOGIA', 'auricular fibrilacion', '  anticoagulacion, cardiologia ', 'fibril']) {
    assert.ok(createResourceSearch(query)(fields), query);
  }
});

test('tolera omisiones, inserciones, sustituciones y letras intercambiadas', () => {
  for (const query of ['neumona', 'neumonnia', 'neumomia', 'neumnoia']) {
    assert.ok(createResourceSearch(query)(['Neumonía']), query);
  }
  assert.ok(createResourceSearch('anticoagulasion')(['Anticoagulación']));
});

test('conserva las búsquedas vacías y limita coincidencias irrelevantes', () => {
  assert.ok(createResourceSearch('  ')([]));
  assert.ok(createResourceSearch('hta')(['HTA y urgencias']));
  assert.equal(createResourceSearch('hta')(['HDA']), false);
  assert.equal(createResourceSearch('neumonia renal')(['Neumonía']), false);
  assert.equal(createResourceSearch('cefalea')(['Cardiología']), false);
});
