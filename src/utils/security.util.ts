import MigrationRequest from '../dtos/migration.request.dto';
import { errors } from '../errors/errors';
import UnauthorizedError from '../errors/unauthorized.error';
import { ObjectTypeEnum } from '../types/object.types';
import { PermissionTypeEnum } from '../types/permission.types';
import { RoleTypeEnum } from '../types/role.types';
import { FeatureFlagEnum } from '../types/featureflag.types';
import UnauthorizedTargetError from '../errors/unauthorizedtarget.error';

/**
 * Checks roles and permissions for object migration
 * @param migrationRequest original migration request
 * @param userData user data from users/me
 */
export const hasRole = (migrationRequest: MigrationRequest, userData: any) => {
    try {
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
            }
            if (!requiredRole) {
                throw new Error(errors.UNRECOGNIZED_ERROR);
            }
            const roleFound = roles.find((role: any) => role.name === requiredRole);
            let permissionFound = '';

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

/**
 * Checks feature flag for target environment
 * @param migrationRequest original migration request
 * @param HRFeatureFlag LaunchDarkly client
 */
export const hasFeatureFlag = async (migrationRequest: MigrationRequest, HRFeatureFlag: any) => {
    try {
        let requiredFeatureFlag: string = '';
        switch (migrationRequest.objectType) {
            case ObjectTypeEnum.PLAN:
                requiredFeatureFlag = FeatureFlagEnum.SS_Migration_PlanTargets;
                break;
            case ObjectTypeEnum.TEMPLATE:
                requiredFeatureFlag = FeatureFlagEnum.SS_Migration_TemplateTargets;
                break;
        }

        if (!requiredFeatureFlag) {
            throw new Error(errors.UNRECOGNIZED_ERROR);
        }

        const allowedTargets = (await HRFeatureFlag.useFlag(requiredFeatureFlag)) || '[]';
        const allowedTargetsJSON = JSON.parse(allowedTargets);

        const targetFound = allowedTargetsJSON.find((target: string) => target === migrationRequest.targetEnvironment);

        if (!targetFound) throw new UnauthorizedTargetError(allowedTargets);
    } catch (err: any) {
        throw err;
    }
};
