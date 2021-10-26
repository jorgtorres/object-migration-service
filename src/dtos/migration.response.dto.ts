import { ObjectTypeEnum } from '../types/object.types';
import MigrationRequest from './migration.request.dto';

export interface MigrationResponseObject {
    objectId: string;
    objectName?: string;
    cause?: string;
}

export default interface MigrationResponse {
    objectType: ObjectTypeEnum;

    sourceEnvironment: string;
    tenant: string;
    targetEnvironment: string;

    successful: MigrationResponseObject[];
    unsuccessful?: MigrationResponseObject[];

    resubmit?: MigrationRequest;
    error?: string;

    jobObjectId?: string;
}

export interface TemplateMigrationResponse extends MigrationResponse {
    startTime: string;
    stopTime: string;
}

export interface TemplateMigrationResponseObject extends MigrationResponseObject {
    errors: number;
    error?: string[];
    ruleCount: number;
    ruleCacheHit: number;
    ruleDFNoRules: number;
    dataFields: number;
    showRuleCount: number;
    expressionCount: number;
    expressionCacheHit: number;
    showRuleNoExp: number;
    matchingRules: number;
    createdRules: number;
    patchedRules: number;
    matchingExpressions: number;
    createdExpressions: number;
    patchedExpressions: number;
    matchedDFRule: number;
    addedDFRule: number;
    remAssoDF: number;

    newrlList: any[];
    frpatRulelist: any[];
    patsrRuleList: any[];
    dfsrRulelist: any[];
    remAssoDFlist: any[];
    dffrRulelist: any[];
    newExplist: any[];
    patExplist: any[];
}
