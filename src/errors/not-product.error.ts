import BaseError from './base.error';

export default class NotProductError extends BaseError {
    constructor(message: string) {
        super(404, message);

        Error.captureStackTrace(this, this.constructor);
    }
}
