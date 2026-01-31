import { describe, it, expect } from 'vitest';
import { formatDateBr } from '../src/index';

describe('formatDateBr', () => {
  it('formats date to pt-BR', () => {
    const d = new Date('2020-01-02T00:00:00Z');
    expect(formatDateBr(d)).toBe(d.toLocaleDateString('pt-BR'));
  });
});
