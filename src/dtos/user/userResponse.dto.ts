import Environment from './environment.dto';
import RoleDefinition from './roleDefinition.dto';
import User from './user.dto';

export default interface UserResponse {
    environment: Environment;
    user: User;
    roleDefinitions: RoleDefinition[];
}
