import { NextFunction, Request, Response } from 'express';
import BaseError from '../errors/base.error';
import HRError from '../errors/hr-error.error';
import MigrationError from '../errors/migration-error.error';
import UnauthorizedTargetError from '../errors/unauthorizedtarget.error';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof UnauthorizedTargetError) {
        return res.status(err.statusCode || 500).json({ error: { allowedEnvironments: err.allowedEnvironments } });
    } else if (err instanceof MigrationError) {
        return res.status(err.statusCode || 500).json({ error: err });
    } else if (err instanceof HRError) {
        return res.status(err.statusCode || 500).json({ error: err });
    } else if (err instanceof BaseError) {
        return res.status(err.statusCode || 500).json({ error: err?.message ?? err });
    }

    return res.status(500).json({ error: err?.message ?? err, stack: err.stack });
};
