export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  termsAcceptedAt: Date | null;
  createdAt: Date;
}

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  termsAcceptedAt: Date;
}
