import MigrationRequest from '../dtos/migration.request.dto';

export enum ObjectTypeEnum {
    PRODUCT = 'product',
    NETWORK_DETAIL = 'networkDetail',
    RATING_AREA = 'ratingArea',
    PACKAGE = 'package',
    RX_OPTION = 'rxOption',
    OFFERING = 'offering',
    PLAN = 'plan',
    TEMPLATE = 'template',
    TEMPLATE_SOURCE = 'templateSource',
    NETWORK = 'network',
    SERVICE_AREA = 'serviceArea',
    REGION = 'region',
    CONTENT_RULE = 'contentRule',
    RULE_DATA_FIELD = 'ruleDataField',
    SERVICE = 'service',
    SHOW_RULE = 'showRule',
    SHOW_RULE_EXPRESSION = 'showRuleExpression',
    FINDREPLACE_RULE = 'findReplaceRule',
    BOOLEAN_EXPRESSION = 'booleanExpression',
    DATAFIELD = 'dataField',
    JOB = 'job',
    USER = 'user'
}

interface IObjectBase {
    objectId?: string;
    name: string;
    objectType: ObjectTypeEnum;
}

interface IAssociations {
    linkedProducts?: any[];
    workflowRequest?: [];
}

export interface IObjectContent {
    'content-type': string;
    'content-length': string;
    name: string;
}

export interface IAbbreviation extends IObjectBase {
    component: string;
    originalTerm: string;
    abbreviatedTerm: string;
}

export interface IService extends IObjectBase {
    abbreviation: string;
    originalServiceName: string;
    category: string;
    subCategory: string;
    level: string;
    catalogueId?: string;
}

export interface IProduct extends IObjectBase {}

export interface INetworkDetail extends IObjectBase {}

export interface IRatingArea extends IObjectBase {}

export interface IPackage extends IObjectBase {}

export interface IRxOption extends IObjectBase {}

export interface IPlan extends IObjectBase {
    associations?: IAssociations;
    linkedProducts: IProduct[];
    sourceObjectId?: string;
}

export interface ITemplate extends IObjectBase {
    dataFields: any[];
    templateSources: any[];
}

export interface IObjectLockedStatus {
    lockedAt: string;
    isLocked: boolean;
    lockedBy: string;
}

export interface IJob {
    objectId: string;
    name?: string;
    values: any;
    masterJobId: string;
    parentId: string;
    jobType: string;
    jobSubType: string;
    jobState: string;
    jobStatus: string;
}
