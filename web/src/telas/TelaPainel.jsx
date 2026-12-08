import { useMemo, useState } from 'react';
import { deslocarMes, formatarValor, hojeLocal, noPeriodo, nomeMes, total } from '../dominio/financas.js';
import {
  essencialOuNao, mesPorExtenso, ondeMaisSeGasta, porCategoria, porPagamento, resumo, ritmo, rotuloComparacao,
  tendencia, valorInteiro,
} from '../dominio/painel.js';
import { Segmentos } from '../componentes/financas/Segmentos.jsx';
import { BarraEmpilhada } from '../componentes/painel/BarraEmpilhada.jsx';
import { GraficoLinha } from '../componentes/painel/GraficoLinha.jsx';
import { GraficoRosca } from '../componentes/painel/GraficoRosca.jsx';
import { GraficoTendencia } from '../componentes/painel/GraficoTendencia.jsx';
import './TelaPainel.css';

const PERIODOS = [{ id: 'mes', nome: 'Mês' }, { id: 'ano', nome: 'Ano' }];
const CORES = [
  'var(--cor-atividade-padrao)', 'var(--cor-atividade-petroleo)', 'var(--cor-atividade-ambar)',
  'var(--cor-atividade-azul)', 'var(--cor-atividade-terracota)', 'var(--cor-atividade-grafite)',
];
const COR_PAGAMENTO = { pix: CORES[0], credito: CORES[1], debito: CORES[2] };

const percentual = (fracao) => `${Math.round(fracao * 100)}%`;
const descreverItens = (itens) => itens.map((i) => `${i.nome} ${formatarValor(i.centavos)}`).join('; ');

function Cartao({ titulo, children }) {
  return (
    <section className="painel__cartao">
      <h2 className="painel__titulo-cartao">{titulo}</h2>
      {children}
    </section>
  );
}

// Uma linha da legenda: marca de cor, nome, % e valor. Com `aoAbrir` vira botão.
function LinhaLegenda({ cor, nome, fracao, centavos, aoAbrir }) {
  const conteudo = (
    <>
      <span className="painel__marca" style={{ background: cor }} aria-hidden="true" />
      <span className="painel__legenda-nome">{nome}</span>
      <span className="painel__legenda-pct">{percentual(fracao)}</span>
      <span className="painel__legenda-valor">{formatarValor(centavos)}</span>
    </>
  );
  return (
    <li>
      {aoAbrir
        ? <button type="button" className="painel__legenda-linha" onClick={aoAbrir}>{conteudo}</button>
        : <div className="painel__legenda-linha">{conteudo}</div>}
    </li>
  );
}

function Variacao({ valor, rotulo }) {
  if (valor === null) return null;
  if (valor === 0) return <p className="painel__variacao">Igual a {rotulo}</p>;
  return (
    <p className={`painel__variacao${valor > 0 ? ' painel__variacao--alta' : ''}`}>
      {valor > 0 ? '↑' : '↓'} {Math.abs(valor)}% contra {rotulo}
    </p>
  );
}

