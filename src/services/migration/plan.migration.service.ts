import npmlog from 'npmlog';
import MigrationRequest, { MigrationRequestObject } from '../../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../../dtos/migration.response.dto';
import NotFoundError from '../../errors/not-found.error';
import { IPlan, IProduct, ObjectTypeEnum } from '../../types/object.types';
import CMApiService from '../api/cm.api.service';
import PPMApiService from '../api/ppm.api.service';
import SearchApiService from '../api/search.api.service';
import IMigrationService from './migration.service';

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
            plan.linkedProducts = [{ name: productName, objectType: ObjectTypeEnum.PRODUCT }];
        };

        const migrateNewPlan = async (products: IProduct[], sourcePlan: IPlan) => {
            try {
                delete sourcePlan?.objectId;

                for (let product of products) {
                    await targetSearchApiService
                        .getByObjectTypeAndName<IProduct>(migrationRequest.objectType, product.name)
                        .then(async (targetProduct) => {
                            product = targetProduct;
                        })
                        .catch(async (err: Error) => {
                            product.objectId = await targetPPMApiService.createProduct(product);
                        });
                }
                sourcePlan?.associations && (sourcePlan.associations.linkedProducts = products?.map((product: IProduct) => product.objectId!));
                sourcePlan.linkedProducts = products;
                let targetPlanObjectId = await targetPPMApiService.createPlan(sourcePlan);
                migrationResponse.successfull.push({ objectId: targetPlanObjectId, objectName: sourcePlan.name });
            } catch (err) {
                npmlog.error(NAMESPACE, err?.message, err);
                migrationResponse.unsuccessfull = [...[{ objectId: sourcePlan.objectId, objectName: sourcePlan.name, cause: err.message } as MigrationResponseObject]];
            }
        };

        const migrateExistingPlan = async (products: IProduct[], sourcePlan: IPlan, targetPlan: IPlan) => {
            try {
                await targetCMApiService.unlockObjectIfItsLockedByObjectTypeAndId(migrationRequest.objectType, targetPlan.objectId!);
                await targetPPMApiService.patchPlan(targetPlan.objectId!, sourcePlan);
                migrationResponse.successfull.push({ objectId: targetPlan.objectId!, objectName: sourcePlan.name });
            } catch (err) {
                npmlog.error(NAMESPACE, err?.message, err);
                migrationResponse.unsuccessfull = [...[{ objectId: targetPlan.objectId, objectName: targetPlan.name, cause: err.message } as MigrationResponseObject]];
            }
        };

        await Promise.all<any>(
            migrationRequest.objects.map(async ({ objectId, targetName }) => {
                try {
                    const sourcePlan: IPlan = await sourceCMApiService.getByObjectTypeAndId<IPlan>(migrationRequest.objectType, objectId, 2);
                    const products = [...sourcePlan?.linkedProducts];
                    delete sourcePlan.sourceObjectId;
                    sourcePlan.name = targetName ? targetName : sourcePlan.name;
                    fix_product_id_association(sourcePlan);
                    await targetSearchApiService
                        .getByObjectTypeAndName<IPlan>(migrationRequest.objectType, sourcePlan.name)
                        .then(async (targetPlan) => {
                            await migrateExistingPlan(products, sourcePlan, targetPlan);
                        })
                        .catch(async (err: Error) => {
                            if (err instanceof NotFoundError) {
                                await migrateNewPlan(products, sourcePlan);
                            } else {
                                npmlog.error(NAMESPACE, err?.message, err);
                                migrationResponse.unsuccessfull = [...[{ objectId, objectName: targetName, cause: err.message } as MigrationResponseObject]];
                            }
                        });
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
