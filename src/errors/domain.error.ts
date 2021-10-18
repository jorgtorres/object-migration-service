export class DomainError extends Error {
    status: number;

    constructor(message: string) {
        super(message);
        this.status = 404;

        Error.captureStackTrace(this, this.constructor);
    }
}
