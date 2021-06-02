import { RequestHandler } from 'express';
import npmlog from 'npmlog';

const NAMESPACE = 'Tracing middleware';

const tracingMiddleWare: RequestHandler = (req, res, next) => {
    npmlog.info(
        NAMESPACE,
        `
        METHOD - [${req.method}], 
        URL - [${req.url}], 
        IP - [${req.socket.remoteAddress}]
        `
    );

    res.on('finish', () => {
        npmlog.info(
            NAMESPACE,
            `
            METHOD - [${req.method}], 
            URL - [${req.url}], 
            IP - [${req.socket.remoteAddress}], 
            STATUS - [${res.statusCode}]
            `
        );
    });

    next();
};

export default tracingMiddleWare;
