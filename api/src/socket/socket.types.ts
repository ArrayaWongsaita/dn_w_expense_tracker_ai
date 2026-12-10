import type { DefaultEventsMap, Socket } from 'socket.io';
import type { User } from '../user/user.types.js';

export interface AuthenticatedSocketData {
  user: User;
}

export type AuthenticatedSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  AuthenticatedSocketData
>;
