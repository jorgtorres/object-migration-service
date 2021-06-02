import axios from 'axios';
import { RequestHandler } from 'express';
import npmlog from 'npmlog';
import MigrationRequest from '../dtos/migration.request.dto';
import MigrationResponse from '../dtos/migration.response.dto';
import migrationFactoryService from '../services/migration.factory.service';

const NAMESPACE = 'Migration Controller';

class MigrationController {
    public migrate: RequestHandler = async (req, res, next) => {
        npmlog.info(NAMESPACE, `Migration called with ${JSON.stringify(req.body)}`);

        const migrationRequest = req.body as MigrationRequest;
        const authorization = req.headers.authorization as string;

        axios.defaults.headers.common['Authorization'] = authorization;

        migrationFactoryService
            .getMigrationService(migrationRequest.objectType)
            .migrate(migrationRequest)
            .then((migrationResponse: MigrationResponse) => {
                npmlog.info(NAMESPACE, `Migraton result: ${JSON.stringify(migrationResponse)}`);
                res.status(migrationResponse.successfull.length ? (migrationResponse.unsuccessfull ? 409 : 200) : 500).json(migrationResponse);
            })
            .catch((err) => {
                const migrationResponse: MigrationResponse = {
                    objectType: migrationRequest.objectType,
                    sourceEnviroment: migrationRequest.sourceEnviroment,
                    tenant: migrationRequest.tenant,
                    targetEnviroment: migrationRequest.targetEnviroment,
                    successfull: [],
                    unsuccessfull: [],
                    resubmit: migrationRequest,
                    error: err?.message
                };
                res.status(500).json(migrationResponse);
            });
    };
}

export default new MigrationController();
