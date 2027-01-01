import test from 'node:test';
import assert from 'node:assert/strict';
import { pulisci, estratto, dataCerta, https, codice } from '../src/testo.js';

const adesso = Date.parse('2027-01-01T21:00:00Z');

test('codici HTML scritti due volte e marcatori spariscono', () => {
  assert.equal(pulisci('<p>L&amp;#39;<b>Aquila</b></p>\n è  qui'), "L'Aquila è qui");
  assert.equal(pulisci('&lt;p&gt;Ciao&lt;/p&gt;<script>alert(1)</script>'), 'Ciao');
});
test('i segni di minore nel testo restano', () => assert.equal(pulisci('Pil < 1% e 3 &lt; 5'), 'Pil < 1% e 3 < 5'));
test('estratto: mai oltre il limite, mai a metà parola', () => {
  const e = estratto('parola '.repeat(60));
  assert.ok(e.length <= 200); assert.match(e, /parola…$/);
  assert.equal(estratto('Breve.'), 'Breve.');
});
test('estratto senza le code automatiche dei feed', () =>
  assert.equal(estratto("Il fatto. L'articolo Titolo proviene da Testata."), 'Il fatto.'));
test('date in inglese, ISO e in italiano', () => {
  assert.equal(dataCerta('Fri, 01 Jan 2027 20:44:45 +0100', adesso), '2027-01-01T19:44:45.000Z');
  assert.equal(dataCerta('ven, 01 gen 2027 20:44:45 GMT', adesso), '2027-01-01T20:44:45.000Z');
  assert.equal(dataCerta('2026-12-30T10:00:00Z', adesso), '2026-12-30T10:00:00.000Z');
});
test('senza fuso orario vale l\'ora italiana, estate compresa', () => {
  assert.equal(dataCerta('2027-01-01 10:00:00', adesso), '2027-01-01T09:00:00.000Z');
  assert.equal(dataCerta('2026-07-01 10:00:00', adesso), '2026-07-01T08:00:00.000Z');
});
test('data futura riportata ad adesso, data illeggibile assente', () => {
  assert.equal(dataCerta('Fri, 01 Jan 2027 23:30:00 GMT', adesso), new Date(adesso).toISOString());
  for (const x of ['', null, 'ieri', '0000-00-00']) assert.equal(dataCerta(x, adesso), null);
});
test('solo indirizzi https', () => {
  assert.equal(https('http://a.it/x y'), 'https://a.it/x%20y');
  assert.equal(https('/foto.jpg', 'https://a.it/b/'), 'https://a.it/foto.jpg');
  for (const x of ['javascript:alert(1)', 'data:text/html,x', '', null, 'https://u:p@a.it/']) assert.equal(https(x), null);
});
test('codice stabile di 12 caratteri', () => {
  assert.equal(codice('a'), codice('a')); assert.match(codice('a'), /^[0-9a-f]{12}$/); assert.notEqual(codice('a'), codice('b'));
});
