// Painel de Finanças: números e séries dos gráficos. Funções puras, dinheiro em centavos inteiros.
// periodo = 'AAAA-MM' (mês) ou 'AAAA' (ano); hoje = 'AAAA-MM-DD' local. Gastos excluídos (deleted_at) são ignorados.
import {
  agrupar, deslocarMes, noPeriodo, nomeMes, nomeMesCurto, raizDe, total,
} from './financas.js';
import { variacao } from './resumoFinancas.js';

const dois = (n) => String(n).padStart(2, '0');
const diasDoMes = (mes) => new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0).getDate();
const diasDoAno = (ano) => (diasDoMes(`${ano}-02`) === 29 ? 366 : 365);
const diaDoAno = (data) => {
  const [a, m, d] = data.split('-').map(Number);
  return Math.round((Date.UTC(a, m - 1, d) - Date.UTC(a, 0, 1)) / 86400000) + 1;
};
const ativos = (gastos) => gastos.filter((g) => !g.deleted_at);
const somaItens = (itens) => itens.reduce((s, i) => s + i.centavos, 0);
const porValorDesc = (a, b) => b.centavos - a.centavos;

// Em que pé está o período em relação a hoje: 'corrente' | 'passado' | 'futuro'.
function situacao(periodo, hoje) {
  const atual = hoje.slice(0, periodo.length);
  if (periodo === atual) return 'corrente';
  return periodo < atual ? 'passado' : 'futuro';
}

// Período anterior e, no corrente, a última data dele que entra na comparação ('' = inteiro).
function janelaAnterior(periodo, hoje) {
  const corrente = situacao(periodo, hoje) === 'corrente';
  if (periodo.length === 7) {
    const anterior = deslocarMes(periodo, -1);
    return { anterior, ate: corrente ? `${anterior}-${dois(Math.min(Number(hoje.slice(8)), diasDoMes(anterior)))}` : '' };
  }
  const anterior = String(Number(periodo) - 1);
  return { anterior, ate: corrente ? `${anterior}-${hoje.slice(5)}` : '' };
}

export function resumo(gastos, periodo, hoje) {
  const estado = situacao(periodo, hoje);
  const atual = total(noPeriodo(ativos(gastos), periodo));
  const { anterior: periodoAnterior, ate } = janelaAnterior(periodo, hoje);
  const anterior = total(noPeriodo(ativos(gastos), periodoAnterior).filter((g) => !ate || g.data <= ate));
  const mes = periodo.length === 7;
  const diasTotais = mes ? diasDoMes(periodo) : diasDoAno(periodo);
  const decorridos = estado === 'corrente' ? (mes ? Number(hoje.slice(8)) : diaDoAno(hoje)) : diasTotais;

  const mediaDia = estado === 'futuro' ? 0 : Math.round(atual / decorridos);
  // Projeção só no mês corrente: gasto até hoje + o que o mês anterior gastou depois do mesmo dia (contas fixas
  // do começo do mês não inflam a conta). Sem gasto no mês anterior: média diária × dias que faltam.
  let projecao = null;
  if (mes && estado === 'corrente') {
    const restoAnterior = total(noPeriodo(ativos(gastos), periodoAnterior)) - anterior;
    const temAnterior = noPeriodo(ativos(gastos), periodoAnterior).length > 0;
    projecao = atual + (temAnterior ? restoAnterior : Math.round(atual * (diasTotais - decorridos) / decorridos));
  }
  return {
    total: atual, anterior, variacao: estado === 'futuro' ? null : variacao(atual, anterior), mediaDia, projecao,
  };
}

export const mesPorExtenso = (mes) => nomeMes(mes).split(' de ')[0].toLowerCase();

// Texto depois de "contra": o trecho do período anterior usado na comparação.
export function rotuloComparacao(periodo, hoje) {
  const corrente = situacao(periodo, hoje) === 'corrente';
  const { anterior, ate } = janelaAnterior(periodo, hoje);
  if (periodo.length === 7) {
    if (!corrente) return mesPorExtenso(anterior);
    const dia = Number(ate.slice(8));
    return `${dia === 1 ? '1' : `1–${dia}`} de ${mesPorExtenso(anterior)}`;
  }
  if (!corrente) return anterior;
  return `1 jan–${Number(hoje.slice(8))} ${nomeMesCurto(hoje.slice(0, 7))} de ${anterior}`;
}

// `gastos` já do período. Maiores categorias principais (subcategoria soma na principal) + "Outras (N)".
export function porCategoria(gastos, categorias, limite = 5) {
  const lista = ativos(gastos);
  const soma = total(lista);
  const itens = agrupar(lista, 'categoria', categorias)
    .map((g) => ({ id: g.chave, nome: g.nome, centavos: g.total }))
    .sort(porValorDesc);
  const principais = itens.slice(0, limite);
  const resto = itens.slice(limite);
  if (resto.length === 1) principais.push(resto[0]); // uma só: mostra o nome dela
  else if (resto.length) principais.push({ id: 'outras', nome: `Outras (${resto.length})`, centavos: somaItens(resto) });
  return principais.map((i) => ({ ...i, fracao: soma ? i.centavos / soma : 0 }));
}

