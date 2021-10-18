import { NextFunction, Request, Response } from 'express';
import { DomainError } from '../errors/domain.error';
import UnauthorizedError from '../errors/unauthorized.error';
import UnauthorizedTargetError from '../errors/unauthorizedtarget.error';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
    let status;
    let message;

    if (res.headersSent) {
        return next(err);
    }

    if (err instanceof UnauthorizedTargetError) {
        return res.status(401).send({
            allowedTargets: err.message ?? err
        });
    } else if (err instanceof UnauthorizedError) {
        return res.status(401).send({
            error: err.message ?? err
        });
    } else if (err instanceof DomainError) {
        status = err.status;
        message = err.message;
        res.status(status).send({ status, message });
    } else {
        status = 500;
        message = 'Internal Server Error';
        res.status(status).send({ status, error: err.message ?? message });
    }
};
