interface SecureVaultConfig {
    publicKey: string;
    baseUrl?: string;
}
interface SignUpParams {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
}
interface SignInParams {
    email: string;
    password: string;
}
interface VaultUser {
    email: string;
    firstName: string;
    lastName: string;
    accessToken: string;
    refreshToken: string;
}

declare class SecureVault {
    private auth;
    private currentUser;
    private baseUrl;
    private publicKey;
    constructor(config: SecureVaultConfig);
    signUp(params: SignUpParams): Promise<VaultUser>;
    signIn(params: SignInParams): Promise<VaultUser>;
    signOut(): void;
    getUser(): VaultUser | null;
    isSignedIn(): boolean;
    forgotPassword(email: string): Promise<void>;
    resetPassword(token: string, newPassword: string): Promise<void>;
    signInWithGoogle(): void;
    signInWithGithub(): void;
    handleOAuthCallback(): {
        token: string;
        email: string;
        firstName: string;
        lastName: string;
    } | null;
    private saveSession;
}

interface AdminUser {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    enabled: boolean;
    createdAt: string;
}
interface TokenVerification {
    valid: boolean;
    email?: string;
    expired?: boolean;
    error?: string;
}
declare class VaultAdmin {
    private client;
    constructor(secretKey: string, baseUrl: string);
    getUsers(): Promise<AdminUser[]>;
    deleteUser(email: string): Promise<void>;
    disableUser(email: string): Promise<void>;
    enableUser(email: string): Promise<void>;
    verifyToken(token: string): Promise<TokenVerification>;
}

export { type AdminUser, SecureVault, type SecureVaultConfig, type SignInParams, type SignUpParams, type TokenVerification, VaultAdmin, type VaultUser };
