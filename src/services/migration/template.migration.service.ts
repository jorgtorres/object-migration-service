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
For further Technical Design refer to the following link: 
https://highroads.atlassian.net/wiki/spaces/ENGINEERIN/pages/1973092361/Technical+Design+-+Node+migration+Part+2
*/

const NAMESPACE = 'Template migration service';

class TemplateMigrationService implements IMigrationService {
    public migrate = async (migrationRequest: MigrationRequest): Promise<TemplateMigrationResponse> => {
        npmlog.info(NAMESPACE, `Called with ${JSON.stringify(migrationRequest)}`);

        let migrationResponse: TemplateMigrationResponse = {
            startTime: '',
            stopTime: '',
            objectType: migrationRequest.objectType,
            sourceEnvironment: migrationRequest.sourceEnvironment,
            targetEnvironment: migrationRequest.targetEnvironment,
            tenant: migrationRequest.tenant,
            successful: [],
            errors: 0,
            error: '',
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
            remAssoDF: 0,
            newrlList: [],
            frpatRulelist: [],
            patsrRuleList: [],
            dfsrRulelist: [],
            remAssoDFlist: [],
            dffrRulelist: [],
            newExplist: [],
            patExplist: []
        };

        const sourceCMApiService = new CMApiService().withEnvironment(migrationRequest.sourceEnvironment, migrationRequest);
        const targetCMApiService = new CMApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);
        const sourceSearchApiService = new SearchApiService().withEnvironment(migrationRequest.sourceEnvironment, migrationRequest);
        const targetSearchApiService = new SearchApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);
        const targetMCMApiService = new MCMApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);
        const targetMMAPIService = new MMApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);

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
        let remAssoDF = 0;
        const newrlList: any = [];
        const frpatRulelist: any = [];
        const patsrRuleList: any = [];
        const dfsrRulelist: any = [];
        const remAssoDFlist: any = [];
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
                    let logtext = `Need to patch expression [${sourceExpression.name}]`;
                    logtext += `[${sourceExpression.expression}][${targetExpression.expression}]`;
                    npmlog.info(NAMESPACE, logtext);
                    const create: any = {};
                    create.expression = sourceExpression.expression;
                    await targetCMApiService.patchObjectByObjectTypeAndId(ObjectTypeEnum.BOOLEAN_EXPRESSION, targetExpression.objectId, create).catch((err) => {
                        migrationResponse.errors! += 1;
                    });
                    patchedExpressions += 1;
                    patExplist.push(sourceExpression.name);
                } else {
                    matchingExpressions += 1;
                }
                return Promise.resolve(targetExpression.objectId);
            } catch (err: any) {
                if (err instanceof NotFoundError) {
                    try {
                        npmlog.info(NAMESPACE, `Need to create expression [${sourceExpression.name}]`);
                        const create: any = {};
                        create.name = sourceExpression.name;
                        create.expression = sourceExpression.expression;
                        const newObjId = await targetCMApiService.createObjectByObjectType(ObjectTypeEnum.BOOLEAN_EXPRESSION, create);
                        createdExpressions += 1;
                        newExplist.push(sourceExpression.name);
                        npmlog.info(NAMESPACE, `Created expression [${newObjId}]`);
                        return Promise.resolve(newObjId);
                    } catch (err: any) {
                        errors += 1;
                        const message = err?.message || JSON.stringify(err);
                        migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                        npmlog.error(NAMESPACE, 'Creation of expression failed', err);
                    }
                } else {
                    errors += 1;
                    const message = err?.message || JSON.stringify(err);
                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                    npmlog.error(NAMESPACE, message, err);
                }
                return Promise.reject();
            }
        };

        const publish_template = async (templateName: string, targetObjectId: string): Promise<void> => {
            try {
                const templateData = { templateStatus: 'Published' };
                await targetCMApiService.patchObjectByObjectTypeAndId(ObjectTypeEnum.TEMPLATE, targetObjectId, templateData);
                npmlog.info(NAMESPACE, `Template ${templateName} Published successfully`);
                return Promise.resolve();
            } catch (err: any) {
                errors += 1;
                const message = err?.message || JSON.stringify(err);
                npmlog.error(NAMESPACE, message, err);
                return Promise.reject();
            }
        };

        const connectDFandRules = async (): Promise<any> => {
            try {
                if (Object.keys(dfCache).length) {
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
                                                npmlog.info(NAMESPACE, 'Failed to Create rule');
                                                continue;
                                            }
                                            if (!targetDataField.hasOwnProperty('contentRules') || !targetDataField.contentRules.includes(addRule.targetObjId)) {
                                                if (addRule.objectType === ObjectTypeEnum.SHOW_RULE) {
                                                    // MCM
                                                    await targetSearchApiService
                                                        .getByObjectTypeAndName(ObjectTypeEnum.DATAFIELD, dfName, { sort: 'name asc' })
                                                        .then(async (targetDataField: any) => {
                                                            if (targetDataField.hasOwnProperty('contentRules') && targetDataField.contentRules.length) {
                                                                npmlog.info(NAMESPACE, `Already a rule associated for this datafield`, dfName);
                                                                const s = targetDataField.contentRules;
                                                                for (const ruleId of s) {
                                                                    await targetCMApiService
                                                                        .getByObjectTypeAndId(ObjectTypeEnum.CONTENT_RULE, ruleId)
                                                                        .then(async (ruleType: any) => {
                                                                            if (ruleType.objectType === ObjectTypeEnum.SHOW_RULE) {
                                                                                await targetCMApiService
                                                                                    .removeAssociation(addRule.objectType, ObjectTypeEnum.RULE_DATA_FIELD, ruleType.objectId, targetDataField.objectId)
                                                                                    .catch((err) => {
                                                                                        errors += 1;
                                                                                        const message = err?.message || JSON.stringify(err);
                                                                                        migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                                                                        npmlog.error(NAMESPACE, message, err);
                                                                                    });
                                                                                await targetCMApiService
                                                                                    .removeAssociation(
                                                                                        ObjectTypeEnum.DATAFIELD,
                                                                                        ObjectTypeEnum.CONTENT_RULE,
                                                                                        targetDataField.objectId,
                                                                                        ruleType.objectId
                                                                                    )
                                                                                    .catch((err) => {
                                                                                        errors += 1;
                                                                                        const message = err?.message || JSON.stringify(err);
                                                                                        migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                                                                        npmlog.error(NAMESPACE, message, err);
                                                                                    });
                                                                                remAssoDF += 1;
                                                                                remAssoDFlist.append(targetDataField.name);
                                                                            }
                                                                        })
                                                                        .catch(async (err) => {
                                                                            if (err instanceof NotFoundError) {
                                                                                npmlog.info(NAMESPACE, 'Associated Content rule not found in DB, so removing association');
                                                                                await targetCMApiService.removeAssociation(
                                                                                    ObjectTypeEnum.DATAFIELD,
                                                                                    ObjectTypeEnum.CONTENT_RULE,
                                                                                    targetDataField.objectId,
                                                                                    ruleId
                                                                                );
                                                                            } else {
                                                                                errors += 1;
                                                                                const message = err?.message || JSON.stringify(err);
                                                                                migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                                                                npmlog.error(NAMESPACE, message, err);
                                                                            }
                                                                        });
                                                                }
                                                            } else {
                                                                npmlog.info(NAMESPACE, `No Content Rules found for Datafield`, dfName);
                                                            }
                                                            npmlog.info(NAMESPACE, `Need to associate datafield [${targetDataField.name}] to rule [${ruleName}][${addRule.targetObjId}]`);
                                                            await targetCMApiService
                                                                .createAssociation(ObjectTypeEnum.DATAFIELD, ObjectTypeEnum.CONTENT_RULE, targetDataField.objectId, addRule.targetObjId)
                                                                .catch((err) => {
                                                                    errors += 1;
                                                                    const message = err?.message || JSON.stringify(err);
                                                                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                                                    npmlog.error(NAMESPACE, message, err);
                                                                });
                                                            await targetCMApiService
                                                                .createAssociation(addRule.objectType, ObjectTypeEnum.RULE_DATA_FIELD, addRule.targetObjId, targetDataField.objectId)
                                                                .catch((err) => {
                                                                    errors += 1;
                                                                    const message = err?.message || JSON.stringify(err);
                                                                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                                                    npmlog.error(NAMESPACE, message, err);
                                                                });
                                                            addedDFRule += 1;
                                                            dfsrRulelist.push(ruleName);
                                                        })
                                                        .catch((err) => {
                                                            errors += 1;
                                                            const message = err?.message || JSON.stringify(err);
                                                            migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                                            npmlog.error(NAMESPACE, message, err);
                                                        });
                                                } else {
                                                    npmlog.info(NAMESPACE, `Need to associate datafield [${targetDataField.name}] to rule [${ruleName}][${addRule.targetObjId}]`);
                                                    // MCM
                                                    await targetCMApiService
                                                        .createAssociation(ObjectTypeEnum.DATAFIELD, ObjectTypeEnum.CONTENT_RULE, targetDataField.objectId, addRule.targetObjId)
                                                        .catch((err) => {
                                                            errors += 1;
                                                            const message = err?.message || JSON.stringify(err);
                                                            migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                                            npmlog.error(NAMESPACE, message, err);
                                                        });
                                                    await targetCMApiService
                                                        .createAssociation(addRule.objectType, ObjectTypeEnum.RULE_DATA_FIELD, addRule.targetObjId, targetDataField.objectId)
                                                        .catch((err) => {
                                                            errors += 1;
                                                            const message = err?.message || JSON.stringify(err);
                                                            migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                                            npmlog.error(NAMESPACE, message, err);
                                                        });
                                                    addedDFRule += 1;
                                                    dffrRulelist.push(ruleName);
                                                }
                                            } else {
                                                matchedDFRule += 1;
                                            }
                                        }
                                    }
                                } catch (err: any) {
                                    errors += 1;
                                    const message = err?.message || JSON.stringify(err);
                                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                    npmlog.error(NAMESPACE, message, err);
                                }
                            })
                            .catch((err: any) => {
                                if (err instanceof NotFoundError) {
                                    npmlog.info(NAMESPACE, `Datafield [${dfName}'] not found. Missing Template?`);
                                    if (sourceDf.hasOwnProperty('ruleList') && Object.keys(sourceDf.ruleList).length) {
                                        npmlog.info(NAMESPACE, `       Used by ${Object.keys(sourceDf.ruleList).length} rules`);
                                    }
                                } else {
                                    errors += 1;
                                    const message = err?.message || JSON.stringify(err);
                                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                    npmlog.error(NAMESPACE, message, err);
                                }
                            });
                    }
                }
                return Promise.resolve();
            } catch (err: any) {
                errors += 1;
                const message = err?.message || JSON.stringify(err);
                migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                npmlog.error(NAMESPACE, message, err);
                return Promise.reject();
            }
        };

        const showRuleMatchingExpression = async (targetRule: any, sourceRule: any, ruleName: string): Promise<void> => {
            try {
                if (targetRule.objectType === ObjectTypeEnum.SHOW_RULE) {
                    if (sourceRule.hasOwnProperty('expName')) {
                        let expressionObjectId: string = await checkExpression(expCache[sourceRule.expName]);

                        if (targetRule?.showRuleExpression?.length > 1) {
                            npmlog.info(NAMESPACE, `Multiple expressions on rule [${ruleName}]`);
                            for (const expression of targetRule.showRuleExpression) {
                                // MCM
                                expression && (await targetCMApiService.removeAssociation(ObjectTypeEnum.SHOW_RULE, ObjectTypeEnum.SHOW_RULE_EXPRESSION, targetRule.objectId, expression));
                            }
                            delete targetRule.showRuleExpression;
                        }

                        if (!targetRule.hasOwnProperty('showRuleExpression') || expressionObjectId !== targetRule.showRuleExpression[0]) {
                            npmlog.info(NAMESPACE, `Need to associate showRule [${ruleName}] to expression ID [${expressionObjectId}]`);
                            // MCM
                            await targetCMApiService.createAssociation(ObjectTypeEnum.SHOW_RULE, ObjectTypeEnum.SHOW_RULE_EXPRESSION, targetRule.objectId, expressionObjectId);
                            patchedRules += 1;
                            patsrRuleList.push(ruleName);
                        } else {
                            matchingRules += 1;
                        }
                    } else {
                        npmlog.info(NAMESPACE, `No expName in rule [${sourceRule.name}]`);
                    }
                }
                return Promise.resolve();
            } catch (err: any) {
                errors += 1;
                const message = err?.message || JSON.stringify(err);
                migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                npmlog.error(NAMESPACE, `Bad Rule data for rule [${ruleName}]`);
                npmlog.error(NAMESPACE, message, err);
                return Promise.reject(err);
            }
        };

        const findOrCreateRules = async (): Promise<any> => {
            try {
                npmlog.info(NAMESPACE, `Rule count: ${Object.keys(ruleCache).length}`);
                if (Object.keys(ruleCache).length) {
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
                                            npmlog.info(NAMESPACE, `Need to patch f/r rule [${ruleName}]`);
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
                                    } else if (targetRule.objectType === ObjectTypeEnum.SHOW_RULE) {
                                        if (targetRule.hasOwnProperty('ruleStatus') && targetRule.ruleStatus !== sourceRule.ruleStatus) {
                                            npmlog.info(NAMESPACE, `Need to change status of showRule [${ruleName}] from ${targetRule.ruleStatus} to ${sourceRule.ruleStatus}`);
                                            const patchRule: any = {};
                                            patchRule.ruleStatus = sourceRule.ruleStatus;
                                            await targetCMApiService.patchObjectByObjectTypeAndId(ObjectTypeEnum.SHOW_RULE, targetRule.objectId, patchRule);
                                            patchedRules += 1;
                                            patsrRuleList.push(ruleName);
                                        }
                                    }
                                    await showRuleMatchingExpression(targetRule, sourceRule, ruleName);
                                } catch (err: any) {
                                    errors += 1;
                                    const message = err?.message || JSON.stringify(err);
                                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                    npmlog.error(NAMESPACE, message, err);
                                }
                            })
                            .catch(async (err: Error) => {
                                if (err instanceof NotFoundError) {
                                    npmlog.info(NAMESPACE, `Need to create rule [${ruleName}]`);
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
                                                    npmlog.info(NAMESPACE, `Created Rule [${targetRule.objectId}]`);
                                                    ruleCache[ruleName].targetObjId = targetRule.objectId;
                                                    createdRules += 1;
                                                    newrlList.push(ruleName);
                                                    await showRuleMatchingExpression(targetRule, sourceRule, ruleName);
                                                })
                                                .catch((err) => {
                                                    errors += 1;
                                                    const message = err?.message || JSON.stringify(err);
                                                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                                    npmlog.error(NAMESPACE, message, err);
                                                });
                                        })
                                        .catch((err) => {
                                            errors += 1;
                                            const message = err?.message || JSON.stringify(err);
                                            migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                            npmlog.error(NAMESPACE, `Rule creation failed for [${ruleName}]`, message);
                                        });
                                } else {
                                    errors += 1;
                                    const message = err?.message || JSON.stringify(err);
                                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                    npmlog.error(NAMESPACE, message, err);
                                    migrationResponse.unsuccessful = [...[{ objectId: sourceRule.objectId, objectName: sourceRule.name, cause: message } as MigrationResponseObject]];
                                }
                            });
                    }
                }
                return Promise.resolve();
            } catch (err: any) {
                errors += 1;
                const message = err?.message || JSON.stringify(err);
                migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                npmlog.error(NAMESPACE, message, err);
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
            } catch (err: any) {
                if (err instanceof NotFoundError) {
                    showRuleNoExp += 1;
                } else {
                    errors += 1;
                    const message = err?.message || JSON.stringify(err);
                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                    npmlog.error(NAMESPACE, message, err);
                    return Promise.resolve();
                }
            }
        };

        const getRulesForDatafield = async (dataField: any): Promise<any> => {
            try {
                if (!dataField.name) {
                    npmlog.info(NAMESPACE, 'Datafield does not have name');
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
                        } else {
                            ruleCacheHit += 1;
                        }
                        dataField.ruleList[contentRule.name] = 1;
                    }
                } else {
                    ruleDFNoRules += 1;
                }
                dfCache[dataField.name] = dataField;
                dataFields += 1;
                return Promise.resolve();
            } catch (err: any) {
                errors += 1;
                const message = err?.message || JSON.stringify(err);
                migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                npmlog.error(NAMESPACE, message, err);
                return Promise.reject(err);
            }
        };

        const finalize_template = async (templateName: string, targetObjectId: string): Promise<void> => {
            try {
                await targetMMAPIService.extractContentControls(targetObjectId);
                npmlog.info(NAMESPACE, 'Successfully Finalized Template', templateName);
                const templateData = { templateStatus: 'Final' };
                await targetMCMApiService.patchObject(ObjectTypeEnum.TEMPLATE, targetObjectId, templateData);
                return Promise.resolve();
            } catch (err: any) {
                errors += 1;
                const message = err?.message || JSON.stringify(err);
                npmlog.error(NAMESPACE, message, `Error Finalizing Template`);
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
            npmlog.info(NAMESPACE, `DataFields which have Inactive rules`, diff?.length ? `[${diff?.map((d: any) => d.title).join(', ')}]` : '[]');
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
                            const message = err?.message || JSON.stringify(err);
                            migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                            npmlog.error(NAMESPACE, message, err);
                        }
                    });
                return Promise.resolve(targetObjectId);
            } catch (err: any) {
                errors += 1;
                const message = err?.message || JSON.stringify(err);
                migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                npmlog.error(NAMESPACE, message, err);
                return Promise.reject(err);
            }
        };

        migrationResponse.startTime = new Date().toISOString();

        await Promise.all<any>(
            migrationRequest.objects.map(async ({ objectId, targetName }) => {
                let name = '';
                try {
                    const sourceTemplate: ITemplate = await sourceSearchApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, objectId, { associationExpansionLevel: 0 });
                    name = targetName ? targetName : sourceTemplate.name;
                    const sourceTemplateContent = await sourceCMApiService.getObjectContentByObjectTypeAndId(migrationRequest.objectType, objectId, name);

                    const targetObjectId = await targetTemplateUpload(sourceTemplateContent);

                    npmlog.info(NAMESPACE, `Template ${name} uploaded successfully. Object id:`, targetObjectId);

                    await targetCMApiService
                        .getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, targetObjectId, undefined, ['dataFields'])
                        .then(async (targetEdf: ITemplate) => {
                            if (targetEdf.dataFields) {
                                const inactiveRules: any = await targetSearchApiService.getInactiveRulesByObjectType(ObjectTypeEnum.SHOW_RULE, { expand: 'ruleDataFields' });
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
                                                                    const message = err?.message || JSON.stringify(err);
                                                                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                                                    npmlog.error(NAMESPACE, message, err);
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
                                                    npmlog.info(NAMESPACE, `Remove two way associations for dataField ${i} with objectId`, DFF.objectId);
                                                    await targetCMApiService.removeAssociation(ObjectTypeEnum.DATAFIELD, ObjectTypeEnum.CONTENT_RULE, DFF.objectId, ruleId).catch((err) => {
                                                        errors += 1;
                                                        const message = err?.message || JSON.stringify(err);
                                                        migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                                        npmlog.error(NAMESPACE, message, err);
                                                    });
                                                    await targetCMApiService.removeAssociation(ObjectTypeEnum.SHOW_RULE, ObjectTypeEnum.RULE_DATA_FIELD, ruleId, DFF.objectId).catch((err) => {
                                                        errors += 1;
                                                        const message = err?.message || JSON.stringify(err);
                                                        migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                                        npmlog.error(NAMESPACE, message, err);
                                                    });
                                                } else {
                                                    npmlog.info(NAMESPACE, `dataField ${DFF.objectId} without contentRules`);
                                                }
                                            })
                                            .catch((err: Error) => {
                                                errors += 1;
                                                const message = err?.message || JSON.stringify(err);
                                                migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                                npmlog.error(NAMESPACE, message, err);
                                            });
                                    }
                                }
                            }
                        })
                        .catch((err: Error) => {
                            errors += 1;
                            npmlog.error(NAMESPACE, `Error buscar template with datafields`, err);
                        });

                    npmlog.info(NAMESPACE, `Finalizing Template.... ${name}`);
                    await finalize_template(name, targetObjectId);
                    npmlog.info(NAMESPACE, `${name} Template finalized successfully`);

                    let targetTemplateSources = await targetCMApiService.getByObjectTypeAndId<ITemplate>(ObjectTypeEnum.TEMPLATE, targetObjectId, undefined, ['templateSources']);
                    const sourceTemplateSources = await sourceCMApiService.getByObjectTypeAndId<ITemplate>(ObjectTypeEnum.TEMPLATE, objectId, undefined, ['templateSources']);
                    const tsS = sourceTemplateSources.templateSources;
                    let tsD = [];
                    if (targetTemplateSources?.templateSources) {
                        tsD = targetTemplateSources.templateSources;
                    } else {
                        npmlog.info(NAMESPACE, 'Template source not found, Creating Template Sources');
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
                        npmlog.info(NAMESPACE, 'Template Source already exists');
                        for (const d of tsD) {
                            try {
                                if (!d.hasOwnProperty('productClasses')) {
                                    npmlog.info(NAMESPACE, `Need to Patch Template Source with sourceIndicator [${d.sourceIndicator}] and sourceType [${d.sourceType}] on destination`);
                                    const tsLen = tsS.length;
                                    let newLen = tsD.length;
                                    if (tsLen < newLen) {
                                        npmlog.info(NAMESPACE, 'the templateSources in src template is less than that in target environment.');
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
                                    npmlog.info(NAMESPACE, `Template Source with sourceIndicator [${d.sourceIndicator}] and sourceType [${d.sourceType}] has latest updates`);
                                }
                            } catch (err: any) {
                                errors += 1;
                                const message = err?.message || JSON.stringify(err);
                                migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                                npmlog.error(NAMESPACE, message, err);
                            }
                        }
                    }

                    const srcData: any = await sourceCMApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, objectId, 0);
                    const descData: ITemplate = await targetCMApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, targetObjectId, 0);

                    try {
                        npmlog.info(NAMESPACE, 'Need to Patch Template', name);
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
                        npmlog.info(NAMESPACE, 'Migrating Template metadata for', name);
                        await targetCMApiService.patchObjectByObjectTypeAndId(ObjectTypeEnum.TEMPLATE, targetObjectId, srcData);
                        npmlog.info(NAMESPACE, 'Template successfully patched with latest metadata');
                    } catch (err: any) {
                        errors += 1;
                        const message = err?.message || JSON.stringify(err);
                        migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                        npmlog.error(NAMESPACE, message, err);
                    }

                    await publish_template(name, targetObjectId);

                    if (migrationRequest.migrateRules) {
                        npmlog.info(NAMESPACE, 'Starting rule migration');
                        const pLimit = require('p-limit');
                        const limit = pLimit(20);

                        const srcDataWithDatafields: any = await sourceSearchApiService.getByObjectTypeAndId<ITemplate>(migrationRequest.objectType, objectId, {
                            sort: 'name asc',
                            expand: 'dataFields'
                        });

                        npmlog.info(NAMESPACE, `Num template dataFields: ${srcDataWithDatafields?.dataFields?.length}`);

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

                        npmlog.info(NAMESPACE, '############ Template ##############');
                        npmlog.info(NAMESPACE, `Template Name:              ${name}`);
                        npmlog.info(NAMESPACE, `DataField Count:            ${dataFields}`);
                        npmlog.info(NAMESPACE, `Rule Count:                 ${ruleCount}`);
                        npmlog.info(NAMESPACE, `Rule Cache Hit:             ${ruleCacheHit}`);
                        npmlog.info(NAMESPACE, `DataField w/o Rules:        ${ruleDFNoRules}`);
                        npmlog.info(NAMESPACE, `ShowRule count:             ${showRuleCount}`);
                        npmlog.info(NAMESPACE, `Expression count:           ${expressionCount}`);
                        npmlog.info(NAMESPACE, `Exp cache hit:              ${expressionCacheHit}`);
                        npmlog.info(NAMESPACE, `ShowRule w/o Exp:           ${showRuleNoExp}`);
                        npmlog.info(NAMESPACE, `Matching Rules:             ${matchingRules}`);
                        npmlog.info(NAMESPACE, `Created Rules:              ${createdRules}`);
                        npmlog.info(NAMESPACE, `Patched Rules:              ${patchedRules}`);
                        npmlog.info(NAMESPACE, `Matching Exp:               ${matchingExpressions}`);
                        npmlog.info(NAMESPACE, `Created Exp:                ${createdExpressions}`);
                        npmlog.info(NAMESPACE, `Patched Exp:                ${patchedExpressions}`);
                        npmlog.info(NAMESPACE, `Matching DF/Rule:           ${matchedDFRule}`);
                        npmlog.info(NAMESPACE, `Added DF/Rule:              ${addedDFRule}`);
                        npmlog.info(NAMESPACE, `Removed associations for DF :   ${remAssoDF}`);
                        npmlog.info(NAMESPACE, '\n');
                        npmlog.info(NAMESPACE, '############ Rule Names ##############');
                        npmlog.info(NAMESPACE, '\n');
                        npmlog.info(NAMESPACE, `Created Rules (SR/FR)       : [${newrlList.join(', ')}]`);
                        npmlog.info(NAMESPACE, '\n');
                        npmlog.info(NAMESPACE, `Patched FR Rules            : [${frpatRulelist.join(', ')}]`);
                        npmlog.info(NAMESPACE, '\n');
                        npmlog.info(NAMESPACE, `Patched SR Rules            : [${patsrRuleList.join(', ')}]`);
                        npmlog.info(NAMESPACE, '\n');
                        npmlog.info(NAMESPACE, `Added DF for SR             : [${dfsrRulelist.join(', ')}]`);
                        npmlog.info(NAMESPACE, '\n');
                        npmlog.info(NAMESPACE, `Added DF for FR             : [${dffrRulelist.join(', ')}]`);
                        npmlog.info(NAMESPACE, '\n');
                        npmlog.info(NAMESPACE, `Created Expressions         : [${newExplist.join(', ')}]`);
                        npmlog.info(NAMESPACE, '\n');
                        npmlog.info(NAMESPACE, `Patched Expressions         : [${patExplist.join(', ')}]`);
                        npmlog.info(NAMESPACE, '\n');
                        npmlog.info(NAMESPACE, `Removed Associations for DF : [${remAssoDFlist.join(', ')}]`);
                        npmlog.info(NAMESPACE, '\n');
                    }

                    migrationResponse.successful.push({ objectId: descData.objectId!, objectName: descData.name });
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
                    migrationResponse.remAssoDF += remAssoDF;
                    migrationResponse.newrlList.push(...newrlList);
                    migrationResponse.frpatRulelist.push(...frpatRulelist);
                    migrationResponse.patsrRuleList.push(...patsrRuleList);
                    migrationResponse.dfsrRulelist.push(...dfsrRulelist);
                    migrationResponse.dffrRulelist.push(...dffrRulelist);
                    migrationResponse.newExplist.push(...newExplist);
                    migrationResponse.patExplist.push(...patExplist);
                    migrationResponse.remAssoDFlist.push(...remAssoDFlist);
                } catch (err: any) {
                    errors += 1;
                    const message = err?.message || JSON.stringify(err);
                    npmlog.error(NAMESPACE, message, err);
                    migrationResponse.errors += errors;
                    migrationResponse.error ? (migrationResponse.error += ' ' + message) : (migrationResponse.error = message);
                    migrationResponse.unsuccessful = [...[{ objectId, objectName: targetName, cause: message } as MigrationResponseObject]];
                } finally {
                    if (fs.existsSync(name)) {
                        fs.unlinkSync(name);
                    }
                }
            })
        );

        migrationResponse.stopTime = new Date().toISOString();

        npmlog.info(NAMESPACE, `Start: ${migrationResponse.startTime}`);
        npmlog.info(NAMESPACE, `Stop: ${migrationResponse.stopTime}`);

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

export default new TemplateMigrationService();
