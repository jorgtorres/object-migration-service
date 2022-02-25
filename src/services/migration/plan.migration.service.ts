import npmlog from 'npmlog';
import MigrationRequest from '../../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../../dtos/migration.response.dto';
import HRError from '../../errors/hr-error.error';
import NotFoundError from '../../errors/not-found.error';
import NotProductError from '../../errors/not-product.error';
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
        const sourceSearchApiService = new SearchApiService().withEnvironment(migrationRequest.sourceEnvironment, migrationRequest);
        const targetSearchApiService = new SearchApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);
        const targetPPMApiService = new PPMApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);

        const fix_product_id_association = (plan: IPlan) => {
            if (!plan?.linkedProducts?.length) throw new NotProductError('Linked product cannot be found in source environment');
            const productName = plan.linkedProducts[0].name;
            delete plan.associations;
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
                                    if (sourcePlanMigrationResponse?.successful?.length) {
                                        sourcePlan.sourceObjectId = sourcePlanMigrationResponse?.successful[0]?.objectId;
                                    } else {
                                        if (sourcePlanMigrationResponse?.unsuccessful) {
                                            for (const unsuccessfulMigratedPlan of sourcePlanMigrationResponse?.unsuccessful) {
                                                appendUnsucessfulResponse(unsuccessfulMigratedPlan);
                                            }
                                        }
                                    }
                                })
                                .catch((e: any) => {
                                    npmlog.error(NAMESPACE, e?.message, e);
                                    appendUnsucessfulResponse({ objectId: sourcePlan.objectId!, objectName: sourcePlan.name, cause: e.message, errors: 1 });
                                });
                        } else {
                            npmlog.error(NAMESPACE, err?.message, err);
                            appendUnsucessfulResponse({ objectId: sourcePlan.objectId!, objectName: sourcePlan.name, cause: err.message, errors: 1 });
                        }
                    });
            } catch (err: any) {
                npmlog.error(NAMESPACE, err?.message, err);
                appendUnsucessfulResponse({ objectId: sourcePlan.objectId!, objectName: sourcePlan.name, cause: err.message, errors: 1 });
            }
        };

        const appendUnsucessfulResponse = (migrationResponseObject: MigrationResponseObject) => {
            const responseObject = { ...migrationResponseObject };
            if (!migrationResponse.unsuccessful) {
                migrationResponse.unsuccessful = [];
            }
            migrationResponse?.unsuccessful?.push(responseObject);
        };

        await Promise.all<any>(
            migrationRequest.objects.map(async ({ objectId, targetName }) => {
                let errors = 0;
                const sourcePlan: IPlan = await sourceCMApiService.getByObjectTypeAndId<IPlan>(migrationRequest.objectType, objectId, 2);
                try {
                    delete sourcePlan.sourceObjectId;
                    sourcePlan.name = targetName ? targetName : sourcePlan.name;

                    fix_product_id_association(sourcePlan);

                    const targetPlanObjectId = await targetPPMApiService.createPlan(sourcePlan);

                    const responseObject = { objectId: targetPlanObjectId, objectName: sourcePlan.name, errors };
                    migrationResponse?.successful?.push({ ...responseObject });
                } catch (err: any) {
                    if (err instanceof NotProductError) {
                        npmlog.error(NAMESPACE, err?.message, err);
                        errors++;
                        appendUnsucessfulResponse({ objectId, objectName: targetName, cause: err.message, errors });
                    } else if (err instanceof HRError) {
                        if (err.httpStatusCode && [409, 500].includes(err.httpStatusCode)) {
                            const query = {
                                $query: {
                                    $and: [
                                        {
                                            name: {
                                                $exact: true,
                                                $value: targetName
                                            }
                                        }
                                    ]
                                }
                            };
                            await targetSearchApiService
                                .getObjectsByObjectTypeAndIdAdvanced<IPlan[]>(ObjectTypeEnum.PLAN, query)
                                .then(async (plans: IPlan[]) => {
                                    if (plans?.length > 0) {
                                        const plan = plans[0];
                                        npmlog.info(NAMESPACE, `Need to Patch Plan [${plan.name}] with latest updates`);
                                        await targetPPMApiService.unlockObjectByObjectTypeAndId(migrationRequest.objectType, plan.objectId!);
                                        await targetPPMApiService.patchPlan(plan.objectId!, sourcePlan);
                                        await targetPPMApiService.unlockObjectByObjectTypeAndId(migrationRequest.objectType, plan.objectId!);
                                        const responseObject = { objectId: plan.objectId!, objectName: sourcePlan.name, errors };
                                        migrationResponse.successful.push({ ...responseObject });
                                    }
                                })
                                .catch((e: Error) => {
                                    npmlog.error(NAMESPACE, e?.message, e);
                                    errors++;
                                    appendUnsucessfulResponse({ objectId, objectName: targetName, cause: e.message, errors });
                                });
                        } else if (err.httpStatusCode && ![200, 201].includes(err.httpStatusCode)) {
                            if (err.errorDetails.length && err.errorDetails[0]?.includes('product does not exists')) {
                                npmlog.info(NAMESPACE, 'Associated Product is missing in destination system. So, creating product first');
                                try {
                                    const prod_name = sourcePlan.linkedProducts[0].name;
                                    const query = {
                                        $query: {
                                            $and: [
                                                {
                                                    name: {
                                                        $exact: true,
                                                        $value: prod_name
                                                    }
                                                }
                                            ]
                                        }
                                    };
                                    const search_obj = await sourceSearchApiService.getObjectsByObjectTypeAndIdAdvanced<IProduct[]>(ObjectTypeEnum.PRODUCT, query);
                                    const prod_id = search_obj[0]?.objectId;
                                    if (prod_id) {
                                        await sourceCMApiService
                                            .getByObjectTypeAndId<IProduct>(ObjectTypeEnum.PRODUCT, prod_id, 2)
                                            .then(async (prod_json: IProduct) => {
                                                const productMigrationRequest: MigrationRequest = {
                                                    ...migrationRequest,
                                                    objectType: ObjectTypeEnum.PRODUCT,
                                                    objects: [{ objectId: prod_json.objectId!, targetName: prod_json.name }]
                                                };
                                                await productMigrationService
                                                    .migrate(productMigrationRequest)
                                                    .then(async (productMigrationResponse: MigrationResponse) => {
                                                        if (productMigrationResponse.successful.length) {
                                                            const planMigrationRequest: MigrationRequest = {
                                                                ...migrationRequest,
                                                                objects: [{ objectId: objectId, targetName: targetName }]
                                                            };
                                                            await new PlanMigrationService()
                                                                .migrate(planMigrationRequest)
                                                                .then(async (planMigrationResponse: MigrationResponse) => {
                                                                    if (planMigrationResponse.successful.length) {
                                                                        migrationResponse.successful.push({
                                                                            objectId: planMigrationResponse?.successful[0]?.objectId,
                                                                            objectName: planMigrationResponse?.successful[0]?.objectName,
                                                                            errors
                                                                        });
                                                                    } else {
                                                                        if (planMigrationResponse?.unsuccessful) {
                                                                            for (const unsuccessfulMigratedPlan of planMigrationResponse.unsuccessful) {
                                                                                appendUnsucessfulResponse(unsuccessfulMigratedPlan);
                                                                            }
                                                                        }
                                                                    }
                                                                })
                                                                .catch((e: any) => {
                                                                    npmlog.error(NAMESPACE, e?.message, e);
                                                                    errors++;
                                                                    appendUnsucessfulResponse({ objectId: sourcePlan.objectId!, objectName: sourcePlan.name, cause: e.message, errors });
                                                                });
                                                        } else {
                                                            errors++;
                                                            if (productMigrationResponse?.unsuccessful) {
                                                                for (const unsuccessfulMigratedProduct of productMigrationResponse.unsuccessful) {
                                                                    appendUnsucessfulResponse(unsuccessfulMigratedProduct);
                                                                }
                                                            }
                                                        }
                                                    })
                                                    .catch((e) => {
                                                        npmlog.error(NAMESPACE, e?.message, e);
                                                        errors++;
                                                        appendUnsucessfulResponse({ objectId, objectName: targetName, cause: e.message, errors });
                                                    });
                                            })
                                            .catch((e) => {
                                                npmlog.error(NAMESPACE, e?.message, e);
                                                errors++;
                                                appendUnsucessfulResponse({ objectId, objectName: targetName, cause: e.message, errors });
                                            });
                                    } else {
                                        const message = 'Associated Product is not found in source system';
                                        npmlog.error(NAMESPACE, message);
                                        errors++;
                                        appendUnsucessfulResponse({ objectId, objectName: targetName, cause: message, errors });
                                    }
                                } catch (e: any) {
                                    npmlog.error(NAMESPACE, 'Associated Product is not found in source system');
                                    errors++;
                                    appendUnsucessfulResponse({ objectId, objectName: targetName, cause: e.message, errors });
                                }
                            } else {
                                npmlog.error(NAMESPACE, err?.message, err);
                                errors++;
                                appendUnsucessfulResponse({ objectId, objectName: targetName, cause: err.message, errors });
                            }
                        } else {
                            await targetPPMApiService.unlockObjectByObjectTypeAndId(migrationRequest.objectType, sourcePlan.objectId!);
                            migrateSourcePlan(sourcePlan?.sourceObjectId!, sourcePlan);
                        }
                    } else {
                        npmlog.error(NAMESPACE, err?.message, err);
                        errors++;
                        appendUnsucessfulResponse({ objectId, objectName: targetName, cause: err.message, errors });
                    }
                }
            })
        );

        return Promise.resolve(migrationResponse);
    };
}

export default new PlanMigrationService();
