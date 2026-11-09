export const SELF_ASSIGNABLE_ACCOUNT_TYPES = [
  'Student',
  'Researcher',
  'Investor',
  'Industry/Partner',
] as const;

export const isSelfAssignableAccountType = (value: unknown): value is typeof SELF_ASSIGNABLE_ACCOUNT_TYPES[number] =>
  typeof value === 'string' && (SELF_ASSIGNABLE_ACCOUNT_TYPES as readonly string[]).includes(value);