export function TelaPainel({ gastos, categorias, carregado, erro, agora, aoTentarDeNovo, aoAbrirCategoria, aoClassificar }) {
  const hoje = hojeLocal(agora);
  const [tipo, setTipo] = useState('mes');
  const [mes, setMes] = useState(hoje.slice(0, 7));
  const ehMes = tipo === 'mes';
  const periodo = ehMes ? mes : mes.slice(0, 4);
  const corrente = hoje.startsWith(periodo);
  const passo = ehMes ? 1 : 12;

  const dados = useMemo(() => {
    const doPeriodo = noPeriodo(gastos, periodo);
    return {
      quantidade: doPeriodo.length,
      total: total(doPeriodo),
      resumo: resumo(gastos, periodo, hoje),
      categorias: porCategoria(doPeriodo, categorias),
      essencial: essencialOuNao(doPeriodo, categorias),
      onde: ondeMaisSeGasta(doPeriodo, categorias),
      tendencia: tendencia(gastos, periodo, hoje),
      ritmo: ehMes ? ritmo(gastos, periodo, hoje) : null,
      pagamento: porPagamento(doPeriodo),
    };
  }, [gastos, categorias, periodo, hoje, ehMes]);

  const nomePeriodo = ehMes ? nomeMes(periodo) : periodo;
  const abrirCategoria = (id) => aoAbrirCategoria(id, ehMes ? periodo : corrente ? hoje.slice(0, 7) : `${periodo}-12`);

  const { resumo: r, ritmo: ri, essencial: e } = dados;
  const categoriasCor = dados.categorias.map((c, i) => ({ ...c, cor: CORES[i % CORES.length] }));
  const partesEssencial = [
    { id: 'essencial', nome: 'Essencial', centavos: e.essencial, cor: 'var(--accent)' },
    { id: 'nao', nome: 'Não essencial', centavos: e.naoEssencial, cor: 'var(--cor-atividade-ambar)' },
    { id: 'sem', nome: 'Sem classificação', centavos: e.semClassificacao, cor: 'var(--muted)' },
  ].filter((p) => p.centavos > 0).map((p) => ({ ...p, fracao: p.centavos / dados.total }));
  const maiorOnde = dados.onde[0]?.centavos ?? 1;
  const pagamento = dados.pagamento.map((p) => ({ ...p, cor: COR_PAGAMENTO[p.id] ?? CORES[5] }));
  const mesesTendencia = dados.tendencia.meses.length;
  const mesAnterior = mesPorExtenso(deslocarMes(periodo, -1));
  const mostrarRitmo = ri && (ri.atual.some((v) => v > 0) || ri.anterior.at(-1) > 0);

  return (
    <div className="painel">
      <div className="painel__corpo">
        <h1 className="painel__titulo">Painel</h1>
        <Segmentos rotulo="Período" opcoes={PERIODOS} valor={tipo} aoMudar={setTipo} />
        <div className="painel__seletor">
          <button type="button" aria-label={ehMes ? 'Mês anterior' : 'Ano anterior'} onClick={() => setMes(deslocarMes(mes, -passo))}>‹</button>
          <span>{nomePeriodo}</span>
          <button type="button" aria-label={ehMes ? 'Próximo mês' : 'Próximo ano'} onClick={() => setMes(deslocarMes(mes, passo))}>›</button>
        </div>

        {erro && (
          <div role="alert" className="painel__aviso">
            <p>{erro}</p>
            <button type="button" onClick={aoTentarDeNovo}>Tentar de novo</button>
          </div>
        )}

        {carregado && !erro && dados.quantidade === 0 && (
          <p className="painel__vazio">Nenhum gasto em {ehMes ? mesPorExtenso(periodo) : periodo}. Lance gastos na aba Finanças.</p>
        )}

        {carregado && !erro && dados.quantidade > 0 && (
          <>
            <section className="painel__cartao" aria-labelledby="painel-resumo">
              <h2 id="painel-resumo" className="painel__rotulo">{corrente ? 'Gasto até hoje' : 'Total'}</h2>
              <p className="painel__total">{formatarValor(r.total)}</p>
              <Variacao valor={r.variacao} rotulo={rotuloComparacao(periodo, hoje)} />
              <div className="painel__minis">
                <div className="painel__mini">
                  <span className="painel__rotulo">Média por dia</span>
                  <span className="painel__mini-valor">{formatarValor(r.mediaDia)}</span>
                </div>
                {r.projecao !== null && (
                  <div className="painel__mini">
                    <span className="painel__rotulo">Projeção do mês</span>
                    <span className="painel__mini-valor">{formatarValor(r.projecao)}</span>
                  </div>
                )}
              </div>
            </section>

            <Cartao titulo="Por categoria">
              <div className="painel__rosca">
                <GraficoRosca itens={categoriasCor} tamanho={200}
                  descricao={`Gasto por categoria: ${descreverItens(dados.categorias)}`}>
                  <span className="painel__rotulo">Total</span>
                  <span className="painel__rosca-valor">{valorInteiro(dados.total)}</span>
                </GraficoRosca>
              </div>
              <ul className="painel__legenda">
                {categoriasCor.map((c) => (
                  <LinhaLegenda key={c.id} cor={c.cor} nome={c.nome} fracao={c.fracao} centavos={c.centavos}
                    aoAbrir={c.id === 'outras' ? undefined : () => abrirCategoria(c.id)} />
                ))}
              </ul>
            </Cartao>

            <Cartao titulo="Essencial ou não">
              <div className="painel__essencial">
                <GraficoRosca itens={partesEssencial} tamanho={128} cheia
                  descricao={`Essencial ou não: ${descreverItens(partesEssencial)}`} />
                <ul className="painel__legenda">
                  {partesEssencial.map((p) => <LinhaLegenda key={p.id} {...p} />)}
                </ul>
              </div>
              {e.categoriasSemClassificacao > 0 && (
                <button type="button" className="painel__link" onClick={aoClassificar}>
                  Classificar categorias ({e.categoriasSemClassificacao} sem classificação) ›
                </button>
              )}
            </Cartao>

            <Cartao titulo="Onde mais se gasta">
              <ul className="painel__barras">
                {dados.onde.map((o) => (
                  <li key={o.id} className="painel__barra-item">
                    <span className="painel__barra-nome">
                      {o.nome}
                      {o.nomeCategoria && <span className="painel__barra-meta">{o.nomeCategoria}</span>}
                    </span>
                    <span className="painel__barra-valor">{formatarValor(o.centavos)}</span>
                    <span className="painel__barra-trilho" aria-hidden="true">
                      <span className="painel__barra-preench" style={{ width: `${(o.centavos / maiorOnde) * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            </Cartao>

            <Cartao titulo={`Tendência · ${mesesTendencia} meses`}>
              <GraficoTendencia meses={dados.tendencia.meses} media={dados.tendencia.media}
                descricao={`Gasto por mês: ${dados.tendencia.meses.filter((m) => !m.futuro).map((m) => `${nomeMes(m.mes)} ${formatarValor(m.centavos)}`).join('; ')}`} />
              {dados.tendencia.media !== null && (
                <p className="painel__nota">Média dos meses fechados: {valorInteiro(dados.tendencia.media)}</p>
              )}
            </Cartao>

            {mostrarRitmo && (
              <Cartao titulo="Ritmo do mês">
                {ri.atual.length > 0 && (
                  <p className="painel__frase">
                    {ri.diferenca === 0
                      ? `Igual a ${mesAnterior} no mesmo dia.`
                      : `${valorInteiro(Math.abs(ri.diferenca))} ${ri.diferenca > 0 ? 'acima' : 'abaixo'} de ${mesAnterior} no mesmo dia.`}
                  </p>
                )}
                <GraficoLinha atual={ri.atual} anterior={ri.anterior}
                  dias={new Date(Number(periodo.slice(0, 4)), Number(periodo.slice(5)), 0).getDate()}
                  descricao={`Gasto acumulado no mês contra ${mesAnterior}`} />
                <p className="painel__legenda-linhas">
                  <span><i className="painel__traco painel__traco--atual" aria-hidden="true" /> {mesPorExtenso(periodo)}</span>
                  <span><i className="painel__traco painel__traco--anterior" aria-hidden="true" /> {mesAnterior}</span>
                </p>
              </Cartao>
            )}

            <Cartao titulo="Forma de pagamento">
              <BarraEmpilhada itens={pagamento} descricao={`Forma de pagamento: ${descreverItens(pagamento)}`} />
              <ul className="painel__legenda">
                {pagamento.map((p) => <LinhaLegenda key={p.id} {...p} />)}
              </ul>
            </Cartao>
          </>
        )}
      </div>
    </div>
  );
}
