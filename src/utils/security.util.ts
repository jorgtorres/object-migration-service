import MigrationRequest from '../dtos/migration.request.dto';
import { errors } from '../errors/errors';
import UnauthorizedError from '../errors/unauthorized.error';
import { ObjectTypeEnum } from '../types/object.types';
import { PermissionTypeEnum } from '../types/permission.types';
import { RoleTypeEnum } from '../types/role.types';
import { FeatureFlagEnum } from '../types/featureflag.types';
import IHRFeatureFlagService from '../dtos/featureflag.service.dto';
import UnauthorizedTargetError from '../errors/unauthorizedtarget.error';
import { getAuthValue } from '../middlewares/auth.middleware';
import { AuthTypeEnum } from '../types/auth.types';
import BadRequestError from '../errors/badrequest.error';

/**
 * Checks roles and permissions for object migration
 * @param migrationRequest original migration request
 * @param userData user data from users/me
 */
export const hasRole = (migrationRequest: MigrationRequest) => {
    try {
        const userData = getAuthValue(AuthTypeEnum.userData);
        if (userData && userData!.roleDefinitions) {
            const roles = userData.roleDefinitions || [];
            let requiredRole: string = '';
            let requiredPermision: string = '';

            switch (migrationRequest.objectType) {
                case ObjectTypeEnum.PLAN:
                    requiredRole = RoleTypeEnum.OBJECTMIGRATION_PLAN_USER;
                    requiredPermision = PermissionTypeEnum.OBJECTMIGRATION_PLAN;
                    break;
                case ObjectTypeEnum.TEMPLATE:
                    requiredRole = RoleTypeEnum.OBJECTMIGRATION_TEMPLATE_USER;
                    requiredPermision = PermissionTypeEnum.OBJECTMIGRATION_TEMPLATE;
                    break;
                case ObjectTypeEnum.SERVICE:
                    return;
                default:
                    break;
            }

            if (!requiredRole && !requiredPermision) throw new BadRequestError(errors.UNRECOGNIZED_OBJECT_ERROR);

            const roleFound = roles.find((role: any) => role.name === requiredRole);
            let permissionFound: string = '';
            if (roleFound) {
                permissionFound = roleFound.permissions.find((permission: any) => permission.name === requiredPermision);
            }

            if (!roleFound || !permissionFound) throw new UnauthorizedError(errors.UNAUTHORIZED_ERROR);
        } else {
            throw new UnauthorizedError(errors.UNAUTHORIZED_ERROR);
        }
    } catch (err: any) {
        throw err;
    }
};

export const hasFeatureFlag = async (migrationRequest: MigrationRequest) => {
    const targetEnvironmentFeatureFlag = await getTargetEnvironmentFeatureFlag(migrationRequest);

    const HRFeatureFlagService: IHRFeatureFlagService = await require('../services/flags/featureflag.service');

    if (!targetEnvironmentFeatureFlag) {
        return;
    }

    const allowedTargets = (await HRFeatureFlagService.useFlag(targetEnvironmentFeatureFlag)) || '[]';
    const allowedTargetsJSON = JSON.parse(allowedTargets);

    const targetFound = allowedTargetsJSON.find((target: string) => target === migrationRequest.targetEnvironment);

    if (!targetFound) throw new UnauthorizedTargetError(allowedTargetsJSON);
};

/**
 * Checks feature flag for target environment
 * @param migrationRequest original migration request
 * @param HRFeatureFlag LaunchDarkly client
 */
export const getTargetEnvironmentFeatureFlag = (migrationRequest: MigrationRequest): string => {
    let targetFeatureFlag: string = '';
    switch (migrationRequest.objectType) {
        case ObjectTypeEnum.PLAN:
            targetFeatureFlag = FeatureFlagEnum.SS_Migration_PlanTargets;
            break;
        case ObjectTypeEnum.TEMPLATE:
            targetFeatureFlag = FeatureFlagEnum.SS_Migration_TemplateTargets;
            break;
    }

    return targetFeatureFlag;
};
