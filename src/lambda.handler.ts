import awsServerlessExpress from 'aws-serverless-express';
import {server} from './server';
import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';

const awsServer = awsServerlessExpress.createServer(server);

export const handler = async (event: APIGatewayProxyEvent, context: Context) => {
    awsServerlessExpress.proxy(awsServer, event, context);
};
