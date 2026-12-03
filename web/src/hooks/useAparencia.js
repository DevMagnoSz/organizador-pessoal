import { useState } from 'react';

// Tema claro ou escuro (Ajustes → Aparência). A escolha fica em localStorage (`aparencia`), fora do backup.
// Na 1ª abertura vale o tema do aparelho: o script do index.html aplica antes do React, sem piscar.
const CHAVE = 'aparencia';
const COR_BARRA = { claro: '#f2f2f7', escuro: '#000000' }; // = --bg de cada tema (tokens.css)

function aplicar(tema) {
  document.documentElement.dataset.tema = tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_BARRA[tema]);
}

export function useAparencia() {
  const [tema, setTema] = useState(() => document.documentElement.dataset.tema || 'claro');

  function mudar(novo) {
    try { localStorage.setItem(CHAVE, novo); } catch { /* sem localStorage: vale só nesta sessão */ }
    aplicar(novo);
    setTema(novo);
  }

  return { tema, mudar };
}
