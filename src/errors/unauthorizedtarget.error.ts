import BaseError from './base.error';

export default class UnauthorizedTargetError extends BaseError {
    constructor(message: string) {
        super(401, message);
    }
}
