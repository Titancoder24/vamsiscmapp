// Auth context types
export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  mobile?: string;
  provider: 'google' | 'email';
  createdAt?: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  mobile: string;
  course?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  googleLogin: () => Promise<void>;
  logout: () => void;
}
