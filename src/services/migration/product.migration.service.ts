import npmlog from 'npmlog';
import MigrationRequest, { MigrationRequestObject } from '../../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../../dtos/migration.response.dto';
import NotFoundError from '../../errors/not-found.error';
import { IProduct } from '../../types/object.types';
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

const NAMESPACE = 'Product migration service';

class ProductMigrationService implements IMigrationService {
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
        const targetPPMApiService = new PPMApiService().withEnvironment(migrationRequest.targetEnvironment);

        await Promise.all<any>(
            migrationRequest.objects.map(async ({ objectId, targetName }) => {
                await sourceCMApiService
                    .getByObjectTypeAndId<IProduct>(migrationRequest.objectType, objectId, 2)
                    .then(async (sourceProduct: IProduct) => {
                        sourceProduct.name = targetName ? targetName : sourceProduct.name;
                        await targetSearchApiService
                            .getByObjectTypeAndName<IProduct>(migrationRequest.objectType, sourceProduct.name)
                            .then(async (targetProduct) => {
                                await targetCMApiService
                                    .unlockObjectIfItsLockedByObjectTypeAndId(migrationRequest.objectType, targetProduct.objectId!)
                                    .then(async () => {
                                        await targetPPMApiService
                                            .patchProduct(targetProduct.objectId!, sourceProduct)
                                            .then((targetProductObjectId: string) => {
                                                migrationResponse.successfull.push({ objectId: targetProductObjectId, objectName: sourceProduct.name });
                                            })
                                            .catch((err) => {
                                                npmlog.error(NAMESPACE, err?.message, err);
                                                migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceProduct.name, cause: err.message } as MigrationResponseObject]];
                                            });
                                    })
                                    .catch((err) => {
                                        npmlog.error(NAMESPACE, err?.message, err);
                                        migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceProduct.name, cause: err.message } as MigrationResponseObject]];
                                    });
                            })
                            .catch(async (err: Error) => {
                                if (err instanceof NotFoundError) {
                                    delete sourceProduct.objectId;

                                    await targetPPMApiService
                                        .createProduct(sourceProduct)
                                        .then((targetProductObjectId: string) => {
                                            migrationResponse.successfull.push({ objectId: targetProductObjectId, objectName: sourceProduct.name });
                                        })
                                        .catch((err) => {
                                            npmlog.error(NAMESPACE, err?.message, err);
                                            migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceProduct.name, cause: err.message } as MigrationResponseObject]];
                                        });
                                } else {
                                    npmlog.error(NAMESPACE, err?.message, err);
                                    migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceProduct.name, cause: err.message } as MigrationResponseObject]];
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

export default new ProductMigrationService();
