import npmlog from 'npmlog';
import MigrationRequest, { MigrationRequestObject } from '../../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../../dtos/migration.response.dto';
import NotFoundError from '../../errors/not-found.error';
import { IPackage } from '../../types/object.types';
import CMApiService from '../api/cm.api.service';
import MCMApiService from '../api/mcm.api.servic';
import SearchApiService from '../api/search.api.service';
import IMigrationService from './migration.service';

/**
Package migration
The package migration receives the source package rx options objectId and returns the migrated package  objectId or throws an Exception
Get the Package by objectId from the source environment with association expansion level 2 using CM Service.
    If the Package exists in the target environment
        Patch the Package in the target environment using MCM Service.
    If the Package not exists in the target environment
        create the Package in the target environment using MCM Service.
        return the target package’s objectId
*/

const NAMESPACE = 'Package migration service';

class PackageMigrationService implements IMigrationService {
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
                    .getByObjectTypeAndId<IPackage>(migrationRequest.objectType, objectId, 2)
                    .then(async (sourcePackage: IPackage) => {
                        sourcePackage.name = targetName ? targetName : sourcePackage.name;
                        await targetSearchApiService
                            .getByObjectTypeAndName<IPackage>(migrationRequest.objectType, sourcePackage.name)
                            .then(async (targetPackage) => {
                                await targetCMApiService
                                    .unlockObjectIfItsLockedByObjectTypeAndId(migrationRequest.objectType, targetPackage.objectId!)
                                    .then(async () => {
                                        await targetMCMApiService
                                            .patchPackageRxOption(targetPackage.objectId!, sourcePackage)
                                            .then(() => {
                                                migrationResponse.successfull.push({ objectId: targetPackage.objectId!, objectName: sourcePackage.name });
                                            })
                                            .catch((err) => {
                                                npmlog.error(NAMESPACE, err?.message, err);
                                                migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourcePackage.name, cause: err.message } as MigrationResponseObject]];
                                            });
                                    })
                                    .catch((err) => {
                                        npmlog.error(NAMESPACE, err?.message, err);
                                        migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourcePackage.name, cause: err.message } as MigrationResponseObject]];
                                    });
                            })
                            .catch(async (err: Error) => {
                                if (err instanceof NotFoundError) {
                                    delete sourcePackage.objectId;

                                    await targetMCMApiService
                                        .createPackageRxOption(sourcePackage)
                                        .then((targetPackageObjectId: string) => {
                                            migrationResponse.successfull.push({ objectId: targetPackageObjectId, objectName: sourcePackage.name });
                                        })
                                        .catch((err) => {
                                            npmlog.error(NAMESPACE, err?.message, err);
                                            migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourcePackage.name, cause: err.message } as MigrationResponseObject]];
                                        });
                                } else {
                                    npmlog.error(NAMESPACE, err?.message, err);
                                    migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourcePackage.name, cause: err.message } as MigrationResponseObject]];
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

export default new PackageMigrationService();
