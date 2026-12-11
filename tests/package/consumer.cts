import {
  generateTokens,
  verifyToken,
  type TokenPayload,
} from '@the-node-forge/jwt-utils';
import { AuthenticateToken } from '@the-node-forge/jwt-utils/middleware/nest';

const payload: TokenPayload = { id: '1', role: 'admin' };
const { accessToken }: { accessToken: string } = generateTokens(payload, 'a', 'r');
verifyToken(accessToken, 'a');
new AuthenticateToken('a', 'r');
