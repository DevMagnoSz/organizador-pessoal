import { useEffect, useState } from 'react';
import './TelaBloqueioSenhas.css';

const CODIGO_VALIDO = /^\d{4,8}$/;

// Porta da aba Senhas. Sem código configurado, pede para criar um (digitado duas vezes).
export function TelaBloqueioSenhas({ configurado, aparelhoAtivo, aoCriar, aoEntrar, aoUsarAparelho }) {
  const [codigo, setCodigo] = useState('');
  const [repeticao, setRepeticao] = useState('');
  const [erro, setErro] = useState('');

  // Tenta o desbloqueio do aparelho uma vez ao abrir; se o sistema recusar sem toque, fica o botão.
  useEffect(() => { if (aparelhoAtivo) aoUsarAparelho().catch(() => {}); }, []);

  async function enviar(evento) {
    evento.preventDefault();
    if (!CODIGO_VALIDO.test(codigo)) return setErro('Use de 4 a 8 números.');
    if (!configurado) {
      if (codigo !== repeticao) return setErro('Os dois códigos não são iguais.');
      return aoCriar(codigo);
    }
    if (!(await aoEntrar(codigo))) {
      setCodigo('');
      setErro('Código incorreto.');
    }
  }

  function usarAparelho() {
    setErro('');
    aoUsarAparelho().catch(() => setErro('Não foi possível usar o desbloqueio do aparelho. Digite o código.'));
  }

  const campo = (id, rotulo, valor, mudar, foco) => (
    <>
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} type="password" inputMode="numeric" pattern="[0-9]*" maxLength={8}
        autoComplete={configurado ? 'current-password' : 'new-password'} autoFocus={foco}
        value={valor} onChange={(e) => { mudar(e.target.value); setErro(''); }} />
    </>
  );

  return (
    <main className="bloqueio-senhas">
      <form className="bloqueio-senhas__form" onSubmit={enviar} noValidate>
        <h1>Senhas</h1>
        <p className="bloqueio-senhas__ajuda">
          {configurado ? 'Digite o código para ver suas senhas.' : 'Crie um código de 4 a 8 números para proteger suas senhas.'}
        </p>
        {campo('codigo-senhas', 'Código', codigo, setCodigo, !aparelhoAtivo)}
        {!configurado && campo('codigo-senhas-repetido', 'Repita o código', repeticao, setRepeticao, false)}
        {erro && <p role="alert" className="bloqueio-senhas__erro">{erro}</p>}
        <button type="submit" className="bloqueio-senhas__principal">{configurado ? 'Entrar' : 'Criar código'}</button>
        {aparelhoAtivo && (
          <button type="button" className="bloqueio-senhas__secundario" onClick={usarAparelho}>Desbloquear com o aparelho</button>
        )}
      </form>
    </main>
  );
}
