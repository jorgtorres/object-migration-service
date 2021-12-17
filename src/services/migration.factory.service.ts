import { ObjectTypeEnum } from '../types/object.types';
import IMigrationService from './migration/migration.service';
import networkDetailMigrationService from './migration/network.detail.migration.service';
import packageMigrationService from './migration/package.migration.service';
import productMigrationService from './migration/product.migration.service';
import ratingAreaMigrationService from './migration/rating.area.migration.service';
import rxOptionMigrationService from './migration/rx.option.migration.service';
import planMigrationService from './migration/plan.migrationv2.service';
import templateMigrationService from './migration/template.migration.service';
import unkownTypeMigrationService from './migration/unkown.type.migration.service';
import serviceMigrationService from './migration/service.migration.service';

class MigrationFactoryService {
    public getMigrationService(objectType: ObjectTypeEnum): IMigrationService {
        switch (objectType) {
            case ObjectTypeEnum.PRODUCT:
                return productMigrationService;

            case ObjectTypeEnum.NETWORK_DETAIL:
                return networkDetailMigrationService;

            case ObjectTypeEnum.RATING_AREA:
                return ratingAreaMigrationService;

            case ObjectTypeEnum.PACKAGE:
                return packageMigrationService;

            case ObjectTypeEnum.RX_OPTION:
                return rxOptionMigrationService;

            case ObjectTypeEnum.PLAN:
                return planMigrationService;

            case ObjectTypeEnum.TEMPLATE:
                return templateMigrationService;

            case ObjectTypeEnum.SERVICE:
                return serviceMigrationService;

            default:
                return unkownTypeMigrationService;
        }
    }
}

export default new MigrationFactoryService();
