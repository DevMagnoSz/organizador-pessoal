import test from 'node:test';
import assert from 'node:assert/strict';
import { chaveDia, montarSemanas, agruparPorDia, nomeDoMes, diasDaSemana, diasCobertos, ehPeriodo, posicaoNoPeriodo } from './calendario.js';

test('novembro/2026 começa no domingo', () => {
  const semanas = montarSemanas(2026, 10);
  assert.equal(semanas[0][0].getDate(), 1);
  assert.ok(semanas.every((s) => s.length === 7));
});

test('dezembro/2026 começa na terça (2 nulos antes)', () => {
  const semanas = montarSemanas(2026, 11);
  assert.deepEqual(semanas[0].slice(0, 3).map((d) => d && d.getDate()), [null, null, 1]);
  assert.equal(semanas.flat().filter(Boolean).length, 31);
});

test('fevereiro/2026 cabe em 4 semanas', () => {
  assert.equal(montarSemanas(2026, 1).length, 4);
});

test('agruparPorDia agrupa por dia, ordena por início e ignora sem início', () => {
  const porDia = agruparPorDia([
    { id: 'c', inicio: new Date(2026, 10, 13, 16).toISOString() },
    { id: 'a', inicio: new Date(2026, 10, 13, 9).toISOString() },
    { id: 'd', inicio: new Date(2026, 10, 14, 8).toISOString() },
    { id: 'x', inicio: null },
  ]);
  assert.equal(porDia.size, 2);
  assert.deepEqual(porDia.get('2026-11-13').map((a) => a.id), ['a', 'c']);
  assert.deepEqual(porDia.get('2026-11-14').map((a) => a.id), ['d']);
});

test('chaveDia com zero à esquerda', () => {
  assert.equal(chaveDia(new Date(2026, 0, 5)), '2026-01-05');
});

test('nomeDoMes com primeira maiúscula', () => {
  assert.equal(nomeDoMes(2026, 11), 'Dezembro');
});

test('diasDaSemana: domingo a sábado, atravessa o mês', () => {
  assert.deepEqual(diasDaSemana(new Date(2026, 9, 1)).map(chaveDia), // quinta, 1º de outubro
    ['2026-09-27', '2026-09-28', '2026-09-29', '2026-09-30', '2026-10-01', '2026-10-02', '2026-10-03']);
});

const ferias = { id: 'f', dia_inteiro: true, inicio: new Date(2026, 11, 3).toISOString(), fim: new Date(2026, 11, 13).toISOString() };

test('período entra em todos os dias que cobre', () => {
  const porDia = agruparPorDia([ferias, { id: 'a', inicio: new Date(2026, 11, 5, 9).toISOString() }]);
  assert.equal(porDia.size, 11);
  assert.deepEqual(porDia.get('2026-12-05').map((a) => a.id), ['f', 'a']);
  assert.ok(porDia.has('2026-12-13') && !porDia.has('2026-12-14'));
});

test('período atravessa o fim do mês e do ano', () => {
  const virada = { ...ferias, inicio: new Date(2026, 11, 30).toISOString(), fim: new Date(2027, 0, 2).toISOString() };
  assert.deepEqual(diasCobertos(virada).map(chaveDia), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
});

test('dia inteiro sem fim (ou fim no mesmo dia) não é período', () => {
  assert.equal(ehPeriodo({ ...ferias, fim: null }), false);
  assert.equal(ehPeriodo({ ...ferias, fim: ferias.inicio }), false);
  assert.equal(diasCobertos({ ...ferias, fim: null }).length, 1);
});

test('com horário: vira período quando termina em outro dia; fim à meia-noite não ocupa o dia seguinte', () => {
  const viagem = { id: 'v', inicio: new Date(2026, 11, 17, 14).toISOString(), fim: new Date(2026, 11, 19, 10).toISOString() };
  assert.ok(ehPeriodo(viagem));
  assert.deepEqual(diasCobertos(viagem).map(chaveDia), ['2026-12-17', '2026-12-18', '2026-12-19']);
  const ateMeiaNoite = { ...viagem, fim: new Date(2026, 11, 18).toISOString() };
  assert.equal(ehPeriodo(ateMeiaNoite), false);
  assert.equal(ehPeriodo({ ...viagem, fim: new Date(2026, 11, 17, 18).toISOString() }), false);
  assert.ok(ehPeriodo({ ...viagem, fim: new Date(2026, 11, 18, 0, 30).toISOString() })); // virou a noite
  assert.equal(ehPeriodo({ ...viagem, repeticao: 'semanal' }), false);
});

test('posicaoNoPeriodo: dia k de n', () => {
  assert.deepEqual(posicaoNoPeriodo(ferias, new Date(2026, 11, 6)), { k: 4, n: 11 });
  assert.equal(posicaoNoPeriodo(ferias, new Date(2026, 11, 14)), null);
});
