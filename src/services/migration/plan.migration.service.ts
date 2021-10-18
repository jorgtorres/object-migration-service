import npmlog from 'npmlog';
import MigrationRequest, { MigrationRequestObject } from '../../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../../dtos/migration.response.dto';
import NotFoundError from '../../errors/not-found.error';
import { IPlan, IProduct, ObjectTypeEnum } from '../../types/object.types';
import CMApiService from '../api/cm.api.service';
import PPMApiService from '../api/ppm.api.service';
import SearchApiService from '../api/search.api.service';
import IMigrationService from './migration.service';
import productMigrationService from './product.migration.service';

/**
Plan migration
The package plans migration receives the source package plans objectId and returns the migrated package plans objectId or throws an Exception
For further Technical Design refer to the following link: 
https://highroads.atlassian.net/wiki/spaces/ENGINEERIN/pages/1959100533/Technical+Design+-+Node+Migration+Part+1
*/

const NAMESPACE = 'Plan migration service';

class PlanMigrationService implements IMigrationService {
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

        const fix_product_id_association = (plan: IPlan) => {
            const productName = plan.linkedProducts[0].name;
            delete plan?.associations;
            plan.linkedProducts = [{ name: productName, objectType: ObjectTypeEnum.PRODUCT }];
        };

        const migrateSourcePlan = async (sourceObjectId: string, sourcePlan: IPlan) => {
            try {
                const rootPlan: IPlan = await sourceCMApiService.getByObjectTypeAndId<IPlan>(migrationRequest.objectType, sourceObjectId, 0);
                await targetSearchApiService
                    .getByObjectTypeAndName<IPlan>(migrationRequest.objectType, rootPlan.name)
                    .then(async (targetSourcePlan: IPlan) => {
                        sourcePlan.sourceObjectId = targetSourcePlan.objectId;
                    })
                    .catch(async (err: Error) => {
                        if (err instanceof NotFoundError) {
                            const sourcePlanMigrationRequest: MigrationRequest = {
                                ...migrationRequest,
                                objects: [{ objectId: rootPlan.objectId!, targetName: rootPlan.name }]
                            };
                            await new PlanMigrationService()
                                .migrate(sourcePlanMigrationRequest)
                                .then(async (sourcePlanMigrationResponse: MigrationResponse) => {
                                    if (sourcePlanMigrationResponse.successful.length) {
                                        sourcePlan.sourceObjectId = sourcePlanMigrationResponse.successful[0].objectId;
                                    } else {
                                        npmlog.error(NAMESPACE, sourcePlanMigrationResponse?.error!, null);
                                        migrationResponse.unsuccessful = [
                                            ...[{ objectId: sourcePlan.objectId, objectName: sourcePlan.name, cause: sourcePlanMigrationResponse.error } as MigrationResponseObject]
                                        ];
                                        const message = err?.message || JSON.stringify(err);
                                        migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                    }
                                })
                                .catch((err: any) => {
                                    npmlog.error(NAMESPACE, err?.message, err);
                                    migrationResponse.unsuccessful = [...[{ objectId: sourcePlan.objectId, objectName: sourcePlan.name, cause: err.message } as MigrationResponseObject]];
                                    const message = err?.message || JSON.stringify(err);
                                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                });
                        } else {
                            npmlog.error(NAMESPACE, err?.message, err);
                            migrationResponse.unsuccessful = [...[{ objectId: sourcePlan.objectId, objectName: sourcePlan.name, cause: err.message } as MigrationResponseObject]];
                            const message = err?.message || JSON.stringify(err);
                            migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                        }
                    });
            } catch (err: any) {
                npmlog.error(NAMESPACE, err?.message, err);
                migrationResponse.unsuccessful = [...[{ objectId: sourcePlan.objectId, objectName: sourcePlan.name, cause: err.message } as MigrationResponseObject]];
                const message = err?.message || JSON.stringify(err);
                migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
            }
        };

