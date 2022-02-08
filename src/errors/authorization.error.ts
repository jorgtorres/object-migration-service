import BaseError from './base.error';

export default class AuthorizationError extends BaseError {
    constructor(message: string) {
        super(403, message);

        Error.captureStackTrace(this, this.constructor);
    }
}
