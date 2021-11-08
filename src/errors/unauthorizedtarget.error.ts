import BaseError from './base.error';

export default class UnauthorizedTargetError extends BaseError {
    allowedEnvironments: string[];
    constructor(allowedEnvironments: string[]) {
        super(401, '');
        this.allowedEnvironments = allowedEnvironments;
    }
}
