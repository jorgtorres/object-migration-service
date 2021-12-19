import { asyncResponseWrapper } from '../util';
import mockServices from './__mocks__/mockServices.json';
import { rest } from 'msw';

const customHandlers = [
    rest.get('*content*', async (req, res, ctx) => {
        const query = req.url.searchParams.get('q');

        if (query) {
            if (/TYPE:"service"*/.test(query)) {
                return asyncResponseWrapper(ctx, () => {
                    return res(ctx.status(200), ctx.json(mockServices));
                });
            } else if (/TYPE:"group"*/.test(query)) {
                return asyncResponseWrapper(ctx, () => {
                    return res(ctx.status(200), ctx.json(mockServices));
                });
            }
        }
    })
];
