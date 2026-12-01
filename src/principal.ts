import { PRINCIPAL_HEADER, principalKind, type PrincipalName } from './capability.js';
import { MAX_FIELD_CHARS } from './event-schema.js';
import type { Refusal } from './failure-codes.js';
import { servePrincipalOf } from './serve.js';
import { headerOf, type WireHeaders } from './wire.js';

/**
 * Who is calling: one rule for every door (door standard D7). Browser-safe.
 *
 * A caller names itself in `x-fli-principal`. The name is its own claim, except a person's: `human` and `human:*` are
 * taken only with PROOF, which the app checks and vouches for here. No name is `agent:anonymous`. A person claimed
 * without proof is refused, never quietly downgraded.
 */

/** The name of a caller who gave none. */
export const ANONYMOUS_PRINCIPAL = 'agent:anonymous';

/** What the app itself has checked about this request. Nothing here may come from what the caller merely says. */
export type PrincipalProof =
  /** Its bearer token matched the one only the app's own screens are given. */
  | { kind: 'screen-token' }
  /** It came from the app's own window (an in-process or IPC call no other process can make). */
  | { kind: 'own-window' }
  /** It came through Tailscale Serve with a login the app lets in: pass `serveCallerOf`'s `serve` answer. */
  | { kind: 'tailscale'; login: string; name: string }
  | { kind: 'none' };

export type PrincipalDecision =
  | { ok: true; principal: PrincipalName; proof: PrincipalProof['kind'] }
  /** Answer it with `doorRefusal(decision.refusal)`: `forbidden` (403) or `invalid-input` (400). */
  | { ok: false; refusal: Refusal };

export type DecidePrincipalOptions = {
  /** The request's headers. Leave out for a call with none (the app's own window). */
  headers?: WireHeaders;
  proof?: PrincipalProof;
};

/** An allow-list: a caller of this module that is not type-checked must not get a person by sending an odd value. */
function checkedProof(proof: PrincipalProof | undefined): PrincipalProof {
  if (proof?.kind === 'screen-token' || proof?.kind === 'own-window') return proof;
  if (
    proof?.kind === 'tailscale' &&
    typeof proof.login === 'string' &&
    proof.login.trim() !== '' &&
    typeof proof.name === 'string'
  ) {
    return proof;
  }
  return { kind: 'none' };
}

/**
 * The one decision.
 *  - Tailscale proof: `human:<first name>` of that login. The header is never read (Serve's word beats the caller's).
 *  - Screen token or own window: no name is `human:ui`; any valid name sent is taken (a page may speak as an agent).
 *  - No proof: no name is `agent:anonymous`; `agent:*` (with `@<rig>`), `app:*` and `cli` are taken; a person is refused.
 *  - "A person needs proof" is checked first: without it, a name starting `human` is `forbidden`.
 *  - Otherwise a name that is not a principal name (or over 200 characters) is `invalid-input`, proof or not. A header
 *    sent twice reaches Node joined by ", " and is refused as such; given as an array, only its first value is read.
 *  - Only the three proofs above count. Anything else (`{}`, an unknown or mistyped `kind`, a Tailscale proof with no
 *    login) is no proof.
 */
export function decidePrincipal(options: DecidePrincipalOptions = {}): PrincipalDecision {
  const proof = checkedProof(options.proof);
  if (proof.kind === 'tailscale') {
    return { ok: true, principal: servePrincipalOf(proof), proof: proof.kind };
  }
  const claim = options.headers ? headerOf(options.headers, PRINCIPAL_HEADER)?.trim() : undefined;
  const proven = proof.kind !== 'none';
  if (claim === undefined || claim === '') {
    return { ok: true, principal: proven ? 'human:ui' : ANONYMOUS_PRINCIPAL, proof: proof.kind };
  }
  // Checked first.
  if (!proven && claim.startsWith('human')) {
    const shown = claim.slice(0, MAX_FIELD_CHARS);
    return {
      ok: false,
      refusal: {
        failureMode: 'forbidden',
        message: `"${shown}" needs proof that a person is calling (this app's own screen or window, or a Tailscale login it lets in). An agent names itself agent:<name>.`,
        details: { principal: shown },
      },
    };
  }
  if (principalKind(claim) === null) {
    return {
      ok: false,
      refusal: {
        failureMode: 'invalid-input',
        message: `${PRINCIPAL_HEADER} is not a caller's name: send agent:<name>, agent:<seat>@<rig>, app:<name> or cli.`,
        details: { header: PRINCIPAL_HEADER },
      },
    };
  }
  return { ok: true, principal: claim, proof: proof.kind };
}
