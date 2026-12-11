import jwt from 'jsonwebtoken';
import type { Algorithm, JwtPayload, SignOptions } from 'jsonwebtoken';

/** HMAC algorithms; the only ones valid for the shared-secret API of this library. */
const HMAC_ALGORITHMS: Algorithm[] = ['HS256', 'HS384', 'HS512'];

function verifyWith(
  token: string,
  secret: string,
  options?: VerifyTokenOptions,
): string | JwtPayload | null {
  try {
    return jwt.verify(token, secret, {
      audience: options?.audience,
      issuer: options?.issuer,
      algorithms: HMAC_ALGORITHMS,
    });
  } catch (err) {
    try {
      options?.onError?.(err as Error);
    } catch {
      // a failing error reporter must not turn a rejected token into a thrown error
    }
    return null;
  }
}

export interface TokenPayload {
  id: string;
  role: string;
}

/**
 * Claims a token must carry to be accepted. When set, tokens whose `aud` / `iss`
 * do not match are rejected, so a token minted for another service that shares the
 * same secret cannot be replayed here.
 */
export interface VerifyTokenOptions {
  audience?: string;
  issuer?: string;
  /** Called with the reason a token was rejected (e.g. `TokenExpiredError`). Nothing is logged otherwise. */
  onError?: (_error: Error) => void;
}

export interface TokenOptions extends SignOptions {
  accessExpiresIn?: string;
  refreshExpiresIn?: string;
}

/**
 * Generates a signed access token and refresh token for the given payload.
 *
 * @param payload - Claims to embed in both tokens.
 * @param accessSecret - Secret used to sign the access token.
 * @param refreshSecret - Secret used to sign the refresh token. Must differ from
 * `accessSecret`, otherwise a refresh token would also verify as an access token.
 * @param options - Expiry, audience, issuer and algorithm overrides. `algorithm`
 * must be one of `HS256`, `HS384` or `HS512`.
 * @throws If the secrets are identical or `options.algorithm` is not an HMAC
 * algorithm (e.g. `none`).
 */
export function generateTokens(
  payload: TokenPayload,
  accessSecret: string,
  refreshSecret: string,
  options?: TokenOptions,
) {
  if (accessSecret === refreshSecret) {
    throw new Error(
      'accessSecret and refreshSecret must be different, otherwise a refresh token would be accepted as an access token.',
    );
  }

  if (options?.algorithm && !HMAC_ALGORITHMS.includes(options.algorithm)) {
    throw new Error(
      `Unsupported algorithm '${options.algorithm}'. Use one of: ${HMAC_ALGORITHMS.join(', ')}.`,
    );
  }

  const {
    accessExpiresIn = '15m',
    refreshExpiresIn = '1d',
    ...signOptions
  } = options ?? {};

  const shared: SignOptions = {
    ...signOptions,
    algorithm: options?.algorithm ?? 'HS256',
    audience: options?.audience ?? 'my-app',
    issuer: options?.issuer ?? 'auth-service',
  };

  const accessToken = jwt.sign(payload, accessSecret, {
    ...shared,
    expiresIn: accessExpiresIn,
  } as SignOptions);

  const refreshToken = jwt.sign(payload, refreshSecret, {
    ...shared,
    expiresIn: refreshExpiresIn,
  } as SignOptions);

  return { accessToken, refreshToken };
}

/**
 * Verifies an access token. Only HMAC (`HS256`/`HS384`/`HS512`) tokens are accepted.
 *
 * @param token - The JWT to verify.
 * @param accessSecret - Secret the access token was signed with.
 * @param options - Optional expected `audience` and `issuer`, and an `onError` callback.
 * @returns The decoded payload, or `null` if verification fails.
 */
export function verifyToken(
  token: string,
  accessSecret: string,
  options?: VerifyTokenOptions,
): string | JwtPayload | null {
  return verifyWith(token, accessSecret, options);
}

/**
 * Verifies a refresh token. Only HMAC (`HS256`/`HS384`/`HS512`) tokens are accepted.
 *
 * @param token - The JWT to verify.
 * @param refreshSecret - Secret the refresh token was signed with.
 * @param options - Optional expected `audience` and `issuer`, and an `onError` callback.
 * @returns The decoded payload, or `null` if verification fails.
 */
export function verifyRefreshToken(
  token: string,
  refreshSecret: string,
  options?: VerifyTokenOptions,
): string | JwtPayload | null {
  return verifyWith(token, refreshSecret, options);
}
