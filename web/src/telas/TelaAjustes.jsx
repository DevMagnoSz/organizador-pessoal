import { useState } from 'react';
import { SecaoBackup } from '../componentes/SecaoBackup.jsx';
import { Segmentos } from '../componentes/financas/Segmentos.jsx';
import './TelaAjustes.css';

// No iPhone, `navigator.standalone` diz se o app abriu pela Tela de Início.
const abertoComoApp = () =>
  navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
const android = /android/i.test(navigator.userAgent);

const megabytes = (bytes) => (bytes / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

// backup: { ultimoBackup, protegido, gerarArquivo, salvarArquivo, restaurar } (hooks/useBackup.js)
// bloqueio: hooks/useBloqueioSenhas.js · aparencia: hooks/useAparencia.js
// armazenamento: null (carregando) ou { contagem: { atividades, senhas, gastos }, bytes: number|null }
export function TelaAjustes({ backup, bloqueio, armazenamento, aparencia }) {
  const [erroAparelho, setErroAparelho] = useState('');
  const ativarAparelho = () => {
    setErroAparelho('');
    bloqueio.ativarAparelho().catch(() => setErroAparelho('Não foi possível ativar o desbloqueio do aparelho. Tente de novo; o código continua valendo.'));
  };

  return (
    <main className="tela-ajustes">
      <h1>Ajustes</h1>

      {!abertoComoApp() && (
        <section>
          <h2 className="rotulo">Instalar no aparelho</h2>
          <p className="ajuda">
            {android
              ? 'No Chrome, toque em ⋮ e depois em “Instalar app”. A agenda abre em tela cheia, como um app.'
              : 'No Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”. A agenda abre em tela cheia, como um app.'}
          </p>
        </section>
      )}

      <section>
        <h2 className="rotulo">Aparência</h2>
        <Segmentos rotulo="Aparência" opcoes={[{ id: 'claro', nome: 'Claro' }, { id: 'escuro', nome: 'Escuro' }]}
          valor={aparencia.tema} aoMudar={aparencia.mudar} />
      </section>

      {bloqueio.configurado && bloqueio.aparelhoDisponivel && (
        <section>
          <h2 className="rotulo">Senhas</h2>
          <div className="cartao">
            {bloqueio.aparelhoAtivo
              ? <button type="button" className="linha-opcao" onClick={bloqueio.desativarAparelho}>Desativar desbloqueio do aparelho</button>
              : <button type="button" className="linha-opcao" onClick={ativarAparelho}>Ativar desbloqueio do aparelho</button>}
          </div>
          <p className="ajuda" aria-live="polite">{erroAparelho || 'Abre a aba Senhas com a digital, o rosto ou o PIN do aparelho, sem digitar o código.'}</p>
        </section>
      )}

      <SecaoBackup
        ultimoBackup={backup.ultimoBackup}
        protegido={backup.protegido}
        aoGerarArquivo={backup.gerarArquivo}
        aoSalvarArquivo={backup.salvarArquivo}
        aoRestaurar={backup.restaurar}
      />

      {armazenamento && (
        <section>
          <h2 className="rotulo">Armazenamento</h2>
          <div className="cartao">
            {[['Atividades', armazenamento.contagem.atividades], ['Senhas', armazenamento.contagem.senhas], ['Gastos', armazenamento.contagem.gastos]]
              .map(([nome, quantidade]) => (
                <div className="linha-medida" key={nome}>
                  <span>{nome}</span>
                  <span className="linha-medida__numero">{quantidade}</span>
                </div>
              ))}
          </div>
          {armazenamento.bytes != null && (
            <p className="ajuda">Espaço usado: {megabytes(armazenamento.bytes)} MB</p>
          )}
        </section>
      )}
    </main>
  );
}
