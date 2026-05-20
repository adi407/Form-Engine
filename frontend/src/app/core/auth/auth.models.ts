export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  email: string;
  role: 'ADMIN' | 'USER';
}

export interface UserProfile {
  id: string;
  email: string;
  role: 'ADMIN' | 'USER';
  createdAt: string;
}
