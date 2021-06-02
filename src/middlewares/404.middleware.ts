import { RequestHandler } from 'express';

const pageNotFoundMiddleWare: RequestHandler = (req, res, next) => {
    const error = new Error('Not found');
    return res.status(404).json({ message: error.message });
};
export default pageNotFoundMiddleWare;
