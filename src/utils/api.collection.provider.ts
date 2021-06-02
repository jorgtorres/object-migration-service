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

            default:
                return `${objectType}s`;
        }
    }
}

export default new CollectionProvider();
