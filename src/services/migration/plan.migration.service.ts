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
Get the Plans by objectId from the source environment with association expansion level 2 using CM Service.
    If the Plans exists in the target environment
        Patch the Plans in the target environment using PPM Service.
    If the Plans not exists in the target environment
        create the Plans in the target environment using PPM Service.
        return the target plan’s objectId
*/

const NAMESPACE = 'Plan migration service';

class PlanMigrationService implements IMigrationService {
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
        const targetPPMApiService = new PPMApiService().withEnviroment(migrationRequest.targetEnviroment);

        const fix_product_id_association = (plan: IPlan) => {
            const productName = plan.linkedProducts[0].name;
            delete plan?.associations;
            plan.linkedProducts[0] = { name: productName, objectType: ObjectTypeEnum.PRODUCT };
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
                                    if (sourcePlanMigrationResponse.successfull.length) {
                                        sourcePlan.sourceObjectId = sourcePlanMigrationResponse.successfull[0].objectId;
                                    } else {
                                        npmlog.error(NAMESPACE, sourcePlanMigrationResponse?.error!, null);
                                        migrationResponse.unsuccessfull = [
                                            ...[{ objectId: sourcePlan.objectId, objectName: sourcePlan.name, cause: sourcePlanMigrationResponse.error } as MigrationResponseObject]
                                        ];
                                    }
                                })
                                .catch((err) => {
                                    npmlog.error(NAMESPACE, err?.message, err);
                                    migrationResponse.unsuccessfull = [...[{ objectId: sourcePlan.objectId, objectName: sourcePlan.name, cause: err.message } as MigrationResponseObject]];
                                });
                        } else {
                            npmlog.error(NAMESPACE, err?.message, err);
                            migrationResponse.unsuccessfull = [...[{ objectId: sourcePlan.objectId, objectName: sourcePlan.name, cause: err.message } as MigrationResponseObject]];
                        }
                    });
            } catch (err) {
                npmlog.error(NAMESPACE, err?.message, err);
                migrationResponse.unsuccessfull = [...[{ objectId: sourcePlan.objectId, objectName: sourcePlan.name, cause: err.message } as MigrationResponseObject]];
            }
        };

        const migratePlan = async (sourcePlan: IPlan) => {
            try {
                //delete sourcePlan?.objectId;
                const targetPlan = await targetSearchApiService.getByObjectTypeAndName<IPlan>(ObjectTypeEnum.PLAN, sourcePlan.name);
                await targetCMApiService.unlockObjectIfItsLockedByObjectTypeAndId(migrationRequest.objectType, targetPlan.objectId!);
                if (sourcePlan?.sourceObjectId) {
                    await migrateSourcePlan(sourcePlan?.sourceObjectId, sourcePlan);
                }
                await targetPPMApiService.patchPlan(targetPlan.objectId!, sourcePlan);
                migrationResponse.successfull.push({ objectId: targetPlan.objectId!, objectName: sourcePlan.name });
            } catch (err) {
                if (err instanceof NotFoundError) {
                    try {
                        if (sourcePlan?.sourceObjectId) {
                            await migrateSourcePlan(sourcePlan?.sourceObjectId, sourcePlan);
                        }
                        let targetPlanObjectId = await targetPPMApiService.createPlan(sourcePlan);
                        migrationResponse.successfull.push({ objectId: targetPlanObjectId, objectName: sourcePlan.name });
                    } catch (err) {
                        npmlog.error(NAMESPACE, err?.message, err);
                        migrationResponse.unsuccessfull = [...[{ objectId: sourcePlan.objectId, objectName: sourcePlan.name, cause: err.message } as MigrationResponseObject]];
                    }
                } else {
                    npmlog.error(NAMESPACE, err?.message, err);
                    migrationResponse.unsuccessfull = [...[{ objectId: sourcePlan.objectId, objectName: sourcePlan.name, cause: err.message } as MigrationResponseObject]];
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
                        let products: IProduct[];
                        if (sourcePlan?.linkedProducts.length) {
                            products = [...sourcePlan?.linkedProducts];
                        } else {
                            const product = await sourceCMApiService.getByObjectTypeAndId<IProduct>(ObjectTypeEnum.PRODUCT, sourcePlan.associations.linkedProducts[0].objectId);
                            products = [product];
                        }

                        fix_product_id_association(sourcePlan);
                        await targetSearchApiService
                            .getByObjectTypeAndName<IProduct>(ObjectTypeEnum.PRODUCT, products[0].name)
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
                                        objects: [{ objectId: products[0].objectId!, targetName: products[0].name }]
                                    };
                                    await productMigrationService
                                        .migrate(productMigrationRequest)
                                        .then(async (migrationResponse: MigrationResponse) => {
                                            if (migrationResponse.successfull.length) {
                                                sourcePlan.associations = {
                                                    linkedProducts: migrationResponse.successfull.map((migrated) => ({ objectId: migrated.objectId }))
                                                };
                                                // Keep going with plan search
                                                await migratePlan(sourcePlan);
                                            } else {
                                                npmlog.error(NAMESPACE, err?.message, err);
                                                migrationResponse.unsuccessfull = [...[{ objectId, objectName: targetName, cause: err.message } as MigrationResponseObject]];
                                            }
                                        })
                                        .catch((err) => {
                                            npmlog.error(NAMESPACE, err?.message, err);
                                            migrationResponse.unsuccessfull = [...[{ objectId, objectName: targetName, cause: err.message } as MigrationResponseObject]];
                                        });
                                } else {
                                    npmlog.error(NAMESPACE, err?.message, err);
                                    migrationResponse.unsuccessfull = [...[{ objectId, objectName: targetName, cause: err.message } as MigrationResponseObject]];
                                }
                            });
                    } else {
                        await migratePlan(sourcePlan);
                    }
                } catch (err) {
                    npmlog.error(NAMESPACE, err?.message, err);
                    migrationResponse.unsuccessfull = [...[{ objectId, objectName: targetName, cause: err.message } as MigrationResponseObject]];
                }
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

export default new PlanMigrationService();
