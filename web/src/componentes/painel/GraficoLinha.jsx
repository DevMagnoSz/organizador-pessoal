import './GraficoLinha.css';

const LARGURA = 300;
const ALTURA = 110;
const MARGEM = 6;

// atual / anterior = acumulado por dia em centavos (índice 0 = dia 1); `dias` = dias do mês exibido.
// A linha do mês atual termina num ponto no último dia lançado.
export function GraficoLinha({ atual, anterior, dias, descricao }) {
  const total = Math.max(dias, anterior.length);
  const maior = Math.max(...atual, ...anterior, 1);
  const x = (i) => MARGEM + (i / (total - 1)) * (LARGURA - 2 * MARGEM);
  const y = (v) => ALTURA - MARGEM - (v / maior) * (ALTURA - 2 * MARGEM);
  const pontos = (serie) => serie.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const ultimo = atual.length - 1;

  return (
    <div className="grafico-linha">
      <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} role="img" aria-label={descricao}>
        <line className="grafico-linha__base" x1={MARGEM} x2={LARGURA - MARGEM} y1={ALTURA - MARGEM} y2={ALTURA - MARGEM} />
        <polyline className="grafico-linha__anterior" points={pontos(anterior)} />
        {ultimo > 0 && <polyline className="grafico-linha__atual" points={pontos(atual)} />}
        {ultimo >= 0 && <circle className="grafico-linha__ponto" cx={x(ultimo)} cy={y(atual[ultimo])} r="4" />}
      </svg>
      <div className="grafico-linha__eixo" aria-hidden="true">
        <span>dia 1</span><span>dia 15</span><span>dia {total}</span>
      </div>
    </div>
  );
}
