import npmlog from 'npmlog';
import MigrationRequest, { MigrationRequestObject } from '../../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../../dtos/migration.response.dto';
import NotFoundError from '../../errors/not-found.error';
import { ITemplate } from '../../types/object.types';
import CMApiService from '../api/cm.api.service';
import SearchApiService from '../api/search.api.service';
import IMigrationService from './migration.service';

/**
Template migration
The package templates migration receives the source package templates objectId and returns the migrated package templates objectId or throws an Exception
Get the templates by objectId from the source environment with association expansion level 2 using CM Service.
    If the templates exists in the target environment
        Patch the templates in the target environment using CM Service.
    If the templates not exists in the target environment
        create the templates in the target environment using CM Service.
        return the target plan’s objectId
*/

const NAMESPACE = 'Template migration service';

class TemplateMigrationService implements IMigrationService {
    public migrate = async (migrationRequest: MigrationRequest): Promise<MigrationResponse> => {
        npmlog.info(NAMESPACE, `Called with ${JSON.stringify(migrationRequest)}`);

        let migrationResponse: MigrationResponse = {
            objectType: migrationRequest.objectType,
            sourceEnviroment: migrationRequest.sourceEnviroment,
            targetEnviroment: migrationRequest.targetEnviroment,
            tenant: migrationRequest.tenant,
            successfull: []
        };

        const sourceCMApiService = new CMApiService().withEnviroment(migrationRequest.sourceEnviroment);
        const targetCMApiService = new CMApiService().withEnviroment(migrationRequest.targetEnviroment);
        const targetSearchApiService = new SearchApiService().withEnviroment(migrationRequest.targetEnviroment);

        await Promise.all<any>(
            migrationRequest.objects.map(async ({ objectId, targetName }) => {
                await sourceCMApiService
                    .getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, objectId, 2)
                    .then(async (sourceTemplate: ITemplate) => {
                        sourceTemplate.name = targetName ? targetName : sourceTemplate.name;
                        await targetSearchApiService
                            .getByObjectTypeAndName<ITemplate>(migrationRequest.objectType, sourceTemplate.name)
                            .then(async (targetTemplate) => {
                                await targetCMApiService
                                    .unlockObjectIfItsLockedByObjectTypeAndId(migrationRequest.objectType, targetTemplate.objectId!)
                                    .then(async () => {
                                        await targetCMApiService
                                            .patchTemplate(targetTemplate.objectId!, sourceTemplate)
                                            .then(() => {
                                                migrationResponse.successfull.push({ objectId: targetTemplate.objectId!, objectName: sourceTemplate.name });
                                            })
                                            .catch((err) => {
                                                npmlog.error(NAMESPACE, err?.message, err);
                                                migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceTemplate.name, cause: err.message } as MigrationResponseObject]];
                                            });
                                    })
                                    .catch((err) => {
                                        npmlog.error(NAMESPACE, err?.message, err);
                                        migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceTemplate.name, cause: err.message } as MigrationResponseObject]];
                                    });
                            })
                            .catch(async (err: Error) => {
                                if (err instanceof NotFoundError) {
                                    delete sourceTemplate.objectId;

                                    await targetCMApiService
                                        .createTemplate(sourceTemplate)
                                        .then((targetTemplateObjectId: string) => {
                                            migrationResponse.successfull.push({ objectId: targetTemplateObjectId, objectName: sourceTemplate.name });
                                        })
                                        .catch((err) => {
                                            npmlog.error(NAMESPACE, err?.message, err);
                                            migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceTemplate.name, cause: err.message } as MigrationResponseObject]];
                                        });
                                } else {
                                    npmlog.error(NAMESPACE, err?.message, err);
                                    migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceTemplate.name, cause: err.message } as MigrationResponseObject]];
                                }
                            });
                    })
                    .catch((err) => {
                        npmlog.error(NAMESPACE, err?.message, err);
                        migrationResponse.unsuccessfull = [...[{ objectId, objectName: targetName, cause: err.message } as MigrationResponseObject]];
                    });
            })
        );

        if (migrationResponse.unsuccessfull) {
            migrationResponse.resubmit = {
                objectType: migrationRequest.objectType,
                tenant: migrationRequest.tenant,
                sourceEnviroment: migrationRequest.sourceEnviroment,
                targetEnviroment: migrationRequest.targetEnviroment,
                objects: migrationResponse.unsuccessfull.map((unsucessfull) => {
                    return { objectId: unsucessfull.objectId, targetName: unsucessfull.objectName } as MigrationRequestObject;
                })
            };
        }

        return Promise.resolve(migrationResponse);
    };
}

export default new TemplateMigrationService();
