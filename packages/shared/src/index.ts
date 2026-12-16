export const APP_NAME = 'StayWise';

/** Roles from docs/PLAN.md section 5. A role belongs to an assignment, not to a person. */
export const ROLES = ['owner', 'manager', 'warden', 'tenant'] as const;
export type Role = (typeof ROLES)[number];

/** All billing dates use India time (docs/PLAN.md section 20). */
export const BILLING_TIME_ZONE = 'Asia/Kolkata';

export * from './money';
export * from './dates';
