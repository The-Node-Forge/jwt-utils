import {
  generateTokens,
  verifyToken,
  type TokenPayload,
} from '@the-node-forge/jwt-utils';
import { authenticateToken } from '@the-node-forge/jwt-utils/middleware/express';
import { authorizeRoles } from '@the-node-forge/jwt-utils/middleware/rbac';

const payload: TokenPayload = { id: '1', role: 'admin' };
const { accessToken }: { accessToken: string } = generateTokens(payload, 'a', 'r');
verifyToken(accessToken, 'a', { audience: 'my-app' });
authenticateToken('a');
authorizeRoles('admin');
