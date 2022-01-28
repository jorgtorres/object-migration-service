import { NextFunction, Request, Response } from 'express';
import BaseError from '../errors/base.error';
import UnauthorizedTargetError from '../errors/unauthorizedtarget.error';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof UnauthorizedTargetError) {
        return res.status(err.statusCode || 500).json({ error: { allowedEnvironments: err.allowedEnvironments }, stack: err.stack });
    } else if (err instanceof BaseError) {
        return res.status(err.statusCode || 500).json({ error: err?.message ?? err, stack: err.stack });
    }

    return res.status(500).json({ error: err?.message ?? err, stack: err.stack });
};
