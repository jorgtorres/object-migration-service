import npmlog from 'npmlog';
import MigrationRequest, { MigrationRequestObject } from '../../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../../dtos/migration.response.dto';
import { ITemplate, ITemplateContent } from '../../types/object.types';
import CMApiService from '../api/cm.api.service';
import SearchApiService from '../api/search.api.service';
import IMigrationService from './migration.service';

/**
Template migration
The package templates migration receives the source package templates objectId and returns the migrated package templates objectId or throws an Exception
Get the templates by objectId from the source environment with association expansion level 2 using CM Service.
    If the templates exists in the target environment
        Patch the templates in the target environment using CM Service.
    If the templates not exists in the target environment
        create the templates in the target environment using CM Service.
        return the target plan’s objectId
*/

const NAMESPACE = 'Template migration service';

class TemplateMigrationService implements IMigrationService {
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
        const fs = require('fs');

        const targetTemplateUpload = async (template: ITemplate, templateContent: ITemplateContent) => {
            try {
                const FormData = require('form-data');
                const formData = new FormData();
                const fileStats = fs.statSync(template.name);
                formData.append('file', fs.readFileSync(template.name), { filename: template.name, contentType: templateContent.type, knownLength: fileStats.size });
                formData.append(
                    'metadata',
                    JSON.stringify({
                        properties: {
                            name: template.name
                        }
                    }),
                    { filename: 'metadata', contentType: 'application/json' }
                );
                await targetCMApiService.updateBinaryByObjectTypeAndId(migrationRequest.objectType, template.objectId!, formData);
            } catch (err) {
                console.log(err);
            }
        };

        await Promise.all<any>(
            migrationRequest.objects.map(async ({ objectId, targetName }) => {
                try {
                    //1
                    const sourceTemplate: ITemplate = await sourceCMApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, objectId);
                    const name = targetName ? targetName : sourceTemplate.name;
                    const targetTemplate = await targetSearchApiService.getByObjectTypeAndName<ITemplate>(migrationRequest.objectType, name);
                    const sourceTemplateContent = await sourceCMApiService.getTemplateContentByObjectTypeAndId(migrationRequest.objectType, objectId);

                    fs.writeFileSync(name, sourceTemplateContent.data, 'utf-8');

                    await targetTemplateUpload(targetTemplate, sourceTemplateContent);

                    //const targetTemplateDataFields = await targetCMApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, targetTemplate.objectId!, 0, ['dataFields']);
                    const sourceTemplateDataFields = await sourceCMApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, sourceTemplate.objectId!, 0, ['dataFields']);

                    sourceTemplateDataFields?.dataFields?.forEach((dataField) => {
                        dataField?.associations?.contentRules?.forEach((contentRule: any) => {
                            console.log(contentRule);
                        });
                    });
                    /*sourceTemplate.name = targetName ? targetName : sourceTemplate.name;

                    if (sourceTemplate.dataFields && sourceTemplate.dataFields.length) {
                        for (const dataField of sourceTemplate.dataFields) {
                            dataField.rulesList = [];
                        }
                    }

                    //2
                    await targetSearchApiService
                        .getByObjectTypeAndName<ITemplate>(migrationRequest.objectType, sourceTemplate.name)
                        .then(async (targetTemplate) => {
                            // Not Yet
                            await targetCMApiService
                                .unlockObjectIfItsLockedByObjectTypeAndId(migrationRequest.objectType, targetTemplate.objectId!)
                                .then(async () => {
                                    await targetCMApiService
                                        .patchTemplate(targetTemplate.objectId!, sourceTemplate)
                                        .then(() => {
                                            migrationResponse.successfull.push({ objectId: targetTemplate.objectId!, objectName: sourceTemplate.name });
                                        })
                                        .catch((err) => {
                                            npmlog.error(NAMESPACE, err?.message, err);
                                            migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceTemplate.name, cause: err.message } as MigrationResponseObject]];
                                        });
                                })
                                .catch((err) => {
                                    npmlog.error(NAMESPACE, err?.message, err);
                                    migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceTemplate.name, cause: err.message } as MigrationResponseObject]];
                                });
                        })
                        .catch(async (err: Error) => {
                            if (err instanceof NotFoundError) {
                                //delete sourceTemplate.objectId;
                                //2
                                const targetTemplateObjectId = await targetCMApiService.createTemplate(sourceTemplate);

                                migrationResponse.successfull.push({ objectId: targetTemplateObjectId, objectName: sourceTemplate.name });
                            } else {
                                npmlog.error(NAMESPACE, err?.message, err);
                                migrationResponse.unsuccessfull = [...[{ objectId, objectName: sourceTemplate.name, cause: err.message } as MigrationResponseObject]];
                            }
                        });*/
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

export default new TemplateMigrationService();
