import npmlog from 'npmlog';
import MigrationRequest, { MigrationRequestObject } from '../../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../../dtos/migration.response.dto';
import { ServiceSearchObject } from '../../dtos/search.response.dto';
import NotFoundError from '../../errors/not-found.error';
import { IProduct, IService } from '../../types/object.types';
import CMApiService from '../api/cm.api.service';
import PPMApiService from '../api/ppm.api.service';
import SearchApiService from '../api/search.api.service';
import IMigrationService from './migration.service';

/**
Product migration
The product migration receives the source product’s objectId and returns the migrated product’s objectId or throws an Exception.
Get the Product by objectId from the source environment with association expansion level 0 using CM Service.
    If the Product exists in the target environment
        If its locked
            unlock it
        Patch the Product in the target environment using PPM Service
        return the existing Product’s objectId
    If the Product not exists in the target environment
        create the Product in the target environment using PPM Service
        return the created Product’s objectId
*/

const NAMESPACE = 'Service migration service';

class ServiceMigrationService implements IMigrationService {
    public migrate = async (migrationRequest: MigrationRequest): Promise<MigrationResponse> => {
        npmlog.info(NAMESPACE, `Called with ${JSON.stringify(migrationRequest)}`);

        let migrationResponse: MigrationResponse = {
            objectType: migrationRequest.objectType,
            sourceEnvironment: migrationRequest.sourceEnvironment,
            targetEnvironment: migrationRequest.targetEnvironment,
            tenant: migrationRequest.tenant,
            successful: []
        };

        const sourceCMApiService = new CMApiService().withEnvironment(migrationRequest.sourceEnvironment, migrationRequest);
        const targetCMApiService = new CMApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);
        const targetSearchApiService = new SearchApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);
        const targetPPMApiService = new PPMApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);

        await Promise.all<any>(
            migrationRequest.objects.map(async ({ objectId, targetName }) => {
                await sourceCMApiService
                    .getByObjectTypeAndId<IService>(migrationRequest.objectType, objectId, 2)
                    .then(async (sourceService: IService) => {
                        sourceService.originalServiceName = targetName ? targetName : sourceService.name;
                        const serviceSearchCriteria: ServiceSearchObject = {
                            originalServiceName: sourceService.originalServiceName,
                            category: sourceService.category,
                            subCategory: sourceService.subCategory,
                            level: sourceService.level
                        };
                        await targetSearchApiService
                            .getServiceByCriteria<IService>(serviceSearchCriteria)
                            .then(async (targetService) => {
                                await targetCMApiService
                                    .unlockObjectIfItsLockedByObjectTypeAndId(migrationRequest.objectType, targetService.objectId!)
                                    .then(async () => {
                                        await targetPPMApiService
                                            .patchProduct(targetService.objectId!, sourceService)
                                            .then((targetProductObjectId: string) => {
                                                migrationResponse.successful.push({ objectId: targetProductObjectId, objectName: sourceService.name });
                                            })
                                            .catch((err) => {
                                                npmlog.error(NAMESPACE, err?.message, err);
                                                migrationResponse.unsuccessful = [...[{ objectId, objectName: sourceService.name, cause: err.message } as MigrationResponseObject]];
                                            });
                                    })
                                    .catch((err) => {
                                        npmlog.error(NAMESPACE, err?.message, err);
                                        migrationResponse.unsuccessful = [...[{ objectId, objectName: sourceService.name, cause: err.message } as MigrationResponseObject]];
                                    });
                            })
                            .catch(async (err: Error) => {
                                if (err instanceof NotFoundError) {
                                    delete sourceService.objectId;

                                    await targetPPMApiService
                                        .createProduct(sourceService)
                                        .then((targetProductObjectId: string) => {
                                            migrationResponse.successful.push({ objectId: targetProductObjectId, objectName: sourceService.name });
                                        })
                                        .catch((err) => {
                                            npmlog.error(NAMESPACE, err?.message, err);
                                            migrationResponse.unsuccessful = [...[{ objectId, objectName: sourceService.name, cause: err.message } as MigrationResponseObject]];
                                        });
                                } else {
                                    npmlog.error(NAMESPACE, err?.message, err);
                                    migrationResponse.unsuccessful = [...[{ objectId, objectName: sourceService.name, cause: err.message } as MigrationResponseObject]];
                                }
                            });
                    })
                    .catch((err) => {
                        npmlog.error(NAMESPACE, err?.message, err);
                        migrationResponse.unsuccessful = [...[{ objectId, objectName: targetName, cause: err.message } as MigrationResponseObject]];
                    });
            })
        );

        if (migrationResponse.unsuccessful) {
            migrationResponse.resubmit = {
                ...migrationRequest,
                objects: migrationResponse.unsuccessful.map((unsuccessful) => {
                    return { objectId: unsuccessful.objectId, targetName: unsuccessful.objectName } as MigrationRequestObject;
                })
            };
        }

        return Promise.resolve(migrationResponse);
    };
}

export default new ServiceMigrationService();
