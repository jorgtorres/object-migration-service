import npmlog from 'npmlog';
import MigrationRequest, { MigrationRequestObject } from '../../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../../dtos/migration.response.dto';
import NotFoundError from '../../errors/not-found.error';
import { INetworkDetail, IProduct } from '../../types/object.types';
import CMApiService from '../api/cm.api.service';
import NMApiService from '../api/nm.api.service';
import SearchApiService from '../api/search.api.service';
import IMigrationService from './migration.service';

/**
Network Detail migration
The network detail migration receives the source objectId and returns the migrated objectId or throws an Exception
Get the Network Detail by objectId from the source environment with association expansion level 0 using CM Service.
    If the Network Detail exists in the target environment
        If its locked   
            unlock it
        Patch the  Network Detail in the target environment using NM Service.
    If the Network Detail not exists in the target environment
        create the Network Detail in the target environment using NM Service.
        return the target objectId
*/

const NAMESPACE = 'Network details migration service';

class NetworkDetailMigrationService implements IMigrationService {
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
        const targetNMApiService = new NMApiService().withEnvironment(migrationRequest.targetEnvironment);

        await Promise.all<any>(
            migrationRequest.objects.map(async ({ objectId, targetName }) => {
                await sourceCMApiService
                    .getByObjectTypeAndId<IProduct>(migrationRequest.objectType, objectId, 0)
                    .then(async (sourceNetworkDetail: INetworkDetail) => {
                        sourceNetworkDetail.name = targetName ? targetName : sourceNetworkDetail.name;
                        await targetSearchApiService
                            .getByObjectTypeAndName<INetworkDetail>(migrationRequest.objectType, sourceNetworkDetail.name)
                            .then(async (targetNetworkDetail) => {
                                await targetCMApiService
                                    .unlockObjectIfItsLockedByObjectTypeAndId(migrationRequest.objectType, targetNetworkDetail.objectId!)
                                    .then(async () => {
                                        await targetNMApiService
                                            .patchNetworkDetail(targetNetworkDetail.objectId!, sourceNetworkDetail)
                                            .then(() => {
                                                migrationResponse.successfull.push({ objectId: targetNetworkDetail.objectId!, objectName: sourceNetworkDetail.name });
                                            })
                                            .catch((err) => {
                                                npmlog.error(NAMESPACE, err?.message, err);
                                                migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceNetworkDetail.name, cause: err.message } as MigrationResponseObject]];
                                            });
                                    })
                                    .catch((err) => {
                                        npmlog.error(NAMESPACE, err?.message, err);
                                        migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceNetworkDetail.name, cause: err.message } as MigrationResponseObject]];
                                    });
                            })
                            .catch(async (err: Error) => {
                                if (err instanceof NotFoundError) {
                                    delete sourceNetworkDetail.objectId;

                                    await targetNMApiService
                                        .createNetworkDetail(sourceNetworkDetail)
                                        .then((targetNetworkDetailObjectId: string) => {
                                            migrationResponse.successfull.push({ objectId: targetNetworkDetailObjectId, objectName: sourceNetworkDetail.name });
                                        })
                                        .catch((err) => {
                                            npmlog.error(NAMESPACE, err?.message, err);
                                            migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceNetworkDetail.name, cause: err.message } as MigrationResponseObject]];
                                        });
                                } else {
                                    npmlog.error(NAMESPACE, err?.message, err);
                                    migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceNetworkDetail.name, cause: err.message } as MigrationResponseObject]];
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

export default new NetworkDetailMigrationService();
