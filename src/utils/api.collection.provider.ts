import { CollectionTypeEnum } from '../types/collection.types';
import { ObjectTypeEnum } from '../types/object.types';

class CollectionProvider {
    public getCollectionByObjectType(objectType: ObjectTypeEnum | string): CollectionTypeEnum | string {
        switch (objectType) {
            case ObjectTypeEnum.PRODUCT:
                return CollectionTypeEnum.PRODUCTS;

            case ObjectTypeEnum.NETWORK_DETAIL:
                return CollectionTypeEnum.NETWORK_DETAILS;

            case ObjectTypeEnum.RATING_AREA:
                return CollectionTypeEnum.RATING_AREAS;

            case ObjectTypeEnum.PACKAGE:
                return CollectionTypeEnum.PACKAGES;

            case ObjectTypeEnum.RX_OPTION:
                return CollectionTypeEnum.RX_OPTIONS;

            case ObjectTypeEnum.PLAN:
                return CollectionTypeEnum.PLANS;

            case ObjectTypeEnum.OFFERING:
                return CollectionTypeEnum.OFFERINGS;

            case ObjectTypeEnum.NETWORK:
                return CollectionTypeEnum.NETWORKS;

            case ObjectTypeEnum.RATING_AREA:
                return CollectionTypeEnum.RATING_AREAS;

            case ObjectTypeEnum.REGION:
                return CollectionTypeEnum.REGIONS;

            case ObjectTypeEnum.FINDREPLACE_RULE:
                return CollectionTypeEnum.FINDREPLACE_RULES;

            case ObjectTypeEnum.SHOW_RULE:
                return CollectionTypeEnum.SHOW_RULES;

            case ObjectTypeEnum.SHOW_RULE_EXPRESSION:
                return CollectionTypeEnum.SHOW_RULE_EXPRESSION;

            case ObjectTypeEnum.TEMPLATE:
                return CollectionTypeEnum.TEMPLATES;

            case ObjectTypeEnum.TEMPLATE_SOURCE:
                return CollectionTypeEnum.TEMPLATE_SOURCES;

            case ObjectTypeEnum.CONTENT_RULE:
                return CollectionTypeEnum.CONTENT_RULES;

            case ObjectTypeEnum.DATAFIELD:
                return CollectionTypeEnum.DATAFIELDS;

            case ObjectTypeEnum.RULE_DATA_FIELD:
                return CollectionTypeEnum.RULE_DATA_FIELDS;

            case ObjectTypeEnum.USER:
                return CollectionTypeEnum.USERS;

            default:
                return `${objectType}s`;
        }
    }
}

export default new CollectionProvider();
