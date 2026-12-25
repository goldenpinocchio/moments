export type AuthMode = 'guest' | 'authenticated';
export type AuthProvider = 'guest' | 'email' | 'phone' | 'google';

export interface MomentsIdentity {
  id: string;
  mode: AuthMode;
  provider: AuthProvider;
  displayName: string;
  timezone: string;
  email?: string;
  phone?: string;
  isGuest: boolean;
}

export function createGuestIdentity(timezone: string, displayName = 'Guest'): MomentsIdentity {
  return {
    id: 'guest',
    mode: 'guest',
    provider: 'guest',
    displayName,
    timezone,
    isGuest: true,
  };
}

export function createAuthenticatedIdentity(params: {
  id: string;
  provider: Exclude<AuthProvider, 'guest'>;
  displayName: string;
  timezone: string;
  email?: string;
  phone?: string;
}): MomentsIdentity {
  return {
    ...params,
    mode: 'authenticated',
    provider: params.provider,
    isGuest: false,
  };
}

export function canConvertGuestToAccount(identity: MomentsIdentity) {
  return identity.isGuest;
}
