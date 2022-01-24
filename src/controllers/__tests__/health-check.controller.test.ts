import { Request, Response } from 'express';
import healthCheckController from '../health-check.controller';

test('should call health check controller', async () => {
    const req = {};
    const res: any = {};
    res.send = jest.fn().mockReturnValue(res);
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);

    const next = jest.fn();
    await healthCheckController.check(req as Request, res as Response, next);
    expect(res.status).toBeCalledWith(200);
});