        const migratePlan = async (sourcePlan: IPlan) => {
            try {
                //delete sourcePlan?.objectId;
                const targetPlan = await targetSearchApiService.getByObjectTypeAndName<IPlan>(ObjectTypeEnum.PLAN, sourcePlan.name);
                await targetCMApiService.unlockObjectIfItsLockedByObjectTypeAndId(migrationRequest.objectType, targetPlan.objectId!);
                if (sourcePlan?.sourceObjectId && sourcePlan.sourceObjectId !== sourcePlan.objectId) {
                    npmlog.info(NAMESPACE, 'Key found for Source Plan');
                    await migrateSourcePlan(sourcePlan?.sourceObjectId, sourcePlan);
                } else {
                    npmlog.info(NAMESPACE, 'Source Object ID missing');
                }
                npmlog.info(NAMESPACE, `Need to Patch Plan [${targetPlan.name}] with latest updates`);
                await targetPPMApiService.patchPlan(targetPlan.objectId!, sourcePlan);
                migrationResponse.successful.push({ objectId: targetPlan.objectId!, objectName: sourcePlan.name });
            } catch (err: any) {
                if (err instanceof NotFoundError) {
                    try {
                        if (sourcePlan?.sourceObjectId && sourcePlan.sourceObjectId !== sourcePlan.objectId) {
                            npmlog.info(NAMESPACE, 'Key found for Source Plan');
                            await migrateSourcePlan(sourcePlan?.sourceObjectId, sourcePlan);
                        } else {
                            npmlog.info(NAMESPACE, 'Source Object ID missing');
                        }
                        let targetPlanObjectId = await targetPPMApiService.createPlan(sourcePlan);
                        migrationResponse.successful.push({ objectId: targetPlanObjectId, objectName: sourcePlan.name });
                    } catch (err: any) {
                        npmlog.error(NAMESPACE, err?.message, err);
                        migrationResponse.unsuccessful = [...[{ objectId: sourcePlan.objectId, objectName: sourcePlan.name, cause: err.message } as MigrationResponseObject]];
                        const message = err?.message || JSON.stringify(err);
                        migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                    }
                } else {
                    npmlog.error(NAMESPACE, err?.message, err);
                    migrationResponse.unsuccessful = [...[{ objectId: sourcePlan.objectId, objectName: sourcePlan.name, cause: err.message } as MigrationResponseObject]];
                    const message = err?.message || JSON.stringify(err);
                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                }
            }
        };

        await Promise.all<any>(
            migrationRequest.objects.map(async ({ objectId, targetName }) => {
                try {
                    const sourcePlan: IPlan = await sourceCMApiService.getByObjectTypeAndId<IPlan>(migrationRequest.objectType, objectId, 2);
                    //delete sourcePlan.sourceObjectId;
                    sourcePlan.name = targetName ? targetName : sourcePlan.name;

                    if (sourcePlan?.associations?.linkedProducts?.length) {
                        let product: IProduct;
                        if (sourcePlan?.linkedProducts.length) {
                            product = { ...sourcePlan?.linkedProducts[0] };
                        } else {
                            product = await sourceCMApiService.getByObjectTypeAndId<IProduct>(ObjectTypeEnum.PRODUCT, sourcePlan.associations.linkedProducts[0].objectId);
                        }

                        fix_product_id_association(sourcePlan);
                        await targetSearchApiService
                            .getByObjectTypeAndName<IProduct>(ObjectTypeEnum.PRODUCT, product.name)
                            .then(async (targetProduct: IProduct) => {
                                //await migrateExistingPlan(products, sourcePlan, targetPlan);
                                sourcePlan.associations = {
                                    linkedProducts: [{ objectId: targetProduct.objectId }]
                                };
                                // Keep going with plan search
                                await migratePlan(sourcePlan);
                            })
                            .catch(async (err: Error) => {
                                if (err instanceof NotFoundError) {
                                    //await migrateNewPlan(products, sourcePlan);
                                    const productMigrationRequest: MigrationRequest = {
                                        ...migrationRequest,
                                        objectType: ObjectTypeEnum.PRODUCT,
                                        objects: [{ objectId: product.objectId!, targetName: product.name }]
                                    };
                                    await productMigrationService
                                        .migrate(productMigrationRequest)
                                        .then(async (migrationResponse: MigrationResponse) => {
                                            if (migrationResponse.successful.length) {
                                                sourcePlan.associations = {
                                                    linkedProducts: migrationResponse.successful.map((migrated) => ({ objectId: migrated.objectId }))
                                                };
                                                // Keep going with plan search
                                                await migratePlan(sourcePlan);
                                            } else {
                                                npmlog.error(NAMESPACE, err?.message, err);
                                                migrationResponse.unsuccessful = [...[{ objectId, objectName: targetName, cause: err.message } as MigrationResponseObject]];
                                                const message = err?.message || JSON.stringify(err);
                                                migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                            }
                                        })
                                        .catch((err) => {
                                            npmlog.error(NAMESPACE, err?.message, err);
                                            migrationResponse.unsuccessful = [...[{ objectId, objectName: targetName, cause: err.message } as MigrationResponseObject]];
                                            const message = err?.message || JSON.stringify(err);
                                            migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                        });
                                } else {
                                    npmlog.error(NAMESPACE, err?.message, err);
                                    migrationResponse.unsuccessful = [...[{ objectId, objectName: targetName, cause: err.message } as MigrationResponseObject]];
                                    const message = err?.message || JSON.stringify(err);
                                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                }
                            });
                    } else {
                        await migratePlan(sourcePlan);
                    }
                } catch (err: any) {
                    npmlog.error(NAMESPACE, err?.message, err);
                    migrationResponse.unsuccessful = [...[{ objectId, objectName: targetName, cause: err.message } as MigrationResponseObject]];
                    const message = err?.message || JSON.stringify(err);
                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                }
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

export default new PlanMigrationService();
