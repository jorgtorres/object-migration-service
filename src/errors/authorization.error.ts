import BaseError from './base.error';

export default class AuthorizationError extends BaseError {
    constructor(message: string) {
        super(403, message);
    }
}
