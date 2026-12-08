import { nomeMesCurto } from '../../dominio/financas.js';
import { valorCurto } from '../../dominio/painel.js';
import './GraficoTendencia.css';

// meses = [{ mes, centavos, parcial, futuro }]; media = centavos ou null (linha tracejada).
export function GraficoTendencia({ meses, media, descricao }) {
  const maior = Math.max(...meses.map((m) => m.centavos), media ?? 0, 1);
  return (
    <div className="grafico-tendencia" role="img" aria-label={descricao} style={{ '--maior': maior }}>
      <div className="grafico-tendencia__area">
        {media !== null && <span className="grafico-tendencia__media" style={{ '--valor': media }} />}
        {meses.map((m) => (
          <div key={m.mes} className="grafico-tendencia__coluna">
            <span className="grafico-tendencia__valor">{m.futuro ? '' : valorCurto(m.centavos)}</span>
            <span className={`grafico-tendencia__barra${m.parcial ? ' grafico-tendencia__barra--parcial' : ''}`}
              style={{ '--valor': m.centavos }} />
          </div>
        ))}
      </div>
      <div className="grafico-tendencia__rotulos">
        {meses.map((m) => <span key={m.mes}>{nomeMesCurto(m.mes)}</span>)}
      </div>
    </div>
  );
}
