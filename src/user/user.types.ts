export interface User {
  id: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserCredentials extends User {
  passwordHash: string;
}

export interface CreateUserData {
  email: string;
  passwordHash: string;
}
