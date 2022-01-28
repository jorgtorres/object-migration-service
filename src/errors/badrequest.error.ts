import BaseError from './base.error';

export default class BadRequestError extends BaseError {
    constructor(message: string) {
        super(400, message);

        Error.captureStackTrace(this, this.constructor);
    }
}
