---
title: Changelog
description: A detailed changelog.
sidebar_position: 5
---

### v2.2.0 - 2026-12-11

#### Bug Fixes

- **Packaging:** `import` (ESM) works. Every earlier release shipped CommonJS code
  under the `.mjs` entry points, so `import ... from '@the-node-forge/jwt-utils'`
  failed with `Cannot find module './jwt.js'`. The declared type files also did not
  exist, so strict TypeScript projects failed with `TS7016`. Both now resolve for
  `import` and `require` on every entry point; import paths are unchanged.
- **TypeScript:** Declarations resolve in strict projects. `@types/jsonwebtoken` is
  now a dependency (it was dev-only, so `TokenOptions` lost every sign option and
  `subject` etc. were rejected), declarations no longer need `esModuleInterop`, and
  `middleware/*` imports have types under `moduleResolution: node10`.
- **Core:** `generateTokens` applies every `TokenOptions` sign option (`subject`,
  `jwtid`, `notBefore`, `keyid`, ...) to both tokens. Previously only `algorithm`,
  `audience` and `issuer` were used and the rest were silently dropped.
  `accessExpiresIn` / `refreshExpiresIn` still take precedence over `expiresIn`.
- **Koa Middleware:** `authenticateRefreshToken` no longer forces `ctx.status = 200`,
  so unhandled requests get Koa's normal `404` instead of an empty `200`.

#### Improvements

- **Logging:** `verifyToken` and `verifyRefreshToken` no longer write to
  `console.error` for every rejected token, which let clients flood application logs.
  Pass the new optional `onError(error)` in `VerifyTokenOptions` (accepted by every
  middleware) to receive the rejection reason, e.g. `TokenExpiredError`. **Behavior
  change:** if you relied on the library's own log line, add `onError`.

### v2.1.0 - 2026-10-30

#### Improvements

- **Middleware:** Every authentication middleware (Express, Fastify, Koa, Hapi,
  Next.js, NestJS) now accepts optional `{ audience, issuer }` and enforces them when
  set. Previously the claims that `generateTokens` stamps on each token were never
  checked, so a token minted for another service sharing the same secret was
  accepted. The option is additive; behavior without it is unchanged. Exports a new
  `VerifyTokenOptions` type.

### v2.0.0 - 2026-10-30

> **Upgrading from 1.x:** this release contains security fixes that change behavior.
> Koa middleware now authenticates every request it handles, NestJS refresh routes
> must pass `true` as the third guard argument, and `generateTokens` throws on
> identical secrets or non-HMAC algorithms. See the notes below.

#### Security Fixes

- **Koa Middleware:** `authenticateToken` and `authenticateRefreshToken` no longer
  silently skip authentication for every path except a hardcoded `/protected` and
  `/refresh`. Previously, mounting the middleware on any other route (e.g. `/admin`)
  or a trailing-slash variant (`/protected/`) let unauthenticated requests through.
  The middleware now authenticates every request it handles. **Behavior change:** if
  you relied on `app.use(authenticateToken(...))` letting other paths through, mount
  it per route instead (see the Koa example in the README).
- **NestJS Guard:** The guard no longer picks refresh-token verification when the
  request URL merely contains `/refresh` (e.g. `/admin?next=/refresh`), which let a
  refresh token authenticate against access-guarded routes. Token type is now
  explicit: `new AuthenticateToken(accessSecret, refreshSecret, true)` accepts
  refresh tokens (for refresh routes), the default accepts access tokens only.
  **Behavior change:** refresh routes must now pass `true` as the third argument.
- **Core:** `generateTokens` now throws if `accessSecret` and `refreshSecret` are
  identical, since a refresh token would otherwise also verify as an access token.
- **Core:** `generateTokens` only accepts `HS256`, `HS384` or `HS512` for
  `options.algorithm` (previously any `jsonwebtoken` algorithm, including `none`, was
  passed through), and `verifyToken` / `verifyRefreshToken` pin `algorithms` to the
  same set instead of relying on library defaults. **Behavior change:** callers
  passing a non-HMAC algorithm or identical secrets now get an error at token
  generation time.

#### Improvements

- Test coverage raised from 88% to 100% of `src/` (200+ tests), including negative
  paths for every middleware and missing peer-dependency errors. Jest now enforces
  coverage thresholds.
- Added `SECURITY.md` and enabled private vulnerability reporting.
- CI hardening: least-privilege workflow permissions, actions pinned to commit SHAs,
  `npm ci`, a production dependency audit step, and Dependabot.
- Documented the NestJS guard in the README and API reference.

### v1.1.1 - 2026-06-12

#### Security Fixes

- **Fastify:** Updated from `v4.29.1` to `v5.8.5` to address multiple security
  vulnerabilities:
  - Fixed DoS via unbounded memory allocation in sendWebStream (Low severity)
  - Fixed Content-Type header tab character validation bypass (High severity -
    CVE-2026-25223)
  - Fixed request.protocol and request.host spoofing via X-Forwarded headers
    (Moderate severity - CVE-2026-3635)
  - **Reference:**
    [Fastify Security Advisories](https://github.com/fastify/fastify/security/advisories)

- **fast-uri:** Resolved path traversal and host confusion vulnerabilities in
  transitive dependencies:
  - Fixed path traversal via percent-encoded dot segments (High severity -
    CVE-2026-6321)
  - Fixed host confusion via percent-encoded authority delimiters (High severity)
  - **Reference:**
    [fast-uri Security Advisories](https://github.com/fastify/fast-uri/security/advisories)

- **Next.js:** Updated from `v15.1.7` to `v16.2.9` for latest security patches

#### Bug Fixes

- **Hapi Middleware:** Fixed TypeScript compatibility issue with `authorization`
  header type (`string | string[]`)
- **NestJS Middleware:** Fixed constructor parameters not being properly referenced
  in `canActivate` method
- **TypeScript:** Added `isolatedModules: true` to `tsconfig.json` for better module
  compatibility
- **Documentation:** Updated typedoc from `v0.27.6` to `v0.28.0` for compatibility

#### Improvements

- Updated ESLint configuration to ignore underscore-prefixed unused parameters
- Improved test configuration with better ts-jest setup
- All 74 tests passing

### v1.0.0 - 2025-03-07

- Initial release

### v1.0.1 - 2025-05-30

- **Security:** Patched a schema validation bypass vulnerability in Fastify by
  upgrading from `v4.29.0` to `v4.29.1`.
  - **Issue:** Non-standard `Content-Type` headers (e.g., `Application/Json`,
    `application/json;`) could bypass validation when using `schema.body.content`.
  - **Resolution:** Validation is now enforced with normalized `Content-Type` headers
    after upgrading Fastify.
  - **CVE:** _Pending Assignment_
  - **Reference:**
    [fastify/fastify GitHub Release v4.29.1](https://github.com/fastify/fastify/releases/tag/v4.29.1)
