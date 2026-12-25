import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { HttpError } from '../lib/http-error.js';

export const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

const createToken = () => randomBytes(32).toString('base64url');
const sha256 = (text, encoding) => createHash('sha256').update(text).digest(encoding);

function isSameText(a, b) {
  return timingSafeEqual(sha256(a), sha256(b));
}

export function createAuthService({
  users,
  sessions,
  github,
  isAdmin,
  redirectUri,
  now = Date.now,
}) {
  return {
    /** Starts a sign-in. The caller must keep `state` and `verifier` in the person's browser. */
    beginSignIn() {
      if (!github.isConfigured) throw new HttpError(503, 'GitHub sign-in is not set up.');
      const state = createToken();
      const verifier = createToken();
      const codeChallenge = sha256(verifier, 'base64url');
      return {
        state,
        verifier,
        url: github.buildAuthorizeUrl({ state, codeChallenge, redirectUri }),
      };
    },

    /** Finishes a sign-in and returns a new session token. */
    async completeSignIn({ code, state, expectedState, verifier }) {
      const isComplete = [code, state, expectedState, verifier].every(
        (value) => typeof value === 'string' && value,
      );
      // A mismatch means this browser did not start the sign-in.
      if (!isComplete || !isSameText(state, expectedState)) {
        throw new HttpError(400, 'That sign-in link has expired.');
      }
      const profile = await github.fetchUserByCode({ code, codeVerifier: verifier, redirectUri });
      const user = users.save(profile);
      if (user.bannedAt) throw new HttpError(403, 'This account has been banned.');

      const token = createToken();
      sessions.deleteExpired(now());
      sessions.create({
        tokenHash: sha256(token, 'hex'),
        userId: user.id,
        expiresAt: now() + SESSION_LIFETIME_MS,
      });
      return token;
    },

    findUser(token) {
      if (!token) return null;
      const user = sessions.findUser({ tokenHash: sha256(token, 'hex'), now: now() });
      return user && { ...user, isAdmin: isAdmin(user) };
    },

    signOut(token) {
      if (token) sessions.delete(sha256(token, 'hex'));
    },
  };
}
