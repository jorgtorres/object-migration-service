import Permission from './permission.dto';

export default interface RoleDefinition {
    isRoleActive: boolean;
    name: string;
    permissions?: Permission[];
    inherits?: string[];
}
