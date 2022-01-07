export enum JobStateEnum {
    COMPLETE = 'Complete',
    DRAFT = 'Draft',
    FAILED = 'Failed',
    RUNNING = 'Running'
}

export enum JobStatusEnum {
    DRAFT = 'Draft',
    ERROR = 'Error',
    IN_PROGRESS = 'In Progress',
    PARTIALLY_SUCCESSFUL = 'Partially Successful',
    SUCCESSFUL = 'Successful'
}

export const ObjectMigrationJobType: string = 'objectmigration-input';
