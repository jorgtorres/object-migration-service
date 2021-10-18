export default class UnauthorizedTargetError extends Error {
    constructor(message?: string) {
        super(message);
    }
}
