import BaseError from './base.error';

export default class UnauthorizedError extends BaseError {
    constructor(message: string) {
        super(401, message);

        Error.captureStackTrace(this, this.constructor);
    }
}
