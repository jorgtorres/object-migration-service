export enum ObjectTypeEnum {
    PRODUCT = 'product',
    NETWORK_DETAIL = 'networkDetail',
    RATING_AREA = 'ratingArea',
    PACKAGE = 'package',
    RX_OPTION = 'rxOption',
    OFFERING = 'offering',
    PLAN = 'plan',
    TEMPLATE = 'template',
    NETWORK = 'network',
    SERVICE_AREA = 'serviceArea',
    REGION = 'region',
    CONTENT_RULE = 'contentRule',
    CONTENT_RULES = 'contentRules',
    SHOW_RULE = 'showRule',
    FINDREPLACE_RULE = 'findReplaceRule',
    BOOLEAN_EXPRESSION = 'booleanExpression',
    DATAFiELD = 'dataField',
    RULE_DATA_FIELDS = 'ruleDataFields'
}

export interface IObjectBase {
    objectId?: string;
    name: string;
    objectType: ObjectTypeEnum;
}

interface IAssociations {
    linkedProducts?: any[];
    workflowRequest?: [];
}

export interface ITemplateContent {
    type: string;
    data: any;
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
}

export interface IObjectLockedStatus {
    lockedAt: string;
    isLocked: boolean;
    lockedBy: string;
}
