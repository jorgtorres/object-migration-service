import npmlog from 'npmlog';
import MigrationRequest, { MigrationRequestObject } from '../../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../../dtos/migration.response.dto';
import NotFoundError from '../../errors/not-found.error';
import { IProduct, IRatingArea } from '../../types/object.types';
import CMApiService from '../api/cm.api.service';
import NMApiService from '../api/nm.api.service';
import SearchApiService from '../api/search.api.service';
import IMigrationService from './migration.service';

/**
RatingArea migration
The RatingArea migration receives the source ratingarea’s objectId and returns the migrated rating area’s objectId or throws an Exception
Get the RatingArea bt objectId from the source environment with association expansion level 2 using CM Service.
    If the RatingArea exists in the target environment
        Patch the  RatingArea in the target environment using NM Service.
    If the RatingArea not exists in the target environment
        create the RatingArea in the target environment using NM Service.
        return the target ratingArea’s objectId
*/

const NAMESPACE = 'Rating area migration service';

class RatingAreaMigrationService implements IMigrationService {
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
                    .getByObjectTypeAndId<IRatingArea>(migrationRequest.objectType, objectId, 2)
                    .then(async (sourceRatingArea: IRatingArea) => {
                        sourceRatingArea.name = targetName ? targetName : sourceRatingArea.name;
                        await targetSearchApiService
                            .getByObjectTypeAndName<IRatingArea>(migrationRequest.objectType, sourceRatingArea.name)
                            .then(async (targetRatingArea) => {
                                await targetCMApiService
                                    .unlockObjectIfItsLockedByObjectTypeAndId(migrationRequest.objectType, targetRatingArea.objectId!)
                                    .then(async () => {
                                        await targetNMApiService
                                            .patchRatingArea(targetRatingArea.objectId!, sourceRatingArea)
                                            .then(() => {
                                                migrationResponse.successfull.push({ objectId: targetRatingArea.objectId!, objectName: sourceRatingArea.name });
                                            })
                                            .catch((err) => {
                                                npmlog.error(NAMESPACE, err?.message, err);
                                                migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceRatingArea.name, cause: err.message } as MigrationResponseObject]];
                                            });
                                    })
                                    .catch((err) => {
                                        npmlog.error(NAMESPACE, err?.message, err);
                                        migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceRatingArea.name, cause: err.message } as MigrationResponseObject]];
                                    });
                            })
                            .catch(async (err: Error) => {
                                if (err instanceof NotFoundError) {
                                    delete sourceRatingArea.objectId;

                                    await targetNMApiService
                                        .createRatingArea(sourceRatingArea)
                                        .then((targetRatingAreaObjectId: string) => {
                                            migrationResponse.successfull.push({ objectId: targetRatingAreaObjectId, objectName: sourceRatingArea.name });
                                        })
                                        .catch((err) => {
                                            npmlog.error(NAMESPACE, err?.message, err);
                                            migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceRatingArea.name, cause: err.message } as MigrationResponseObject]];
                                        });
                                } else {
                                    npmlog.error(NAMESPACE, err?.message, err);
                                    migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceRatingArea.name, cause: err.message } as MigrationResponseObject]];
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

export default new RatingAreaMigrationService();
