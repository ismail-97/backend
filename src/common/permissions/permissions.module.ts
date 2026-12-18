import { Module } from '@nestjs/common';
import { AccessPolicy } from './policies/access.policy.js';

@Module({ providers: [AccessPolicy] })
export class PermissionsModule {}
