import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';

import { generateTokens, verifyRefreshToken, verifyToken } from '../src/jwt';
import { authenticateToken } from '../src/middleware/express';

const accessSecret = 'access-secret';
const refreshSecret = 'refresh-secret';
const { accessToken, refreshToken } = generateTokens(
  { id: '1', role: 'user' },
  accessSecret,
  refreshSecret,
);
const expired = jwt.sign({ id: '1', role: 'user', exp: 1 }, accessSecret);

describe.each([
  ['verifyToken', verifyToken, accessToken, accessSecret],
  ['verifyRefreshToken', verifyRefreshToken, refreshToken, refreshSecret],
] as const)('%s error reporting', (_name, verify, validToken, secret) => {
  let consoleError: jest.SpyInstance;

  beforeEach(() => {
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  test('does not log invalid tokens by default', () => {
    expect(verify('not.a.jwt', secret)).toBeNull();
    expect(consoleError).not.toHaveBeenCalled();
  });

  test('reports the failure reason to onError', () => {
    const onError = jest.fn();

    expect(verify(expired, accessSecret, { onError })).toBeNull();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0]).toMatchObject({ name: 'TokenExpiredError' });
  });

  test('does not call onError for a valid token', () => {
    const onError = jest.fn();

    expect(verify(validToken, secret, { onError })).not.toBeNull();
    expect(onError).not.toHaveBeenCalled();
  });

  test('still returns null when onError throws', () => {
    const onError = () => {
      throw new Error('logger down');
    };

    expect(verify('not.a.jwt', secret, { onError })).toBeNull();
  });
});

test('middleware forwards onError', async () => {
  const onError = jest.fn();
  const app = express();
  app.get('/', authenticateToken(accessSecret, { onError }), (_req, res) => {
    res.sendStatus(200);
  });

  const res = await request(app).get('/').set('Authorization', `Bearer ${expired}`);

  expect(res.status).toBe(403);
  expect(onError).toHaveBeenCalledWith(
    expect.objectContaining({ name: 'TokenExpiredError' }),
  );
});
