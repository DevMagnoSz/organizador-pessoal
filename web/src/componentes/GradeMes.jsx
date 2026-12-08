import { chaveDia, diasCobertos, ehPeriodo, montarSemanas } from '../dominio/calendario.js';
import { corDaAtividade } from '../dominio/coresAtividade.js';
import { mesmoDia } from '../dominio/datas.js';
import './GradeMes.css';

const LETRAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const MAX_ETIQUETAS = 3;
const ALTURA_FAIXA = 18; // 16px da etiqueta + 2px de respiro
const formatoDia = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

function descreverDia(dia, atividades) {
  if (atividades.length === 0) return `${formatoDia.format(dia)}, nenhuma atividade`;
  const total = `${atividades.length} ${atividades.length === 1 ? 'atividade' : 'atividades'}`;
  return `${formatoDia.format(dia)}, ${total}: ${atividades.map((a) => a.titulo).join(', ')}`;
}

// Até 3 linhas por dia, já descontadas as faixas dos períodos; com excesso, a última linha vira "+N".
function Etiquetas({ atividades, faixas }) {
  const linhas = MAX_ETIQUETAS - faixas;
  if (linhas <= 0) return null;
  const excedeu = atividades.length > linhas;
  const visiveis = atividades.slice(0, excedeu ? linhas - 1 : linhas);
  return (
    <span className="grade-mes__etiquetas" aria-hidden="true" style={{ marginTop: faixas * ALTURA_FAIXA }}>
      {visiveis.map((atividade) => (
        <span key={atividade.id} className="grade-mes__etiqueta" style={{ '--cor': `var(--cor-atividade-${corDaAtividade(atividade)})` }}>
          {atividade.titulo}
        </span>
      ))}
      {excedeu && <span className="grade-mes__mais">+{atividades.length - visiveis.length}</span>}
    </span>
  );
}

// Trechos dos períodos que tocam a semana, em faixas sem sobreposição (guloso, por início).
// ponytail: no máximo 3 faixas; períodos além disso só aparecem no aria-label do dia.
function faixasDaSemana(semana, porDia) {
  const periodos = new Map();
  for (const dia of semana) {
    for (const a of dia ? porDia.get(chaveDia(dia)) ?? [] : []) if (ehPeriodo(a)) periodos.set(a.id, a);
  }
  const trechos = [...periodos.values()].sort((a, b) => new Date(a.inicio) - new Date(b.inicio)).map((a) => {
    const chaves = diasCobertos(a).map(chaveDia);
    const colunas = semana.flatMap((d, i) => (d && chaves.includes(chaveDia(d)) ? [i] : []));
    const [ini, fim] = [colunas[0], colunas.at(-1)];
    return { a, ini, fim, comeca: chaveDia(semana[ini]) === chaves[0], termina: chaveDia(semana[fim]) === chaves.at(-1) };
  });
  const faixas = [];
  for (const t of trechos) {
    const faixa = faixas.findIndex((ocupado) => ocupado < t.ini);
    if (faixa >= 0) faixas[faixa] = t.fim;
    else faixas.push(t.fim);
    t.faixa = faixa >= 0 ? faixa : faixas.length - 1;
  }
  return trechos.filter((t) => t.faixa < MAX_ETIQUETAS);
}

export function GradeMes({ ano, mes, agora, diaSelecionado, porDia, aoSelecionarDia }) {
  const inicioDeHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());

  return (
    <div className="grade-mes">
      <div className="grade-mes__semana" aria-hidden="true">
        {LETRAS_SEMANA.map((letra, i) => <span key={i}>{letra}</span>)}
      </div>
      {montarSemanas(ano, mes).map((semana, s) => {
        const trechos = faixasDaSemana(semana, porDia);
        const faixas = trechos.reduce((max, t) => Math.max(max, t.faixa + 1), 0);
        return (
          <div key={s} className="grade-mes__dias">
            {semana.map((dia, i) => {
              if (!dia) return <span key={i} />;
              const atividades = porDia.get(chaveDia(dia)) ?? [];
              const classes = ['grade-mes__dia'];
              if (dia < inicioDeHoje) classes.push('grade-mes__dia--passado');
              if (mesmoDia(dia, agora)) classes.push('grade-mes__dia--hoje');
              return (
                <button
                  key={i}
                  type="button"
                  className={classes.join(' ')}
                  aria-label={descreverDia(dia, atividades)}
                  aria-pressed={mesmoDia(dia, diaSelecionado)}
                  onClick={() => aoSelecionarDia(dia)}
                >
                  <span className="grade-mes__numero">{dia.getDate()}</span>
                  <Etiquetas atividades={atividades.filter((a) => !ehPeriodo(a))} faixas={faixas} />
                </button>
              );
            })}
            {trechos.length > 0 && (
              <div className="grade-mes__faixas" aria-hidden="true">
                {trechos.map(({ a, ini, fim, comeca, termina, faixa }) => (
                  <span
                    key={a.id}
                    className={`grade-mes__barra${comeca ? ' grade-mes__barra--inicio' : ''}${termina ? ' grade-mes__barra--fim' : ''}`}
                    style={{ gridColumn: `${ini + 1} / ${fim + 2}`, gridRow: faixa + 1, background: `var(--cor-atividade-${corDaAtividade(a)})` }}
                  >
                    {a.titulo}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
