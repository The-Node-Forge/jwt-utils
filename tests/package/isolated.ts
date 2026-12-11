import {
  generateTokens,
  verifyToken,
  type TokenOptions,
  type TokenPayload,
} from '@the-node-forge/jwt-utils';
import { authenticateToken } from '@the-node-forge/jwt-utils/middleware/express';

const payload: TokenPayload = { id: '1', role: 'admin' };
const options: TokenOptions = { subject: 'user-1', algorithm: 'HS512' };
const { accessToken } = generateTokens(payload, 'a', 'r', options);
verifyToken(accessToken, 'a', { onError: (err) => err.name });
authenticateToken('a');
