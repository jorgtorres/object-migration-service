import npmlog from 'npmlog';
import MigrationRequest, { MigrationRequestObject } from '../../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../../dtos/migration.response.dto';
import NotFoundError from '../../errors/not-found.error';
import { IRxOption } from '../../types/object.types';
import CMApiService from '../api/cm.api.service';
import MCMApiService from '../api/mcm.api.servic';
import SearchApiService from '../api/search.api.service';
import IMigrationService from './migration.service';

/**
RxOptions migration
The package rx options migration receives the source package rx options objectId and returns the migrated package rx options objectId or throws an Exception
Get the RxOptions by objectId from the source environment with association expansion level 2 using CM Service.
    If the RxOptions exists in the target environment
        Patch the RxOptions in the target environment using MCM Service.
    If the RxOptions not exists in the target environment
        create the RxOptions in the target environment using MCM Service.
        return the target rxOption’s objectId
*/

const NAMESPACE = 'RX Option migration service';

class RxOptionMigrationService implements IMigrationService {
    public migrate = async (migrationRequest: MigrationRequest): Promise<MigrationResponse> => {
        npmlog.info(NAMESPACE, `Called with ${JSON.stringify(migrationRequest)}`);

        let migrationResponse: MigrationResponse = {
            objectType: migrationRequest.objectType,
            sourceEnvironment: migrationRequest.sourceEnvironment,
            targetEnvironment: migrationRequest.targetEnvironment,
            tenant: migrationRequest.tenant,
            successfull: []
        };

        const sourceCMApiService = new CMApiService().withEnvironment(migrationRequest.sourceEnvironment);
        const targetCMApiService = new CMApiService().withEnvironment(migrationRequest.targetEnvironment);
        const targetSearchApiService = new SearchApiService().withEnvironment(migrationRequest.targetEnvironment);
        const targetMCMApiService = new MCMApiService().withEnvironment(migrationRequest.targetEnvironment);

        await Promise.all<any>(
            migrationRequest.objects.map(async ({ objectId, targetName }) => {
                await sourceCMApiService
                    .getByObjectTypeAndId<IRxOption>(migrationRequest.objectType, objectId, 2)
                    .then(async (sourceRxOption: IRxOption) => {
                        sourceRxOption.name = targetName ? targetName : sourceRxOption.name;
                        await targetSearchApiService
                            .getByObjectTypeAndName<IRxOption>(migrationRequest.objectType, sourceRxOption.name)
                            .then(async (targetRxOption) => {
                                await targetCMApiService
                                    .unlockObjectIfItsLockedByObjectTypeAndId(migrationRequest.objectType, targetRxOption.objectId!)
                                    .then(async () => {
                                        await targetMCMApiService
                                            .patchPackageRxOption(targetRxOption.objectId!, sourceRxOption)
                                            .then(() => {
                                                migrationResponse.successfull.push({ objectId: targetRxOption.objectId!, objectName: sourceRxOption.name });
                                            })
                                            .catch((err) => {
                                                npmlog.error(NAMESPACE, err?.message, err);
                                                migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceRxOption.name, cause: err.message } as MigrationResponseObject]];
                                            });
                                    })
                                    .catch((err) => {
                                        npmlog.error(NAMESPACE, err?.message, err);
                                        migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceRxOption.name, cause: err.message } as MigrationResponseObject]];
                                    });
                            })
                            .catch(async (err: Error) => {
                                if (err instanceof NotFoundError) {
                                    delete sourceRxOption.objectId;

                                    await targetMCMApiService
                                        .createPackageRxOption(sourceRxOption)
                                        .then((targetRxOptionObjectId: string) => {
                                            migrationResponse.successfull.push({ objectId: targetRxOptionObjectId, objectName: sourceRxOption.name });
                                        })
                                        .catch((err) => {
                                            npmlog.error(NAMESPACE, err?.message, err);
                                            migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceRxOption.name, cause: err.message } as MigrationResponseObject]];
                                        });
                                } else {
                                    npmlog.error(NAMESPACE, err?.message, err);
                                    migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceRxOption.name, cause: err.message } as MigrationResponseObject]];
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
                sourceEnvironment: migrationRequest.sourceEnvironment,
                targetEnvironment: migrationRequest.targetEnvironment,
                objects: migrationResponse.unsuccessfull.map((unsuccessfull) => {
                    return { objectId: unsuccessfull.objectId, targetName: unsuccessfull.objectName } as MigrationRequestObject;
                })
            };
        }

        return Promise.resolve(migrationResponse);
    };
}

export default new RxOptionMigrationService();
