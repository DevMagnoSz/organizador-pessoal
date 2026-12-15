// Calendário mensal: funções puras, datas no fuso local.
const dois = (n) => String(n).padStart(2, '0');

export function chaveDia(data) {
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
}

// Semanas começando no domingo; posições fora do mês ficam null.
export function montarSemanas(ano, mes) {
  const dias = Array.from({ length: new Date(ano, mes, 1).getDay() }, () => null);
  const total = new Date(ano, mes + 1, 0).getDate();
  for (let dia = 1; dia <= total; dia++) dias.push(new Date(ano, mes, dia));
  while (dias.length % 7) dias.push(null);
  return Array.from({ length: dias.length / 7 }, (_, i) => dias.slice(i * 7, i * 7 + 7));
}

const meiaNoite = (iso) => { const d = new Date(iso); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };

// Último dia ocupado: no dia inteiro, `fim` já é a meia-noite do último dia; com horário, terminar à
// meia-noite não ocupa o dia seguinte (como no iPhone).
const ultimoDia = (a) => (a.dia_inteiro ? meiaNoite(a.fim) : meiaNoite(new Date(new Date(a.fim) - 1)));

// Período: termina num dia depois do início — dia inteiro com "Até" (Férias) ou com horário (Viagem 17/12 14:00 → 19/12 10:00).
// Não se repete: uma série que vira a noite (23:00–01:00) fica só no dia em que começa.
export const ehPeriodo = (a) => !!a.inicio && !!a.fim && !a.repeticao && ultimoDia(a) > meiaNoite(a.inicio);

// Dias (meia-noite local) que a atividade ocupa: o do início, ou todos os do período.
export function diasCobertos(a) {
  const primeiro = meiaNoite(a.inicio);
  if (!ehPeriodo(a)) return [primeiro];
  const ultimo = ultimoDia(a);
  const dias = [];
  for (let d = primeiro; d <= ultimo; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) dias.push(d);
  return dias;
}

// Posição de `dia` no período: { k: 1..n, n } (para "dia 4 de 11"); null fora dele ou se não for período.
export function posicaoNoPeriodo(a, dia) {
  if (!ehPeriodo(a)) return null;
  const dias = diasCobertos(a);
  const k = dias.findIndex((d) => chaveDia(d) === chaveDia(dia));
  return k < 0 ? null : { k: k + 1, n: dias.length };
}

// Atividades com início agrupadas por dia (chaveDia), cada lista ordenada por início. Um período entra em
// todos os dias que cobre.
export function agruparPorDia(atividades) {
  const porDia = new Map();
  const ordenadas = atividades.filter((a) => a.inicio).sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
  for (const atividade of ordenadas) {
    for (const dia of diasCobertos(atividade)) {
      const chave = chaveDia(dia);
      porDia.set(chave, [...(porDia.get(chave) ?? []), atividade]);
    }
  }
  return porDia;
}

const formatoMes = new Intl.DateTimeFormat('pt-BR', { month: 'long' });

export function nomeDoMes(ano, mes) {
  const nome = formatoMes.format(new Date(ano, mes, 1));
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

// Os 7 dias (domingo a sábado) da semana que contém `dia`.
export function diasDaSemana(dia) {
  const domingo = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() - dia.getDay());
  return Array.from({ length: 7 }, (_, i) => new Date(domingo.getFullYear(), domingo.getMonth(), domingo.getDate() + i));
}
