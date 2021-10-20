import { NextFunction, Request, Response } from 'express';
import BaseError from '../errors/base.error';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof BaseError) {
        return res.status(err.statusCode).json({ error: err?.message ?? err });
    }

    return res.status(500).json({ error: err?.message ?? err, stack: err.stack });
};
