import BaseError from './base.error';

export default class AlreadyExistsError extends BaseError {
    constructor(message: string) {
        super(409, message);

        Error.captureStackTrace(this, this.constructor);
    }
}
