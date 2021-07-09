import npmlog from 'npmlog';
import MigrationRequest, { MigrationRequestObject } from '../../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../../dtos/migration.response.dto';
import NotFoundError from '../../errors/not-found.error';
import { ITemplate, ITemplateContent, ObjectTypeEnum } from '../../types/object.types';
import CMApiService from '../api/cm.api.service';
import MCMApiService from '../api/mcm.api.servic';
import MMApiService from '../api/mm.api.service';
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
        const targetMMAPIService = new MMApiService().withEnviroment(migrationRequest.targetEnviroment);

        let matchingRules = 0;
        let createdRules = 0;
        let patchedRules = 0;
        let addedDFRule = 0;
        let matchedDFRule = 0;
        const newrlList: any = [];
        const dfCache: any = {};
        const ruleCache: any = {};
        const expCache: any = {};
        const frpatRulelist: any = [];
        const patsrRuleList: any = [];
        const dfsrRulelist: any = [];
        const dffrRulelist: any = [];
        let ruleDFNoRules = 0;
        const fs = require('fs');

        const connectDFandRules = async (dfName: string): Promise<any> => {
            try {
                const sourceDf = dfCache[dfName];
                await targetSearchApiService
                    .getByObjectTypeAndName(ObjectTypeEnum.DATAFiELD, dfName)
                    .then(async (targetDataField: any) => {
                        try {
                            if (sourceDf?.ruleList?.length) {
                                for (const ruleName in sourceDf.ruleList) {
                                    const addRule = ruleCache[ruleName];
                                    if (!addRule?.targetObjId) {
                                        continue;
                                    }
                                    if (!targetDataField?.contentRule || !targetDataField?.contentRules?.includes(addRule?.targetObjId)) {
                                        if (addRule.objectType === ObjectTypeEnum.SHOW_RULE) {
                                            await targetMCMApiService.createAssociation(ObjectTypeEnum.DATAFiELD, ObjectTypeEnum.CONTENT_RULES, targetDataField.objectId, addRule.targetObjId);
                                            await targetMCMApiService.createAssociation(addRule.objectType, ObjectTypeEnum.RULE_DATA_FIELDS, addRule.targetObjId, targetDataField.objectId);
                                            addedDFRule += 1;
                                            dfsrRulelist.push(ruleName);
                                        } else {
                                            await targetMCMApiService.createAssociation(ObjectTypeEnum.DATAFiELD, ObjectTypeEnum.CONTENT_RULES, targetDataField.objectId, addRule.targetObjId);
                                            await targetMCMApiService.createAssociation(addRule.objectType, ObjectTypeEnum.RULE_DATA_FIELDS, addRule.targetObjId, targetDataField.objectId);
                                            addedDFRule += 1;
                                            dffrRulelist.push(ruleName);
                                        }
                                    } else {
                                        matchedDFRule += 1;
                                    }
                                }
                            }
                        } catch (err) {
                            console.log('Error 7', err);
                        }
                    })
                    .catch((err) => {
                        console.log('Error 2', err);
                    });
                return Promise.resolve();
            } catch (err) {
                console.log('Error 6', err);
                return Promise.reject();
            }
        };

        const findOrCreateRules = async (ruleName: string): Promise<any> => {
            try {
                const sourceRule = ruleCache[ruleName];
                await targetSearchApiService
                    .getByObjectTypeAndName(ObjectTypeEnum.CONTENT_RULE, ruleName)
                    .then(async (targetRule: any) => {
                        try {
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
                        } catch (err) {
                            console.log('Error 7', err);
                        }
                    })
                    .catch(async (err: Error) => {
                        console.log('Error 1', err);
                        if (err instanceof NotFoundError) {
                            const createRule = { ...sourceRule };
                            delete createRule.associations;
                            delete createRule.showRuleExpression;
                            delete createRule.ruleDataFields;
                            const targetRule = await targetCMApiService.createObjectByObjectType(createRule.objectType, createRule);
                            createdRules += 1;
                        } else {
                            npmlog.error(NAMESPACE, err?.message, err);
                            migrationResponse.unsuccessfull = [...[{ objectId: sourceRule.objectId, objectName: sourceRule.name, cause: err.message } as MigrationResponseObject]];
                        }
                    });
                return Promise.resolve();
            } catch (err) {
                console.log('Error 5', err);
                return Promise.reject();
            }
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
                console.log('Error 3', err);
                return Promise.reject(err);
            }
        };

        const finalize_template = async (targetTemplateDataFields: ITemplate) => {
            try {
                //const response = await targetMMAPIService.extractContentControls(targetTemplateDataFields.objectId!);
                const templateData = { templateStatus: 'Final' };
                const response = await targetMCMApiService.patchObject(ObjectTypeEnum.TEMPLATE, targetTemplateDataFields.objectId!, templateData);
                console.log(response);
            } catch (err) {
                console.log(err);
            }
        };

        const inactiveDFs = (dataFields: any, inactiveRules: any) => {
            const iDFtitle: any[] = [];
            const iDFobjectId = [];
            const ruleName = [];
            for (const inactiveRule of inactiveRules) {
                if (inactiveRule?.ruleDataFields && inactiveRule?.ruleDataFields?.length) {
                    iDFtitle.push(inactiveRule?.ruleDataFields[0].title);
                    iDFobjectId.push(inactiveRule?.ruleDataFields[0].objectId);
                    ruleName.push(inactiveRule.name);
                }
            }
            const diff = dataFields?.filter((dataField: any) => !iDFtitle.includes(dataField.title));
            return [iDFtitle, iDFobjectId, ruleName, diff];
        };

        const targetTemplateUpload = async (targetName: string, templateContent: ITemplateContent): Promise<string> => {
            try {
                const FormData = require('form-data');
                const formData = new FormData();
                const fileStats = fs.statSync(targetName);
                formData.append('file', fs.readFileSync(targetName), { filename: targetName, contentType: templateContent.type, knownLength: fileStats.size });
                formData.append(
                    'metadata',
                    JSON.stringify({
                        properties: {
                            name: targetName
                        }
                    }),
                    { filename: 'metadata', contentType: 'application/json' }
                );
                let targetObjectId = '';
                await targetSearchApiService
                    .getByObjectTypeAndName<ITemplate>(migrationRequest.objectType, targetName)
                    .then(async (targetTemplate: ITemplate) => {
                        await targetCMApiService.updateBinaryByObjectTypeAndId(migrationRequest.objectType, targetTemplate.objectId!, formData);
                        targetObjectId = targetTemplate.objectId!;
                        return Promise.resolve(targetTemplate.objectId!);
                    })
                    .catch(async (err) => {
                        console.log('Error 2', err);
                        if (err instanceof NotFoundError) {
                            targetObjectId = await targetCMApiService.updateBinaryByObjectType(migrationRequest.objectType, formData);
                            return Promise.resolve(targetObjectId);
                        } else {
                            return Promise.reject(err);
                        }
                    });
                return Promise.resolve(targetObjectId);
            } catch (err) {
                console.log('Error 4', err);
                return Promise.reject(err);
            }
        };

        await Promise.all<any>(
            migrationRequest.objects.map(async ({ objectId, targetName }) => {
                try {
                    const sourceTemplateWithDataFields: ITemplate = await sourceCMApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, objectId, 0, ['dataFields']);
                    const name = targetName ? targetName : sourceTemplateWithDataFields.name;
                    const sourceTemplateContent = await sourceCMApiService.getTemplateContentByObjectTypeAndId(migrationRequest.objectType, objectId);

                    fs.writeFileSync(name, sourceTemplateContent.data, 'utf-8');
                    const targetObjectId = await targetTemplateUpload(name, sourceTemplateContent);
                    fs.unlinkSync(name);

                    const targetTemplateDataFields: ITemplate = await targetCMApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, targetObjectId, 0, ['dataFields']);
                    const inactiveRules: any = await sourceSearchApiService.getInactiveRulesByObjectType(ObjectTypeEnum.SHOW_RULE, ['ruleDataFields']);
                    const diff = inactiveDFs(targetTemplateDataFields?.dataFields, inactiveRules);

                    const foundInactiveRules = diff[3];
                    if (foundInactiveRules && foundInactiveRules.length) {
                        for (const foundRule of foundInactiveRules) {
                            //TODO remove old associations
                        }
                    }

                    await finalize_template(targetTemplateDataFields);

                    const pLimit = require('p-limit');
                    const limit = pLimit(20);

                    /*
                    let rulesFordataFieldPromises = sourceTemplateWithDataFields?.dataFields?.map((dataField) => {
                        return limit(() => getRulesForDatafield(dataField));
                    });
                    await Promise.all<any>(rulesFordataFieldPromises);*/
                    for (const datafield of sourceTemplateWithDataFields?.dataFields) {
                        await getRulesForDatafield(datafield);
                    }

                    /*
                    let ruleCachePromises = Object.keys(ruleCache)?.map((ruleName: string) => {
                        return limit(() => findOrCreateRules(ruleName));
                    });
                    await Promise.all<any>(ruleCachePromises);*/
                    for (const ruleName of Object.keys(ruleCache)) {
                        await findOrCreateRules(ruleName);
                    }

                    /*
                    let dfCachePromises = Object.keys(dfCache)?.map((dfName: string) => {
                        return limit(() => connectDFandRules(dfName));
                    });
                    await Promise.all<any>(dfCachePromises);*/
                    for (const dfName of Object.keys(dfCache)) {
                        await connectDFandRules(dfName);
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

export default new TemplateMigrationService();
