export enum JobStateEnum {
    DRAFT = 'Draft',
    FAILED = 'Failed',
    SUCCESSFUL = 'Successful',
    RUNNING = 'Running',
    COMPLETE = 'Complete'
}

export enum JobStatusEnum {
    PARTIALLY_SUCCESSFUL = 'Partially Successful',
    SUCCESSFUL = 'Successful',
    FAILED = 'Failed',
    ERROR = 'Error',
    IN_PROGRESS = 'In Progress'
}

export const ObjectMigrationJobType: string = 'objectmigration-input';
