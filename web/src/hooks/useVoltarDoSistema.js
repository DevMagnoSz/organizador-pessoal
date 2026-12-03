import { useEffect, useRef } from 'react';

// Pilha (nível de módulo) dos itens abertos; o voltar do sistema fecha o mais recente.
const pilha = [];
let ignorar = 0; // popstates gerados por nós mesmos (item fechado pela UI)

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (ignorar > 0) { ignorar -= 1; return; }
    pilha.pop()?.aoVoltar.current();
  });
}

// Enquanto `aberto`, o voltar do sistema (Android) chama `aoVoltar` em vez de sair do app.
export function useVoltarDoSistema(aberto, aoVoltar) {
  const aoVoltarRef = useRef(aoVoltar);
  aoVoltarRef.current = aoVoltar;
  const estado = useRef({ item: null, timer: null });

  useEffect(() => {
    if (!aberto) return undefined;
    const e = estado.current;
    if (e.timer) {
      // StrictMode: cleanup e efeito seguidos — reaproveita a entrada em vez de empilhar outra.
      clearTimeout(e.timer);
      e.timer = null;
    } else {
      e.item = { aoVoltar: aoVoltarRef };
      history.pushState({ voltar: true }, '');
    }
    pilha.push(e.item);
    return () => {
      const i = pilha.indexOf(e.item);
      if (i === -1) return; // já consumido pelo popstate
      pilha.splice(i, 1);
      e.timer = setTimeout(() => { e.timer = null; ignorar += 1; history.back(); }, 0);
    };
  }, [aberto]);
}
