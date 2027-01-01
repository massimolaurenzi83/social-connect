import test from 'node:test';
import assert from 'node:assert/strict';
import { aggiorna, problemi } from '../src/controlla.js';

const adesso = Date.parse('2027-01-10T06:00:00Z'), g = n => new Date(adesso - n * 864e5).toISOString();
const stato = (fonti, aggiornato = g(0.01)) => ({ aggiornato, fonti });
const sana = { id: 'a', nome: 'A', limite: 3, ok: true, ultimaNovita: g(1) };

test('fonti ferme oltre il loro limite, guaste da un giorno, dati vecchi', () => {
  assert.deepEqual(problemi(stato([sana]), adesso), []);
  assert.match(problemi(stato([{ ...sana, ultimaNovita: g(4) }]), adesso)[0], /A.*4 giorni/);
  assert.deepEqual(problemi(stato([{ ...sana, limite: 14, ultimaNovita: g(4) }]), adesso), []);
  assert.match(problemi(stato([{ ...sana, ok: false, errore: 'risposta 404', guastaDa: g(1.2) }]), adesso)[0], /risposta 404/);
  assert.deepEqual(problemi(stato([{ ...sana, ok: false, errore: 'x', guastaDa: g(0.2) }]), adesso), []);
  assert.match(problemi(stato([sana], g(0.2)), adesso)[0], /dati/i);
  assert.match(problemi(stato([{ ...sana, ultimaNovita: null }]), adesso)[0], /mai/);
  assert.match(problemi(null, adesso)[0], /dati/i);
});
const finto = aperte => { const chiamate = []; return { chiamate, api: async (metodo, via, corpo) => { chiamate.push([metodo, via, corpo]); return metodo === 'GET' ? aperte : {}; } }; };
test('una sola segnalazione: creata, aggiornata, poi chiusa', async () => {
  let f = finto([]); await aggiorna(['x'], f.api); assert.equal(f.chiamate[1][0], 'POST'); assert.match(f.chiamate[1][2].body, /- x/);
  f = finto([{ number: 7, body: 'vecchio', labels: [] }]); await aggiorna(['x'], f.api); assert.deepEqual(f.chiamate[1].slice(0, 2), ['PATCH', '/issues/7']);
  f = finto([{ number: 7 }]); await aggiorna([], f.api); assert.equal(f.chiamate.at(-1)[2].state, 'closed');
  f = finto([]); await aggiorna([], f.api); assert.equal(f.chiamate.length, 1);
});
