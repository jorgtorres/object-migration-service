export default class AuthorizationError extends Error {
    status: number;

    constructor() {
        super('Not Authorized');
        this.status = 403;
    }
}
