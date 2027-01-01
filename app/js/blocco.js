// Blocco con impronta o PIN del dispositivo. Si attiva solo dopo una prima verifica riuscita.
import { chiama, nativo } from './nativo.js';

const caso = n => crypto.getRandomValues(new Uint8Array(n));
const inTesto = b => btoa(String.fromCharCode(...new Uint8Array(b))), inByte = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));

export async function disponibile() {
  try {
    if (nativo()) { const r = await chiama('BiometricAuthNative', 'checkBiometry'); return r.isAvailable || r.deviceIsSecure; }
    return !!await globalThis.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.();
  } catch { return false; }
}
async function verificaNativa(testo) {
  await chiama('BiometricAuthNative', 'internalAuthenticate', { reason: testo, androidTitle: 'Social Connect', androidSubtitle: testo, allowDeviceCredential: true, androidConfirmationRequired: false });
  return true;
}
// Restituisce la credenziale da conservare, oppure lancia un errore se la verifica non riesce.
export async function attiva(testo) {
  if (nativo()) { await verificaNativa(testo); return 'nativa'; }
  const c = await navigator.credentials.create({ publicKey: {
    challenge: caso(32), rp: { name: 'Social Connect' }, user: { id: caso(16), name: 'questo dispositivo', displayName: 'Social Connect' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' }, timeout: 60000
  } });
  return inTesto(c.rawId);
}
export async function verifica(credenziale, testo) {
  try {
    if (nativo()) return await verificaNativa(testo);
    return !!await navigator.credentials.get({ publicKey: { challenge: caso(32), allowCredentials: [{ type: 'public-key', id: inByte(credenziale) }], userVerification: 'required', timeout: 60000 } });
  } catch { return false; }
}