// `gastos` já do período. Subcategoria usa o `essencial` da principal; sem categoria = sem classificação.
export function essencialOuNao(gastos, categorias) {
  const r = { essencial: 0, naoEssencial: 0, semClassificacao: 0, categoriasSemClassificacao: 0 };
  const pendentes = new Set();
  for (const g of ativos(gastos)) {
    const raiz = raizDe(g.categoria_id, categorias);
    const valor = categorias.find((c) => c.id === raiz)?.essencial ?? null;
    if (valor === true) r.essencial += g.valor_centavos;
    else if (valor === false) r.naoEssencial += g.valor_centavos;
    else {
      r.semClassificacao += g.valor_centavos;
      if (raiz) pendentes.add(raiz);
    }
  }
  r.categoriasSemClassificacao = pendentes.size;
  return r;
}

// `gastos` já do período. Por subcategoria; gasto direto numa principal conta como a própria principal.
export function ondeMaisSeGasta(gastos, categorias, limite = 5) {
  return agrupar(ativos(gastos), 'subcategoria', categorias)
    .map((g) => {
      const c = categorias.find((x) => x.id === g.chave);
      const pai = c?.pai_id && categorias.find((x) => x.id === c.pai_id);
      return { id: g.chave, nome: c ? c.nome : g.nome, nomeCategoria: pai ? pai.nome : '', centavos: g.total };
    })
    .sort(porValorDesc)
    .slice(0, limite);
}

// Mês → 6 meses terminando no do período; Ano → os 12 do ano. Todos os gastos (não só do período).
// media = dos meses fechados COM gasto (mês zerado costuma ser anterior ao uso do app e puxaria a média para baixo); null se nenhum.
export function tendencia(gastos, periodo, hoje) {
  const atual = hoje.slice(0, 7);
  const chaves = periodo.length === 7
    ? Array.from({ length: 6 }, (_, i) => deslocarMes(periodo, i - 5))
    : Array.from({ length: 12 }, (_, i) => `${periodo}-${dois(i + 1)}`);
  const meses = chaves.map((mes) => {
    const futuro = mes > atual;
    return { mes, centavos: futuro ? 0 : total(noPeriodo(ativos(gastos), mes)), parcial: mes === atual, futuro };
  });
  const fechados = meses.filter((m) => !m.parcial && !m.futuro && m.centavos > 0);
  return { meses, media: fechados.length ? Math.round(somaItens(fechados) / fechados.length) : null };
}

// Acumulado por dia (índice 0 = dia 1).
function acumulado(gastos, mes, dias) {
  const porDia = Array(dias).fill(0);
  for (const g of noPeriodo(ativos(gastos), mes)) porDia[Number(g.data.slice(8, 10)) - 1] += g.valor_centavos;
  let soma = 0;
  return porDia.map((v) => (soma += v));
}

// Todos os gastos. Mês atual acumulado até hoje (ou inteiro, se já passou) contra o mês anterior inteiro.
export function ritmo(gastos, mes, hoje) {
  const estado = situacao(mes, hoje);
  const dias = diasDoMes(mes);
  const mostrados = estado === 'corrente' ? Number(hoje.slice(8)) : estado === 'passado' ? dias : 0;
  const anteriorMes = deslocarMes(mes, -1);
  const anterior = acumulado(gastos, anteriorMes, diasDoMes(anteriorMes));
  const atual = acumulado(gastos, mes, dias).slice(0, mostrados);
  // Mês anterior mais curto (30 contra 31): compara com o último dia dele.
  const diferenca = mostrados ? atual[mostrados - 1] - anterior[Math.min(mostrados, anterior.length) - 1] : 0;
  return { atual, anterior, diferenca };
}

// `gastos` já do período.
export function porPagamento(gastos) {
  const lista = ativos(gastos);
  const soma = total(lista);
  return agrupar(lista, 'forma')
    .map((g) => ({ id: g.chave, nome: g.nome, centavos: g.total, fracao: soma ? g.total / soma : 0 }))
    .filter((i) => i.centavos > 0);
}

const inteiro = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
// "R$ 9.418" (frases e médias).
export const valorInteiro = (centavos) => inteiro.format(Math.round(centavos / 100));

// Valor curto sobre as colunas: "850", "9,9 mil", "12 mil".
export function valorCurto(centavos) {
  const reais = Math.round(centavos / 100);
  if (reais < 1000) return String(reais);
  return `${(Math.round(reais / 100) / 10).toString().replace('.', ',')} mil`;
}
