import './BarraEmpilhada.css';

// itens = [{ id, centavos, cor }]: uma barra de 100% dividida em proporção ao valor.
export function BarraEmpilhada({ itens, descricao }) {
  return (
    <div className="barra-empilhada" role="img" aria-label={descricao}>
      {itens.map((i) => (
        <span key={i.id} className="barra-empilhada__parte" style={{ flexGrow: i.centavos, background: i.cor }} />
      ))}
    </div>
  );
}
