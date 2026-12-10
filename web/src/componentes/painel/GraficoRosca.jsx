import './GraficoRosca.css';

// itens = [{ id, centavos, cor }] (cor = valor CSS, ex.: 'var(--accent)').
// `children` fica no furo da rosca. Quem usa descreve o gráfico em `descricao` (role="img").
export function GraficoRosca({ itens, tamanho, descricao, children }) {
  const soma = itens.reduce((s, i) => s + i.centavos, 0) || 1;
  let acumulado = 0;
  const fatias = itens.map((i) => {
    const de = (acumulado / soma) * 100;
    acumulado += i.centavos;
    return `${i.cor} ${de}% ${(acumulado / soma) * 100}%`;
  });
  return (
    <div className="grafico-rosca" role="img" aria-label={descricao}
      style={{ '--tamanho': `${tamanho}px`, background: `conic-gradient(${fatias.join(', ')})` }}>
      <span className="grafico-rosca__furo">{children}</span>
    </div>
  );
}
