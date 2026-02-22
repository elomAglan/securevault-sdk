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
    constructor(config: SecureVaultConfig);
    signUp(params: SignUpParams): Promise<VaultUser>;
    signIn(params: SignInParams): Promise<VaultUser>;
    signOut(): void;
    getUser(): VaultUser | null;
    isSignedIn(): boolean;
    private saveSession;
}

export { SecureVault, type SecureVaultConfig, type SignInParams, type SignUpParams, type VaultUser };
