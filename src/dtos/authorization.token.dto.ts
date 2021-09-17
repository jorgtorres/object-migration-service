export default interface AuthorizationToken {
    username: string;
    organization: string;
    roles: Array<string>;
    email?: string;
    firstName?: string;
    lastName?: string;
    preAuthorized?: boolean;
    timeoutInSeconds?: number;
    timeoutWarningInSeconds?: number;
}
