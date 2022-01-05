import { ObjectTypeEnum } from '../types/object.types';

export interface ServiceSearchObject {
    originalServiceName: string;
    category: string;
    subCategory: string;
    level: string;
}

export interface AbbreviationSearchObject {
    component: string;
    originalTerm: string;
}
