import { SetMetadata } from '@nestjs/common';

export const API_RAW_RESPONSE = Symbol('api:raw-response');
export const ApiRawResponse = () => SetMetadata(API_RAW_RESPONSE, true);
