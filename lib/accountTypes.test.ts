import { describe, expect, it } from 'vitest';
import { isSelfAssignableAccountType } from './accountTypes';

describe('account type rules', () => {
  it('allows only public signup account types', () => {
    expect(isSelfAssignableAccountType('Researcher')).toBe(true);
    expect(isSelfAssignableAccountType('Industry/Partner')).toBe(true);
    expect(isSelfAssignableAccountType('Super Admin')).toBe(false);
    expect(isSelfAssignableAccountType('Admin')).toBe(false);
    expect(isSelfAssignableAccountType(undefined)).toBe(false);
  });
});
