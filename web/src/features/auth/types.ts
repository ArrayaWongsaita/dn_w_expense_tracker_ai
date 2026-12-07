// The user as the API returns it. Dates arrive as ISO strings over JSON.
export interface User {
  id: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoginResult {
  // A JWT; its exp claim says when it expires.
  accessToken: string;
}
