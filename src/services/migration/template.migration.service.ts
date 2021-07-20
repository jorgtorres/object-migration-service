import npmlog from 'npmlog';
import MigrationRequest, { MigrationRequestObject } from '../../dtos/migration.request.dto';
import { MigrationResponseObject, TemplateMigrationResponse } from '../../dtos/migration.response.dto';
import NotFoundError from '../../errors/not-found.error';
import { IObjectContent, ITemplate, ObjectTypeEnum } from '../../types/object.types';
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
    public migrate = async (migrationRequest: MigrationRequest): Promise<TemplateMigrationResponse> => {
        npmlog.info(NAMESPACE, `Called with ${JSON.stringify(migrationRequest)}`);

        let migrationResponse: TemplateMigrationResponse = {
            startTime: '',
            stopTime: '',
            objectType: migrationRequest.objectType,
            sourceEnviroment: migrationRequest.sourceEnviroment,
            targetEnviroment: migrationRequest.targetEnviroment,
            tenant: migrationRequest.tenant,
            successfull: [],
            errors: 0,
            ruleCount: 0,
            ruleCacheHit: 0,
            ruleDFNoRules: 0,
            dataFields: 0,
            showRuleCount: 0,
            expressionCount: 0,
            expressionCacheHit: 0,
            showRuleNoExp: 0,
            matchingRules: 0,
            createdRules: 0,
            patchedRules: 0,
            matchingExpressions: 0,
            createdExpressions: 0,
            patchedExpressions: 0,
            matchedDFRule: 0,
            addedDFRule: 0,
            newrlList: [],
            frpatRulelist: [],
            patsrRuleList: [],
            dfsrRulelist: [],
            dffrRulelist: [],
            newExplist: [],
            patExplist: []
        };

        const sourceCMApiService = new CMApiService().withEnviroment(migrationRequest.sourceEnviroment);
        const targetCMApiService = new CMApiService().withEnviroment(migrationRequest.targetEnviroment);
        const sourceSearchApiService = new SearchApiService().withEnviroment(migrationRequest.sourceEnviroment);
        const targetSearchApiService = new SearchApiService().withEnviroment(migrationRequest.targetEnviroment);
        const targetMCMApiService = new MCMApiService().withEnviroment(migrationRequest.targetEnviroment);
        const targetMMAPIService = new MMApiService().withEnviroment(migrationRequest.targetEnviroment);

        let errors = 0;
        let ruleCount = 0;
        let ruleCacheHit = 0;
        let ruleDFNoRules = 0;
        let dataFields = 0;
        let showRuleCount = 0;
        let expressionCount = 0;
        let expressionCacheHit = 0;
        let showRuleNoExp = 0;
        let matchingRules = 0;
        let createdRules = 0;
        let patchedRules = 0;
        let matchingExpressions = 0;
        let createdExpressions = 0;
        let patchedExpressions = 0;
        let matchedDFRule = 0;
        let addedDFRule = 0;
        const newrlList: any = [];
        const frpatRulelist: any = [];
        const patsrRuleList: any = [];
        const dfsrRulelist: any = [];
        const dffrRulelist: any = [];
        const newExplist: any = [];
        const patExplist: any = [];

        const expCache: any = {};
        const ruleCache: any = {};
        const dfCache: any = {};

        const fs = require('fs');

        const checkExpression = async (sourceExpression: any): Promise<string> => {
            try {
                const targetExpression = await targetSearchApiService.getByObjectTypeAndName<any>(ObjectTypeEnum.BOOLEAN_EXPRESSION, sourceExpression.name, { sort: 'name asc' });
                if (sourceExpression.expression !== targetExpression.expression) {
                    let logtext = `Need to patch expression ['${sourceExpression.name}']`;
                    logtext += `['${sourceExpression.expression}']['${targetExpression.expression}]`;
                    console.log(logtext);
                    const create: any = {};
                    create.expression = sourceExpression.expression;
                    await targetCMApiService.patchObjectByObjectTypeAndId(ObjectTypeEnum.BOOLEAN_EXPRESSION, targetExpression.objectId, create).catch((err) => {
                        migrationResponse.errors! += 1;
                        console.log('Error-16', err);
                    });
                    patchedExpressions += 1;
                    patExplist.push(sourceExpression.name);
                } else {
                    matchingExpressions += 1;
                }
                return Promise.resolve(targetExpression.objectId);
            } catch (err) {
                if (err instanceof NotFoundError) {
                    try {
                        console.log(`Need to create expression ['${sourceExpression.name}']`);
                        const create: any = {};
                        create.name = sourceExpression.name;
                        create.expression = sourceExpression.expression;
                        const newObjId = await targetCMApiService.createObjectByObjectType(ObjectTypeEnum.BOOLEAN_EXPRESSION, create);
                        createdExpressions += 1;
                        newExplist.push(sourceExpression.name);
                        console.log(`Created expression ['${newObjId}']`);
                        return Promise.resolve(newObjId);
                    } catch (err) {
                        errors += 1;
                        console.log('Creation of expression failed');
                    }
                } else {
                    errors += 1;
                    console.log('Error-14', err, err?.stack);
                }
                return Promise.reject();
            }
        };

        const publish_template = async (templateName: string, targetObjectId: string): Promise<void> => {
            try {
                const templateData = { templateStatus: 'Published' };
                await targetMCMApiService.patchObject(ObjectTypeEnum.TEMPLATE, targetObjectId, templateData);
                console.log(`Template ${templateName} published successfully`);
                return Promise.resolve();
            } catch (err) {
                return Promise.reject();
            }
        };

        const connectDFandRules = async (): Promise<any> => {
            try {
                for (const dfName in dfCache) {
                    const sourceDf = dfCache[dfName];
                    await targetSearchApiService
                        .getByObjectTypeAndName(ObjectTypeEnum.DATAFIELD, dfName, { sort: 'name asc' })
                        .then(async (targetDataField: any) => {
                            try {
                                if (sourceDf.hasOwnProperty('ruleList') && Object.keys(sourceDf.ruleList).length) {
                                    for (const ruleName in sourceDf.ruleList) {
                                        const addRule = ruleCache[ruleName];
                                        if (!addRule.hasOwnProperty('targetObjId')) {
                                            console.log('Failed to Create rule');
                                            continue;
                                        }
                                        if (!targetDataField.hasOwnProperty('contentRules') || !targetDataField.contentRules.includes(addRule.targetObjId)) {
                                            if (addRule.objectType === ObjectTypeEnum.SHOW_RULE) {
                                                console.log(`Need to associate datafield ['${targetDataField.name}'] to rule ['${ruleName}']['${addRule.targetObjId}']`);
                                                // MCM
                                                await targetMCMApiService.createAssociation(ObjectTypeEnum.DATAFIELD, ObjectTypeEnum.CONTENT_RULE, targetDataField.objectId, addRule.targetObjId);
                                                await targetMCMApiService.createAssociation(addRule.objectType, ObjectTypeEnum.RULE_DATA_FIELD, addRule.targetObjId, targetDataField.objectId);
                                                addedDFRule += 1;
                                                dfsrRulelist.push(ruleName);
                                            } else {
                                                console.log(`Need to associate datafield ['${targetDataField.name}'] to rule ['${ruleName}']['${addRule.targetObjId}']`);
                                                // MCM
                                                await targetMCMApiService.createAssociation(ObjectTypeEnum.DATAFIELD, ObjectTypeEnum.CONTENT_RULE, targetDataField.objectId, addRule.targetObjId);
                                                await targetMCMApiService.createAssociation(addRule.objectType, ObjectTypeEnum.RULE_DATA_FIELD, addRule.targetObjId, targetDataField.objectId);
                                                addedDFRule += 1;
                                                dffrRulelist.push(ruleName);
                                            }
                                        } else {
                                            matchedDFRule += 1;
                                        }
                                    }
                                }
                            } catch (err) {
                                errors += 1;
                                console.log('Error-7', err, err.message);
                            }
                        })
                        .catch((err) => {
                            if (err instanceof NotFoundError) {
                                console.log(`Datafield ['${dfName}'] not found. Missing Template?`);
                                if (sourceDf.hasOwnProperty('ruleList') && Object.keys(sourceDf.ruleList).length) {
                                    console.log(`       Used by ${Object.keys(sourceDf.ruleList).length} rules`);
                                }
                            } else {
                                errors += 1;
                                console.log('Error-2', err, err.message);
                            }
                        });
                }
                return Promise.resolve();
            } catch (err) {
                errors += 1;
                console.log('Error-6', err, err.message);
                return Promise.reject();
            }
        };

        const showRuleMatchingExpression = async (targetRule: any, sourceRule: any, ruleName: string): Promise<void> => {
            try {
                if (targetRule.objectType === ObjectTypeEnum.SHOW_RULE) {
                    if (sourceRule.hasOwnProperty('expName')) {
                        let expressionObjectId: string = await checkExpression(expCache[sourceRule.expName]);

                        if (targetRule?.showRuleExpression?.length > 1) {
                            console.log(`Multiple expressions on rule ['${ruleName}']`);
                            for (const expression of targetRule.showRuleExpression) {
                                // MCM
                                expression && (await targetMCMApiService.removeAssociation(ObjectTypeEnum.SHOW_RULE, ObjectTypeEnum.SHOW_RULE_EXPRESSION, targetRule.objectId, expression));
                            }
                            delete targetRule.showRuleExpression;
                        }

                        if (!targetRule.hasOwnProperty('showRuleExpression') || expressionObjectId !== targetRule.showRuleExpression[0]) {
                            console.log(`Need to associate showRule ['${ruleName}'] to expression ID ['${expressionObjectId}']`);
                            // MCM
                            await targetMCMApiService.createAssociation(ObjectTypeEnum.SHOW_RULE, ObjectTypeEnum.SHOW_RULE_EXPRESSION, targetRule.objectId, expressionObjectId);
                            patchedRules += 1;
                            patsrRuleList.push(ruleName);
                        } else {
                            matchingRules += 1;
                        }
                    } else {
                        console.log(`No expName in rule ['${sourceRule.name}']`);
                    }
                }
                return Promise.resolve();
            } catch (err) {
                errors += 1;
                console.log('Error-5', err, err?.stack);
                return Promise.reject(err);
            }
        };

        const findOrCreateRules = async (): Promise<any> => {
            try {
                console.log(`Rule count: ${Object.keys(ruleCache).length}`);
                for (const ruleName in ruleCache) {
                    const sourceRule = ruleCache[ruleName];
                    await targetSearchApiService
                        .getByObjectTypeAndName(ObjectTypeEnum.CONTENT_RULE, ruleName, { sort: 'name asc' })
                        .then(async (targetRule: any) => {
                            try {
                                ruleCache[ruleName].targetObjId = targetRule.objectId;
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
                                        console.log(`Need to patch f/r rule ['${ruleName}']`);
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

                                        frpatRulelist.push(ruleName);
                                    } else {
                                        matchingRules += 1;
                                    }
                                }
                                await showRuleMatchingExpression(targetRule, sourceRule, ruleName);
                            } catch (err) {
                                errors += 1;
                                console.log('Error-11', err, err.message);
                            }
                        })
                        .catch(async (err: Error) => {
                            if (err instanceof NotFoundError) {
                                console.log(`Need to create rule ['${ruleName}]`);
                                const createRule = { ...sourceRule };
                                delete createRule.associations;
                                delete createRule.showRuleExpression;
                                delete createRule.ruleDataFields;
                                delete createRule.expName;
                                delete createRule.objectId;
                                await targetCMApiService
                                    .createObjectByObjectType(sourceRule.objectType, createRule)
                                    .then(async (targetRuleId: string) => {
                                        await targetSearchApiService
                                            .getByObjectTypeAndId(sourceRule.objectType, targetRuleId)
                                            .then(async (targetRule: any) => {
                                                console.log(`Created Rule ['${targetRule.objectId}']`);
                                                ruleCache[ruleName].targetObjId = targetRule.objectId;
                                                createdRules += 1;
                                                newrlList.push(ruleName);
                                                await showRuleMatchingExpression(targetRule, sourceRule, ruleName);
                                            })
                                            .catch((err) => {
                                                errors += 1;
                                                console.log('Error-13', err, err?.stack);
                                            });
                                    })
                                    .catch((err) => {
                                        errors += 1;
                                        console.log(`Rule creation failed for ['${ruleName}']`);
                                        console.log('Error-12', err, err?.stack);
                                    });
                            } else {
                                errors += 1;
                                console.log('Error-1', err, err.message);
                                npmlog.error(NAMESPACE, err?.message, err);
                                migrationResponse.unsuccessfull = [...[{ objectId: sourceRule.objectId, objectName: sourceRule.name, cause: err.message } as MigrationResponseObject]];
                            }
                        });
                }
                return Promise.resolve();
            } catch (err) {
                errors += 1;
                console.log('Error-5', err, err.stack);
                return Promise.reject(err);
            }
        };

        const getExpressionsForRule = async (contentRule: any): Promise<any> => {
            showRuleCount += 1;
            try {
                if (contentRule?.associations?.showRuleExpression?.length) {
                    const boolExp = await sourceSearchApiService.getByObjectTypeAndId<any>(ObjectTypeEnum.BOOLEAN_EXPRESSION, contentRule?.associations?.showRuleExpression[0].objectId);
                    if (!expCache.hasOwnProperty(boolExp.name)) {
                        expressionCount += 1;
                        expCache[boolExp.name] = boolExp;
                    } else {
                        expressionCacheHit += 1;
                    }
                    return Promise.resolve(boolExp.name);
                }
                return Promise.resolve();
            } catch (err) {
                if (err instanceof NotFoundError) {
                    showRuleNoExp += 1;
                }
                console.log(err, err.message);
                return Promise.reject(new Error(err));
            }
        };

        const getRulesForDatafield = async (dataField: any): Promise<any> => {
            try {
                if (!dataField.name) {
                    console.log('Datafield does not have name');
                    return Promise.resolve();
                }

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
                const contentRules = await sourceSearchApiService.getObjectsByObjectTypeAndId<any[]>(ObjectTypeEnum.CONTENT_RULE, dataField.objectId);
                if (contentRules.length) {
                    for (const contentRule of contentRules) {
                        if (contentRule.objectType === ObjectTypeEnum.SHOW_RULE) {
                            contentRule.expName = await getExpressionsForRule(contentRule);
                        }
                        if (!ruleCache.hasOwnProperty(contentRule.name)) {
                            ruleCache[contentRule.name] = contentRule;
                            ruleCount += 1;
                            dataField.ruleList[contentRule.name] = 1;
                        } else {
                            ruleCacheHit += 1;
                        }
                    }
                } else {
                    ruleDFNoRules += 1;
                }
                dfCache[dataField.name] = dataField;
                dataFields += 1;
                return Promise.resolve();
            } catch (err) {
                errors += 1;
                console.log('Error-3', err, err.message);
                return Promise.reject(err);
            }
        };

        const finalize_template = async (templateName: string, targetObjectId: string): Promise<void> => {
            try {
                await targetMMAPIService.extractContentControls(targetObjectId);
                console.log(`Successfully Finalized Template ${templateName}`);
                const templateData = { templateStatus: 'Final' };
                await targetMCMApiService.patchObject(ObjectTypeEnum.TEMPLATE, targetObjectId, templateData);
                return Promise.resolve();
            } catch (err) {
                console.log(`Error Finalizing Template ${err}`);
                return Promise.reject(err);
            }
        };

        const inactiveDFs = (dataFields: any, inactiveRules: any) => {
            const iDFtitle: any[] = [];
            const iDFobjectId = [];
            const ruleName = [];
            if (inactiveRules.length) {
                for (const inactiveRule of inactiveRules) {
                    if (inactiveRule?.ruleDataFields?.length) {
                        iDFtitle.push(inactiveRule.ruleDataFields[0].title);
                        iDFobjectId.push(inactiveRule.ruleDataFields[0].objectId);
                        ruleName.push(inactiveRule.name);
                    }
                }
            }
            const diff = dataFields.filter((dataField: any) => iDFtitle.includes(dataField.title));
            console.log(`DataFields which have Inactive rules ${diff?.map((d: any) => d.title).join(' , ')}`);
            return [iDFtitle, iDFobjectId, ruleName, diff];
        };

        const targetTemplateUpload = async (templateContent: IObjectContent): Promise<string> => {
            try {
                const FormData = require('form-data');
                const formData = new FormData();
                const fileStats = fs.statSync(templateContent.name);
                formData.append('file', fs.readFileSync(templateContent.name), { filename: templateContent.name, contentType: templateContent['content-type'], knownLength: fileStats.size });
                formData.append(
                    'metadata',
                    JSON.stringify({
                        properties: {
                            name: templateContent.name
                        }
                    }),
                    { filename: 'metadata', contentType: 'application/json' }
                );
                let targetObjectId = '';
                await targetSearchApiService
                    .getByObjectTypeAndName<ITemplate>(migrationRequest.objectType, templateContent.name, { associationExpansionLevel: 0 })
                    .then(async (targetTemplate: ITemplate) => {
                        await targetCMApiService.updateBinaryByObjectTypeAndId(migrationRequest.objectType, targetTemplate.objectId!, formData);
                        targetObjectId = targetTemplate.objectId!;
                    })
                    .catch(async (err) => {
                        if (err instanceof NotFoundError) {
                            targetObjectId = await targetCMApiService.updateBinaryByObjectType(migrationRequest.objectType, formData);
                        } else {
                            errors += 1;
                            console.log('Error-2', err);
                        }
                    });
                return Promise.resolve(targetObjectId);
            } catch (err) {
                errors += 1;
                console.log('Error-4', err);
                return Promise.reject(err);
            }
        };

        migrationResponse.startTime = new Date().toLocaleString('en-US', { timeZone: 'Europe/London' });

        await Promise.all<any>(
            migrationRequest.objects.map(async ({ objectId, targetName }) => {
                let name = '';
                try {
                    const sourceTemplate: ITemplate = await sourceSearchApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, objectId, { associationExpansionLevel: 0 });
                    name = targetName ? targetName : sourceTemplate.name;
                    const sourceTemplateContent = await sourceCMApiService.getObjectContentByObjectTypeAndId(migrationRequest.objectType, objectId, name);

                    const targetObjectId = await targetTemplateUpload(sourceTemplateContent);

                    console.log(`Template ${name} uploaded successfully. Object id: ${targetObjectId}`);

                    await targetCMApiService
                        .getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, targetObjectId, 0, ['dataFields'])
                        .then(async (targetEdf: ITemplate) => {
                            if (targetEdf.dataFields) {
                                const inactiveRules: any = await sourceSearchApiService.getInactiveRulesByObjectType(ObjectTypeEnum.SHOW_RULE, { expand: 'ruleDataFields' });
                                const diffD = inactiveDFs(targetEdf.dataFields, inactiveRules);
                                const IR = diffD[2];
                                const diff = diffD[3];
                                if (diff?.length) {
                                    for (const i of diff) {
                                        await targetSearchApiService
                                            .getByObjectTypeAndName<any>(ObjectTypeEnum.DATAFIELD, i.objectId, { associationExpansionLevel: 0 })
                                            .then(async (DFF: any) => {
                                                let ruleId = '';
                                                if (DFF.contentRules && !DFF.contentRules.length) {
                                                    for (const r of IR) {
                                                        await targetSearchApiService
                                                            .getByObjectTypeAndName<any>(ObjectTypeEnum.SHOW_RULE, r, { associationExpansionLevel: 1 })
                                                            .then(async (rI: any) => {
                                                                if (rI?.ruleDataFields?.length) {
                                                                    const dfName = rI.ruleDataFields[0].name;
                                                                    if (i?.title?.includes(dfName)) {
                                                                        ruleId = rI.objectId;
                                                                    }
                                                                }
                                                            })
                                                            .catch(async (err) => {
                                                                if (!(err instanceof NotFoundError)) {
                                                                    errors += 1;
                                                                    console.log('Error-18', err);
                                                                }
                                                            });
                                                    }
                                                } else {
                                                    if (DFF?.contentRules?.length) {
                                                        for (const j of DFF.contentRules) {
                                                            ruleId = j;
                                                        }
                                                    }
                                                }
                                                if (ruleId) {
                                                    console.log(`Remove two way associations for dataField ${i} with objectId ${DFF.objectId}`);
                                                    await targetCMApiService.removeAssociation(ObjectTypeEnum.DATAFIELD, ObjectTypeEnum.CONTENT_RULE, DFF.objectId, ruleId).catch((err) => {
                                                        errors += 1;
                                                        console.log('Error-19', err);
                                                    });
                                                    await targetCMApiService.removeAssociation(ObjectTypeEnum.SHOW_RULE, ObjectTypeEnum.RULE_DATA_FIELD, ruleId, DFF.objectId).catch((err) => {
                                                        errors += 1;
                                                        console.log('Error-20', err);
                                                    });
                                                } else {
                                                    console.log(`dataField ${DFF.objectId} without contentRules`);
                                                }
                                            })
                                            .catch((err: Error) => {
                                                errors += 1;
                                                console.log('Error-21', err);
                                            });
                                    }
                                }
                            }
                        })
                        .catch((err: Error) => {
                            console.log('Error buscar template with datafields', err);
                        });

                    console.log(`Finalizing Template.... ${name}`);
                    await finalize_template(name, targetObjectId);

                    let targetTemplateSources = await targetCMApiService.getByObjectTypeAndId<ITemplate>(ObjectTypeEnum.TEMPLATE, targetObjectId, 0, ['templateSources']);
                    const sourceTemplateSources = await sourceCMApiService.getByObjectTypeAndId<ITemplate>(ObjectTypeEnum.TEMPLATE, objectId, 0, ['templateSources']);
                    const tsS = sourceTemplateSources.templateSources;
                    let tsD = [];
                    if (targetTemplateSources?.templateSources) {
                        tsD = targetTemplateSources.templateSources;
                    } else {
                        console.log('Template source not found, Creating Template Sources');
                        if (tsS && tsS.length) {
                            for (const templateSource of tsS) {
                                const payload = {
                                    effectiveDate: templateSource.effectiveDate,
                                    isBaseSource: templateSource.isBaseSource,
                                    isRequiredSource: templateSource.isRequiredSource,
                                    sourceType: templateSource.sourceType,
                                    sourceIndicator: templateSource.sourceIndicator
                                };
                                const createdTemplateSourceObjectId = await targetCMApiService.createObjectByObjectType(ObjectTypeEnum.TEMPLATE_SOURCE, payload);
                                await targetCMApiService.createAssociation(ObjectTypeEnum.TEMPLATE, ObjectTypeEnum.TEMPLATE_SOURCE, targetObjectId, createdTemplateSourceObjectId);
                            }
                        }
                        targetTemplateSources = await targetCMApiService.getByObjectTypeAndId<ITemplate>(ObjectTypeEnum.TEMPLATE, targetObjectId, 0, ['templateSources']);
                        tsD = targetTemplateSources.templateSources;
                    }

                    if (tsD?.length) {
                        console.log('Template Source already exists');
                        for (const d of tsD) {
                            try {
                                if (!d.hasOwnProperty('productClasses')) {
                                    console.log(`Need to Patch Template Source with sourceIndicator [${d.sourceIndicator}] and sourceType [${d.sourceType} on destination`);
                                    const tsLen = tsS.length;
                                    let newLen = tsD.length;
                                    if (tsLen < newLen) {
                                        console.log('the templateSources in src template is less than that in target environment.');
                                        newLen = tsLen;
                                    }
                                    for (let index = 0; index < newLen; index++) {
                                        const tsId = tsD[index].objectId;
                                        let patchData: any = {
                                            sourceIndicator: tsS[index].sourceIndicator,
                                            sourceType: tsS[index].sourceType,
                                            isBaseSource: tsS[index].isBaseSource,
                                            isRequiredSource: tsS[index].isRequiredSource,
                                            effectiveDate: tsS[index].effectiveDate,
                                            productClasses: tsS[index].productClasses,
                                            marketSegments: tsS[index].marketSegments,
                                            numProviderTiers: tsS[index].numProviderTiers,
                                            productTypes: tsS[index].productTypes,
                                            fundingArrangements: tsS[index].fundingArrangements
                                        };
                                        if (tsS[0].hasOwnProperty('riderTypes')) {
                                            patchData.riderTypes = tsS[index].riderTypes;
                                        }
                                        await targetCMApiService.patchObjectByObjectTypeAndId(ObjectTypeEnum.TEMPLATE_SOURCE, tsId, patchData);
                                    }
                                } else {
                                    console.log(`Template Source with sourceIndicator [${d.sourceIndicator}] + "] and sourceType [${d.sourceType}] has latest updates`);
                                }
                            } catch (err) {
                                errors += 1;
                                console.log('Error-10', err);
                            }
                        }
                    }

                    const srcData: any = await sourceCMApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, objectId);
                    const descData: ITemplate = await targetCMApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, targetObjectId);

                    try {
                        console.log('Need to Patch Template', name);
                        const items = [
                            'objectType',
                            'FileLength',
                            'isLatest',
                            'lastModificationDate',
                            'OriginalFilename',
                            'objectId',
                            'prettyVersionId',
                            'lastModifiedBy',
                            'creationDate',
                            'shadowId',
                            'versionId',
                            'createdBy',
                            'FileMimeType',
                            'numSources',
                            'name',
                            'responseMessage',
                            'associations',
                            'dataFields',
                            'templateSources'
                        ];
                        for (const item of items) {
                            delete srcData[item];
                        }
                        console.log('Migrating Template metadata for', name);
                        await targetCMApiService.patchObjectByObjectTypeAndId(ObjectTypeEnum.TEMPLATE, targetObjectId, srcData);
                        console.log('Template successfully patched with latest metadata');
                    } catch (err) {
                        errors += 1;
                        console.log('Error-9', err);
                    }

                    await publish_template(name, targetObjectId);

                    if (migrationRequest.doYouWantToMigrateRules) {
                        console.log('Starting rule migration');
                        const pLimit = require('p-limit');
                        const limit = pLimit(20);

                        const srcDataWithDatafields: any = await sourceSearchApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, objectId, {
                            sort: 'name asc',
                            expand: 'dataFields'
                        });

                        console.log(`Num template dataFields: ${srcDataWithDatafields?.dataFields?.length}`);

                        let rulesFordataFieldPromises = srcDataWithDatafields?.dataFields?.map((dataField: any) => {
                            return limit(() => getRulesForDatafield(dataField));
                        });
                        rulesFordataFieldPromises && rulesFordataFieldPromises.length && (await Promise.all<any>(rulesFordataFieldPromises));
                        /*for (const datafield of srcDataWithDatafields?.dataFields) {
                            await getRulesForDatafield(datafield);
                        }*/

                        /*let ruleCachePromises = Object.keys(ruleCache)?.map((ruleName: string) => {
                            return limit(() => findOrCreateRules(ruleName));
                        });
                        ruleCachePromises && ruleCachePromises.length && (await Promise.all<any>(ruleCachePromises));*/
                        await findOrCreateRules();

                        /*let dfCachePromises = Object.keys(dfCache)?.map((dfName: string) => {
                            return limit(() => connectDFandRules(dfName));
                        });
                        dfCachePromises && dfCachePromises.length && (await Promise.all<any>(dfCachePromises));*/
                        await connectDFandRules();

                        console.log('############ Template ##############');
                        console.log(`Template Name:         ${name}`);
                        console.log(`DataField Count:       ${dataFields}`);
                        console.log(`Rule Count:            ${ruleCount}`);
                        console.log(`Rule Cache Hit:        ${ruleCacheHit}`);
                        console.log(`DataField w/o Rules:   ${ruleDFNoRules}`);
                        console.log(`ShowRule count:        ${showRuleCount}`);
                        console.log(`Expression count:      ${expressionCount}`);
                        console.log(`Exp cache hit:         ${expressionCacheHit}`);
                        console.log(`ShowRule w/o Exp:      ${showRuleNoExp}`);
                        console.log(`Matching Rules:        ${matchingRules}`);
                        console.log(`Created Rules:         ${createdRules}`);
                        console.log(`Patched Rules:         ${patchedRules}`);
                        console.log(`Matching Exp:          ${matchingExpressions}`);
                        console.log(`Created Exp:           ${createdExpressions}`);
                        console.log(`Patched Exp:           ${patchedExpressions}`);
                        console.log(`Matching DF/Rule:      ${matchedDFRule}`);
                        console.log(`Added DF/Rule:         ${addedDFRule}`);
                        console.log('\n');
                        console.log('############ Rule Names ##############');
                        console.log('\n');
                        console.log(`Created Rules (SR/FR)  : ${newrlList.join(',')}`);
                        console.log('\n');
                        console.log(`Patched FR Rules       : ${frpatRulelist.join(',')}`);
                        console.log('\n');
                        console.log(`Patched SR Rules       : ${patsrRuleList.join(',')}`);
                        console.log('\n');
                        console.log(`Added DF for SR        : ${dfsrRulelist.join(',')}`);
                        console.log('\n');
                        console.log(`Added DF for FR        : ${dffrRulelist.join(',')}`);
                        console.log('\n');
                        console.log(`Created Expressions    : ${newExplist.join(',')}`);
                        console.log('\n');
                        console.log(`Patched Expressions    : ${patExplist.join(',')}`);
                        console.log('\n');
                    }

                    migrationResponse.successfull.push({ objectId: descData.objectId!, objectName: descData.name });
                    migrationResponse.errors += errors;
                    migrationResponse.ruleCount += ruleCount;
                    migrationResponse.ruleCacheHit += ruleCacheHit;
                    migrationResponse.ruleDFNoRules += ruleDFNoRules;
                    migrationResponse.dataFields += dataFields;
                    migrationResponse.showRuleCount += showRuleCount;
                    migrationResponse.expressionCount += expressionCount;
                    migrationResponse.expressionCacheHit += expressionCacheHit;
                    migrationResponse.showRuleNoExp += showRuleNoExp;
                    migrationResponse.matchingRules += matchingRules;
                    migrationResponse.createdRules += createdRules;
                    migrationResponse.patchedRules += patchedRules;
                    migrationResponse.matchingExpressions += matchingExpressions;
                    migrationResponse.createdExpressions += createdExpressions;
                    migrationResponse.patchedExpressions += patchedExpressions;
                    migrationResponse.matchedDFRule += matchedDFRule;
                    migrationResponse.addedDFRule += addedDFRule;
                    migrationResponse.newrlList.push(...newrlList);
                    migrationResponse.frpatRulelist.push(...frpatRulelist);
                    migrationResponse.patsrRuleList.push(...patsrRuleList);
                    migrationResponse.dfsrRulelist.push(...dfsrRulelist);
                    migrationResponse.dffrRulelist.push(...dffrRulelist);
                    migrationResponse.newExplist.push(...newExplist);
                    migrationResponse.patExplist.push(...patExplist);
                } catch (err) {
                    errors += 1;
                    let cause = '';
                    if (err instanceof NotFoundError) {
                        cause = 'Template not found';
                    } else {
                        cause = err.message;
                    }
                    npmlog.error(NAMESPACE, cause, err);
                    migrationResponse.unsuccessfull = [...[{ objectId, objectName: targetName, cause: cause } as MigrationResponseObject]];
                } finally {
                    if (fs.existsSync(name)) {
                        fs.unlinkSync(name);
                    }
                }
            })
        );

        migrationResponse.stopTime = new Date().toLocaleString('en-US', { timeZone: 'Europe/London' });

        console.log(`Start: ${migrationResponse.startTime}`);
        console.log(`Stop: ${migrationResponse.stopTime}`);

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
