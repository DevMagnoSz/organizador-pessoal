import './BarraAbas.css';

const ABAS = [
  { id: 'painel', nome: 'Painel', icone: <><path d="M4 20v-7M10 20V8M16 20v-9M21 20H3" /><circle cx="18.5" cy="5.5" r="2.5" /></> },
  { id: 'agenda', nome: 'Agenda', icone: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></> },
  { id: 'financas', nome: 'Finanças', icone: <><rect x="2.5" y="5" width="19" height="14" rx="3" /><path d="M2.5 10h19M6.5 15h4" /></> },
  { id: 'senhas', nome: 'Senhas', icone: <><circle cx="8" cy="12" r="4" /><path d="M12 12h9M18 12v3M21 12v2" /></> },
  { id: 'ajustes', nome: 'Ajustes', icone: <><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></> },
];

export function BarraAbas({ abaAtual, aoMudarAba }) {
  return (
    <nav className="barra-abas" aria-label="Navegação">
      {ABAS.map((aba) => (
        <button
          key={aba.id}
          type="button"
          className="barra-abas__aba"
          aria-current={aba.id === abaAtual ? 'page' : undefined}
          onClick={() => aoMudarAba(aba.id)}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            {aba.icone}
          </svg>
          {aba.nome}
        </button>
      ))}
    </nav>
  );
}
