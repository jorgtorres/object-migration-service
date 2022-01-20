import npmlog from 'npmlog';
import MigrationRequest, { MigrationRequestObject } from '../../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../../dtos/migration.response.dto';
import { AbbreviationSearchObject, ServiceSearchObject } from '../../dtos/search.response.dto';
import NotFoundError from '../../errors/not-found.error';
import { AbbreviationTypeEnum } from '../../types/abbreviation.types';
import { IAbbreviation, IService } from '../../types/object.types';
import CMApiService from '../api/cm.api.service';
import PPMApiService from '../api/ppm.api.service';
import SearchApiService from '../api/search.api.service';
import IMigrationService from './migration.service';

/**
    Service migration
    The service migration receives the source service’s objectId and returns the migrated service’s objectId or throws an Exception.
    Get the Service by objectId from the source environment with association expansion level w using CM Service.
    If the Service exists in the target environment
        If its locked
            unlock it
        return the existing Service’s objectId
    If the Service not exists in the target environment
        search for the abbreviation in the source environment
        create the Service/Abbreviation in the target environment using PPM Service
        return the created Service’s objectId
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
        const sourceSearchApiService = new SearchApiService().withEnvironment(migrationRequest.sourceEnvironment, migrationRequest);
        const targetSearchApiService = new SearchApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);
        const targetPPMApiService = new PPMApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);

        let errors = 0;

        await Promise.all<any>(
            migrationRequest.objects.map(async ({ objectId, targetName }) => {
                await sourceCMApiService
                    .getByObjectTypeAndId<IService>(migrationRequest.objectType, objectId, 2)
                    .then(async (sourceService: IService) => {
                        sourceService.name = targetName ? targetName : sourceService.name;
                        const serviceSearchCriteria: ServiceSearchObject = {
                            originalServiceName: sourceService.originalServiceName,
                            category: sourceService.category,
                            subCategory: sourceService.subCategory,
                            level: sourceService.level
                        };
                        await targetSearchApiService
                            .getServiceByCriteria<IService>(serviceSearchCriteria)
                            .then(async (targetService: IService) => {
                                await targetCMApiService
                                    .unlockObjectIfItsLockedByObjectTypeAndId(migrationRequest.objectType, targetService.objectId!)
                                    .then(async () => {
                                        migrationResponse.successful.push({ objectId: targetService.objectId!, objectName: sourceService.name, errors });
                                    })
                                    .catch((err) => {
                                        npmlog.error(NAMESPACE, err?.message, err);
                                        migrationResponse.unsuccessful = [...[{ objectId, objectName: sourceService.name, cause: err.message, errors: 1 } as MigrationResponseObject]];
                                    });
                            })
                            .catch(async (err: Error) => {
                                if (err instanceof NotFoundError) {
                                    const abbreviationSearchCriteria: AbbreviationSearchObject = {
                                        component: AbbreviationTypeEnum.serviceComponent,
                                        originalTerm: sourceService.originalServiceName
                                    };
                                    try {
                                        const sourceAbbreviation: IAbbreviation = await sourceSearchApiService.getAbbreviationByCriteria<IAbbreviation>(abbreviationSearchCriteria);

                                        delete sourceService.catalogueId;

                                        await targetPPMApiService
                                            .createService({ ...sourceService, abbreviation: sourceAbbreviation.abbreviatedTerm })
                                            .then(async (serviceId: string) => {
                                                migrationResponse.successful.push({ objectId: serviceId, objectName: sourceService.name, errors });
                                            })
                                            .catch((err: any) => {
                                                npmlog.error(NAMESPACE, err?.message, err);
                                                migrationResponse.unsuccessful = [...[{ objectId, objectName: sourceService.name, cause: err.message, errors: 1 } as MigrationResponseObject]];
                                            });
                                    } catch (err: any) {
                                        npmlog.error(NAMESPACE, err?.message, err);
                                        migrationResponse.unsuccessful = [...[{ objectId, objectName: sourceService.name, cause: err.message, errors: 1 } as MigrationResponseObject]];
                                    }
                                } else {
                                    npmlog.error(NAMESPACE, err?.message, err);
                                    migrationResponse.unsuccessful = [...[{ objectId, objectName: sourceService.name, cause: err.message, errors: 1 } as MigrationResponseObject]];
                                }
                            });
                    })
                    .catch((err) => {
                        npmlog.error(NAMESPACE, err?.message, err);
                        migrationResponse.unsuccessful = [...[{ objectId, objectName: targetName, cause: err.message, errors: 1 } as MigrationResponseObject]];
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
