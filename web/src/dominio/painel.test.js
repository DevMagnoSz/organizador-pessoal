import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  resumo, rotuloComparacao, porCategoria, essencialOuNao, ondeMaisSeGasta, tendencia, ritmo, porPagamento,
  valorInteiro, valorCurto,
} from './painel.js';

const categorias = [
  { id: 'casa', nome: 'Casa', pai_id: null, essencial: true },
  { id: 'luz', nome: 'Luz', pai_id: 'casa', essencial: null },
  { id: 'agua', nome: 'Água', pai_id: 'casa', essencial: null },
  { id: 'lazer', nome: 'Lazer', pai_id: null, essencial: false },
  { id: 'mercado', nome: 'Mercado', pai_id: null, essencial: null },
];
let n = 0;
const gasto = (valor, data, categoria_id = null, forma_pagamento = 'pix', extra = {}) => (
  { id: String(++n), valor_centavos: valor, data, categoria_id, forma_pagamento, deleted_at: null, ...extra }
);

test('porCategoria: subcategoria soma na principal, sem categoria entra no ranking', () => {
  const gastos = [gasto(1000, '2026-12-01', 'luz'), gasto(500, '2026-12-02', 'agua'), gasto(300, '2026-12-03', 'casa'),
    gasto(2000, '2026-12-03'), gasto(100, '2026-12-04', 'lazer')];
  const r = porCategoria(gastos, categorias);
  assert.deepEqual(r.map((i) => [i.id, i.centavos]), [['sem-categoria', 2000], ['casa', 1800], ['lazer', 100]]);
  assert.equal(r[0].nome, 'Sem categoria');
  assert.equal(r[0].fracao, 2000 / 3900);
});

test('porCategoria: agrupa o resto em "Outras (N)"', () => {
  const gastos = [gasto(400, '2026-12-01', 'casa'), gasto(300, '2026-12-01', 'lazer'), gasto(200, '2026-12-01', 'mercado'),
    gasto(100, '2026-12-01')];
  const r = porCategoria(gastos, categorias, 2);
  assert.deepEqual(r.map((i) => [i.id, i.nome, i.centavos]), [
    ['casa', 'Casa', 400], ['lazer', 'Lazer', 300], ['outras', 'Outras (2)', 300],
  ]);
  assert.deepEqual(porCategoria([], categorias), []);
});

test('essencialOuNao: subcategoria herda da principal; sem categoria e sem classificação juntas', () => {
  const gastos = [gasto(1000, '2026-12-01', 'luz'), gasto(500, '2026-12-01', 'lazer'), gasto(200, '2026-12-01', 'mercado'),
    gasto(50, '2026-12-01', 'mercado'), gasto(70, '2026-12-01')];
  assert.deepEqual(essencialOuNao(gastos, categorias), {
    essencial: 1000, naoEssencial: 500, semClassificacao: 320, categoriasSemClassificacao: 1,
  });
});

test('ondeMaisSeGasta: por subcategoria; gasto direto na principal conta como ela', () => {
  const gastos = [gasto(1000, '2026-12-01', 'luz'), gasto(1500, '2026-12-01', 'casa'), gasto(500, '2026-12-01', 'agua'),
    gasto(100, '2026-12-01', 'lazer')];
  const r = ondeMaisSeGasta(gastos, categorias, 3);
  assert.deepEqual(r, [
    { id: 'casa', nome: 'Casa', nomeCategoria: '', centavos: 1500 },
    { id: 'luz', nome: 'Luz', nomeCategoria: 'Casa', centavos: 1000 },
    { id: 'agua', nome: 'Água', nomeCategoria: 'Casa', centavos: 500 },
  ]);
});

test('resumo do mês corrente: compara com os mesmos dias do mês anterior, média e projeção', () => {
  const gastos = [
    gasto(3000, '2026-12-02'), gasto(1000, '2026-12-07'), gasto(9999, '2026-12-08'),
    gasto(1000, '2026-11-03'), gasto(1000, '2026-11-07'), gasto(5000, '2026-11-08'),
  ];
  const r2 = resumo(gastos.filter((g) => g.data !== '2026-12-08'), '2026-12', '2026-12-07');
  assert.equal(r2.total, 4000);
  assert.equal(r2.anterior, 2000);
  assert.equal(r2.variacao, 100);
  assert.equal(r2.mediaDia, Math.round(4000 / 7));
  assert.equal(r2.projecao, 4000 + 5000); // + o que novembro gastou depois do dia 7
  const semAnterior = resumo([gasto(3000, '2026-12-02'), gasto(1000, '2026-12-07')], '2026-12', '2026-12-07');
  assert.equal(semAnterior.projecao, 4000 + Math.round(4000 * 24 / 7)); // sem novembro: média diária
});

