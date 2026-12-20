import type { ReactNode } from 'react';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User, UserRole } from '../types/auth';
import { hasRole, hasAnyRole, mapApiRoles } from '../utils/roles';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import { ApiError } from '../services/api/client';
import { AUTH_USER_KEY, extractTokens, session, UNAUTHORIZED_EVENT } from '../services/api/session';
import { queryClient } from '../lib/queryClient';

import sarahJonesAvatar from "../assets/sarah_jones.png";

// Mock user for the role-simulation sign-in, used when the API login fails or
// no credentials are given. Remove once every role has a real backend account.
const MOCK_ADMIN_USER: User = {
  id: 'usr_1',
  name: 'Sarah Jones',
  role: 'admin',
  avatar: sarahJonesAvatar,
  jobTitle: 'Company Admin'
};

const MOCK_JOB_TITLES: Record<UserRole, string> = {
  admin: 'Admin',
  company_admin: 'Company Admin',
  portal_owner: 'Portal Owner',
};

interface AuthContextType {
  user: User | null;
  /** True when the user signed in through the API rather than the mock fallback. */
  isApiSession: boolean;
  hasRole: (role: UserRole) => boolean;
  hasAnyRole: (roles: UserRole[]) => boolean;
  login: (email?: string, password?: string, simulatedRole?: UserRole) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function persistUser(user: User) {
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

/** Signs in against the API. Returns the user, or throws ApiError. */
async function apiLogin(email: string, password: string, simulatedRole?: UserRole): Promise<User> {
  const response = await authService.login({ email, password });
  if (response.isSuccess === false) {
    throw new ApiError(response.message || 'Login failed', undefined, response, response.errorCode);
  }

  const tokens = extractTokens((response as { data?: unknown }).data);
  if (!tokens) {
    throw new ApiError('Login succeeded but no access token was found in the response', undefined, response);
  }
  session.setTokens(tokens);

  const userResp = await userService.getCurrentUser();
  const me = userResp.data;
  if (!userResp.isSuccess || !me) {
    throw new ApiError(userResp.message || 'Could not load the current user', undefined, userResp);
  }

  const role = mapApiRoles(me.roles);
  if (!role) {
    console.warn('[auth] No recognised role in', me.roles, '- falling back to the selected role');
  }

  return {
    id: me.id || email,
    name: `${me.firstName || ''} ${me.lastName || ''}`.trim() || email,
    role: role ?? simulatedRole ?? 'admin',
    avatar: me.profilePictureUrl || sarahJonesAvatar,
    jobTitle: me.designation || (role ? MOCK_JOB_TITLES[role] : 'Staff'),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem(AUTH_USER_KEY);
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [isApiSession, setIsApiSession] = useState(() => !!session.getAccessToken());

  const clearLocal = useCallback(() => {
    session.clear();
    queryClient.clear();
    setUser(null);
    setIsApiSession(false);
  }, []);

  // The API client fires this when a request gets a 401 that a token refresh couldn't fix.
  useEffect(() => {
    const onUnauthorized = () => clearLocal();
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [clearLocal]);

  const checkRole = (role: UserRole) => hasRole(user, role);
  const checkAnyRole = (roles: UserRole[]) => hasAnyRole(user, roles);

  const login = async (email?: string, password?: string, simulatedRole?: UserRole) => {
    session.clear();
    queryClient.clear();

    if (email && password) {
      try {
        const apiUser = await apiLogin(email, password, simulatedRole);
        setUser(apiUser);
        setIsApiSession(true);
        persistUser(apiUser);
        return;
      } catch (err) {
        session.clear();
        console.warn("API login failed, falling back to mock user for dev:", err);
      }
    }

    // Fallback if API fails or no credentials provided
    const mockUser: User = simulatedRole
      ? { ...MOCK_ADMIN_USER, role: simulatedRole, jobTitle: MOCK_JOB_TITLES[simulatedRole] }
      : MOCK_ADMIN_USER;
    setUser(mockUser);
    setIsApiSession(false);
    persistUser(mockUser);
  };

  const logout = () => {
    if (session.getAccessToken()) {
      // Best effort: tell the server, but sign out locally either way.
      authService.logout().catch(() => {});
    }
    clearLocal();
  };

  return (
    <AuthContext.Provider value={{ user, isApiSession, hasRole: checkRole, hasAnyRole: checkAnyRole, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
