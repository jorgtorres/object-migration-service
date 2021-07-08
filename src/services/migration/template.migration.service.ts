import npmlog from 'npmlog';
import MigrationRequest, { MigrationRequestObject } from '../../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../../dtos/migration.response.dto';
import NotFoundError from '../../errors/not-found.error';
import { ITemplate, ITemplateContent, ObjectTypeEnum } from '../../types/object.types';
import CMApiService from '../api/cm.api.service';
import MCMApiService from '../api/mcm.api.servic';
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
        const sourceSearchApiService = new SearchApiService().withEnviroment(migrationRequest.sourceEnviroment);
        const targetSearchApiService = new SearchApiService().withEnviroment(migrationRequest.targetEnviroment);
        const targetMCMApiService = new MCMApiService().withEnviroment(migrationRequest.targetEnviroment);
        let matchingRules = 0;
        let createdRules = 0;
        let patchedRules = 0;
        const newrlList: any = [];
        const dfCache: any = {};
        const ruleCache: any = {};
        const expCache: any = {};
        const frpatRulelist: any = [];
        const patsrRuleList: any = [];
        let ruleDFNoRules = 0;
        const fs = require('fs');

        const connectDFandRules = async (): Promise<any> => {
            for (const dfName in dfCache) {
                const sourceDf = dfCache[dfName];
            }
        };

        const findOrCreateRules = async (): Promise<any> => {
            for (const ruleName in ruleCache) {
                const sourceRule = ruleCache[ruleName];
                await targetSearchApiService
                    .getByObjectTypeAndName(ObjectTypeEnum.CONTENT_RULE, ruleName)
                    .then(async (targetRule: any) => {
                        sourceRule.targetObjId = targetRule.objectId;
                        if (targetRule.objectType === ObjectTypeEnum.FINDREPLACE_RULE) {
                            if (
                                (targetRule.hasOwnProperty('find') && targetRule.find !== sourceRule.find) ||
                                (targetRule.hasOwnProperty('replace') && targetRule.replace !== sourceRule.replace) ||
                                (targetRule.hasOwnProperty('ignoreCase') && targetRule.ignoreCase !== sourceRule.ignoreCase) ||
                                (targetRule.hasOwnProperty('ignoreSpaces') && targetRule.ignoreSpaces !== sourceRule.ignoreSpaces) ||
                                (targetRule.hasOwnProperty('findType') && targetRule.findType !== sourceRule.findType) ||
                                (targetRule.hasOwnProperty('regexInFind') && targetRule.regexInFind !== sourceRule.regexInFind) ||
                                (targetRule.hasOwnProperty('ruleStatus') && targetRule.ruleStatus !== sourceRule.ruleStatus)
                            ) {
                                const patchRule: any = {};
                                patchRule.find = sourceRule.find;
                                patchRule.replace = sourceRule.replace;
                                patchRule.ignoreCase = sourceRule.ignoreCase;
                                patchRule.ignoreSpaces = sourceRule.ignoreSpaces;
                                patchRule.findType = sourceRule.findType;
                                patchRule.regexInFind = sourceRule.regexInFind;
                                patchRule.ruleStatus = sourceRule.ruleStatus;
                                await targetCMApiService.patchObjectByObjectTypeAndId(ObjectTypeEnum.FINDREPLACE_RULE, targetRule.objectId, patchRule);
                                patchedRules += 1;
                                frpatRulelist.push(targetRule.name);
                            } else {
                                matchingRules += 1;
                            }
                        }
                        if (targetRule.objectType === ObjectTypeEnum.SHOW_RULE) {
                            if (sourceRule.hasOwnProperty('expName')) {
                                const expressionObject = await targetSearchApiService.getByObjectTypeAndName<any>(ObjectTypeEnum.BOOLEAN_EXPRESSION, expCache[sourceRule.expName]);
                                if (targetRule?.showRuleExpression?.length > 1) {
                                    for (const expression of targetRule.showRuleExpression) {
                                        await targetMCMApiService.removeAssociation(ObjectTypeEnum.SHOW_RULE, 'showRuleExpression', targetRule.objectId, expression);
                                    }
                                    delete targetRule.showRuleExpression;
                                }

                                if (!targetRule?.showRuleExpression || expressionObject.objectId !== targetRule.showRuleExpression[0]) {
                                    await targetMCMApiService.createAssociation(ObjectTypeEnum.SHOW_RULE, 'showRuleExpression', targetRule.objectId, expressionObject.objectId);
                                    patchedRules += 1;
                                    patsrRuleList.push(targetRule.name);
                                }
                            }
                        }
                    })
                    .catch(async (err: Error) => {
                        if (err instanceof NotFoundError) {
                            const createRule = { ...sourceRule };
                            delete createRule.associations;
                            delete createRule.showRuleExpression;
                            delete createRule.ruleDataFields;
                            const targetRule = targetCMApiService.createObjectByObjectType(createRule.objectType, createRule);
                            createdRules += 1;
                        } else {
                            npmlog.error(NAMESPACE, err?.message, err);
                            migrationResponse.unsuccessfull = [...[{ objectId: sourceRule.objectId, objectName: sourceRule.name, cause: err.message } as MigrationResponseObject]];
                        }
                    });
            }
            return Promise.resolve();
        };

        const getRulesForDatafield = async (dataField: any): Promise<any> => {
            try {
                dataField.ruleList = {};
                /*
                const query = {
                    $query: {
                        $and: [
                            {
                                objectId: dataField.objectId
                            }
                        ]
                    }
                };*/
                //const contentRules = await sourceSearchApiService.getObjectsByObjectTypeAndIdAdvanced<any[]>(ObjectTypeEnum.SHOW_RULE, query, ['showRuleExpression']);
                const contentRules = await sourceSearchApiService.getByObjectTypeAndId<any[]>(ObjectTypeEnum.CONTENT_RULE, dataField.objectId, ['showRuleExpression']);
                contentRules?.forEach((contentRule) => {
                    if (!ruleCache.hasOwnProperty(contentRule.name)) {
                        ruleCache[contentRule.name] = contentRule;
                    }
                    contentRule?.showRuleExpression?.forEach((showRuleExpression: any) => {
                        if (!expCache.hasOwnProperty(showRuleExpression.name)) {
                            expCache[showRuleExpression.name] = showRuleExpression;
                        }
                    });
                    dataField.ruleList[contentRule.name] = 1;
                });
                dfCache[dataField.name] = dataField;
                return Promise.resolve();
            } catch (err) {
                console.log(err);
                return Promise.reject(err);
            }
        };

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
                    const sourceTemplateWithDataFields: ITemplate = await sourceCMApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, objectId, 0, ['dataFields']);
                    const name = targetName ? targetName : sourceTemplateWithDataFields.name;
                    const targetTemplate = await targetSearchApiService.getByObjectTypeAndName<ITemplate>(migrationRequest.objectType, name);
                    const sourceTemplateContent = await sourceCMApiService.getTemplateContentByObjectTypeAndId(migrationRequest.objectType, objectId);

                    fs.writeFileSync(name, sourceTemplateContent.data, 'utf-8');

                    await targetTemplateUpload(targetTemplate, sourceTemplateContent);

                    fs.unlinkSync(name);

                    //const targetTemplateDataFields = await targetCMApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, targetTemplate.objectId!, 0, ['dataFields']);

                    const pLimit = require('p-limit');
                    const limit = pLimit(20);

                    let rulesFordataFieldPromises = sourceTemplateWithDataFields?.dataFields?.map((dataField) => {
                        return limit(() => getRulesForDatafield(dataField));
                    });

                    await Promise.all<any>(rulesFordataFieldPromises);

                    await findOrCreateRules();
                    await connectDFandRules();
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