test('resumo: dia 31 contra mês de 30 dias compara até o último dia dele', () => {
  const gastos = [gasto(100, '2026-12-31'), gasto(400, '2026-11-30'), gasto(100, '2026-11-01')];
  const r = resumo(gastos, '2026-12', '2026-12-31');
  assert.equal(r.anterior, 500);
  assert.equal(r.projecao, 100);
  assert.equal(rotuloComparacao('2026-12', '2026-12-31'), '1–30 de novembro');
  assert.equal(rotuloComparacao('2026-12', '2026-12-07'), '1–7 de novembro');
});

test('resumo: mês passado (anterior inteiro, sem projeção), futuro e ano', () => {
  const gastos = [gasto(3000, '2026-10-10'), gasto(1000, '2026-09-30'), gasto(2000, '2026-09-01'),
    gasto(600, '2025-05-05'), gasto(900, '2025-12-30'), gasto(1000, '2026-03-03')];
  const passado = resumo(gastos, '2026-10', '2026-12-07');
  assert.deepEqual(passado, { total: 3000, anterior: 3000, variacao: 0, mediaDia: Math.round(3000 / 31), projecao: null });
  assert.deepEqual(resumo(gastos, '2027-02', '2026-12-07'), { total: 0, anterior: 0, variacao: null, mediaDia: 0, projecao: null });
  const ano = resumo(gastos, '2026', '2026-12-07');
  assert.equal(ano.total, 7000);
  assert.equal(ano.anterior, 600); // 2025 só até 7 de dezembro
  assert.equal(ano.projecao, null);
  assert.equal(ano.mediaDia, Math.round(7000 / 341));
  assert.equal(rotuloComparacao('2026', '2026-12-07'), '1 jan–7 dez de 2025');
  assert.equal(rotuloComparacao('2025', '2026-12-07'), '2024');
  assert.equal(rotuloComparacao('2026-10', '2026-12-07'), 'setembro');
});

test('tendencia: 6 meses, mês parcial e futuro fora da média', () => {
  const gastos = [gasto(1000, '2026-08-01'), gasto(3000, '2026-10-01'), gasto(500, '2026-12-01')];
  const r = tendencia(gastos, '2026-12', '2026-12-07');
  assert.deepEqual(r.meses.map((m) => m.mes), ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
  assert.deepEqual(r.meses.map((m) => m.parcial), [false, false, false, false, false, true]);
  assert.equal(r.media, 2000); // 1000 e 3000; meses sem gasto e o parcial ficam de fora
  const ano = tendencia(gastos, '2026', '2026-12-07');
  assert.equal(ano.meses.length, 12);
  const meio = tendencia(gastos, '2026', '2026-10-15');
  assert.deepEqual(meio.meses.slice(9).map((m) => [m.centavos, m.parcial, m.futuro]), [[3000, true, false], [0, false, true], [0, false, true]]);
  assert.equal(tendencia([], '2026-12', '2026-12-07').media, null);
});

test('ritmo: acumulado por dia e diferença contra o mês anterior no mesmo dia', () => {
  const gastos = [gasto(100, '2026-12-02'), gasto(200, '2026-12-04'), gasto(900, '2026-12-06'),
    gasto(50, '2026-11-01'), gasto(50, '2026-11-03'), gasto(1000, '2026-11-20')];
  const r = ritmo(gastos, '2026-12', '2026-12-04');
  assert.deepEqual(r.atual, [0, 100, 100, 300]);
  assert.equal(r.anterior.length, 30);
  assert.equal(r.anterior[2], 100);
  assert.equal(r.diferenca, 300 - 100);
  const passado = ritmo(gastos, '2026-12', '2027-01-10');
  assert.equal(passado.atual.length, 31);
  assert.equal(passado.diferenca, 1200 - 1100); // dia 31 contra o último dia de novembro
  assert.deepEqual(ritmo(gastos, '2027-03', '2026-12-07').atual, []);
});

test('porPagamento: ordem decrescente, sem zerados', () => {
  const gastos = [gasto(100, '2026-12-01', null, 'debito'), gasto(300, '2026-12-01', null, 'pix'), gasto(100, '2026-12-01', null, 'pix')];
  assert.deepEqual(porPagamento(gastos).map((i) => [i.id, i.centavos, i.fracao]), [['pix', 400, 0.8], ['debito', 100, 0.2]]);
  assert.deepEqual(porPagamento([]), []);
});

test('excluídos ficam de fora', () => {
  const gastos = [gasto(100, '2026-12-01', 'casa'), gasto(900, '2026-12-01', 'casa', 'pix', { deleted_at: 'x' })];
  assert.equal(porCategoria(gastos, categorias)[0].centavos, 100);
  assert.equal(resumo(gastos, '2026-12', '2026-12-07').total, 100);
});

test('formatação de valores', () => {
  assert.equal(valorCurto(985000), '9,9 mil');
  assert.equal(valorCurto(1000000), '10 mil');
  assert.equal(valorCurto(85000), '850');
  assert.equal(valorCurto(0), '0');
  assert.equal(valorInteiro(941800).replace(/\s/g, ' '), 'R$ 9.418');
});
