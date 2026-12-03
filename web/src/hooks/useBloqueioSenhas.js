import { useEffect, useState } from 'react';

// Bloqueio da aba Senhas: código próprio e, opcionalmente, o desbloqueio do aparelho (WebAuthn com o autenticador
// da plataforma; o sistema escolhe: Face ID/Touch ID, digital, rosto ou PIN).
// Guarda em localStorage só { sal, resumo, faceId? } — nunca o código em si. `faceId` é o id da credencial do
// aparelho; o nome ficou da 1ª versão e é mantido para quem já ativou.
const CHAVE = 'bloqueio-senhas';
const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE)); } catch { return null; } };
const paraBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const deBase64 = (texto) => Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));
const aleatorio = (tamanho) => crypto.getRandomValues(new Uint8Array(tamanho));

async function resumir(codigo, sal) {
  return paraBase64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + codigo)));
}

export function useBloqueioSenhas() {
  const [config, setConfig] = useState(ler);
  const [desbloqueado, setDesbloqueado] = useState(false);
  const [aparelhoDisponivel, setAparelhoDisponivel] = useState(false);

  useEffect(() => {
    window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.().then(setAparelhoDisponivel, () => {});
    // Saiu do app: bloqueia de novo.
    const aoOcultar = () => { if (document.hidden) setDesbloqueado(false); };
    document.addEventListener('visibilitychange', aoOcultar);
    return () => document.removeEventListener('visibilitychange', aoOcultar);
  }, []);

  function guardar(nova) {
    localStorage.setItem(CHAVE, JSON.stringify(nova));
    setConfig(nova);
  }

  async function criarCodigo(codigo) {
    const sal = paraBase64(aleatorio(16));
    guardar({ sal, resumo: await resumir(codigo, sal) });
    setDesbloqueado(true);
  }

  async function entrarComCodigo(codigo) {
    const certo = (await resumir(codigo, config.sal)) === config.resumo;
    if (certo) setDesbloqueado(true);
    return certo;
  }

  async function entrarComAparelho() {
    const resposta = await navigator.credentials.get({
      publicKey: {
        challenge: aleatorio(32),
        allowCredentials: [{ type: 'public-key', id: deBase64(config.faceId) }],
        userVerification: 'required',
        timeout: 60000,
      },
    });
    // Byte 32 do authenticatorData = flags; 0x04 = o aparelho verificou a pessoa (biometria ou PIN do aparelho).
    if (new Uint8Array(resposta.response.authenticatorData)[32] & 0x04) setDesbloqueado(true);
  }

  async function ativarAparelho() {
    const credencial = await navigator.credentials.create({
      publicKey: {
        challenge: aleatorio(32),
        rp: { name: 'Agenda' },
        user: { id: aleatorio(16), name: 'Senhas da agenda', displayName: 'Senhas da agenda' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
        timeout: 60000,
      },
    });
    guardar({ ...config, faceId: paraBase64(credencial.rawId) });
  }

  function desativarAparelho() {
    const { faceId, ...resto } = config;
    guardar(resto);
  }

  return {
    configurado: Boolean(config),
    aparelhoAtivo: Boolean(config?.faceId),
    aparelhoDisponivel,
    desbloqueado,
    bloquear: () => setDesbloqueado(false),
    criarCodigo, entrarComCodigo, entrarComAparelho, ativarAparelho, desativarAparelho,
  };
}
