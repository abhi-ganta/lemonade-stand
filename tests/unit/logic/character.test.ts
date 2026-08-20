import { describe, it, expect } from 'vitest';
import { validateCharacter } from '@/lib/logic/character';

const palette = ['#F97316', '#3B82F6', '#22C55E'];

describe('validateCharacter', () => {
  it('accepts a valid character and trims whitespace', () => {
    const result = validateCharacter(
      { name: '  Alice  ', standName: '  Sunny Sips  ', color: '#3B82F6' },
      palette
    );
    expect(result).toEqual({
      valid: true,
      character: { name: 'Alice', standName: 'Sunny Sips', color: '#3B82F6' },
    });
  });

  it('rejects an empty name', () => {
    const result = validateCharacter({ name: '   ', standName: 'Stand', color: '#3B82F6' }, palette);
    expect(result).toEqual({ valid: false, error: 'name is required' });
  });

  it('rejects an empty stand name', () => {
    const result = validateCharacter({ name: 'Alice', standName: '', color: '#3B82F6' }, palette);
    expect(result).toEqual({ valid: false, error: 'standName is required' });
  });

  it('rejects a name longer than the max length', () => {
    const result = validateCharacter(
      { name: 'a'.repeat(31), standName: 'Stand', color: '#3B82F6' },
      palette
    );
    expect(result).toEqual({ valid: false, error: 'name must be 30 characters or fewer' });
  });

  it('rejects a stand name longer than the max length', () => {
    const result = validateCharacter(
      { name: 'Alice', standName: 'a'.repeat(31), color: '#3B82F6' },
      palette
    );
    expect(result).toEqual({ valid: false, error: 'standName must be 30 characters or fewer' });
  });

  it('accepts a name/stand name at exactly the max length', () => {
    const result = validateCharacter(
      { name: 'a'.repeat(30), standName: 'b'.repeat(30), color: '#3B82F6' },
      palette
    );
    expect(result.valid).toBe(true);
  });

  it('rejects a color not in the palette', () => {
    const result = validateCharacter({ name: 'Alice', standName: 'Stand', color: '#000000' }, palette);
    expect(result).toEqual({ valid: false, error: 'color must be one of the available palette colors' });
  });

  it('rejects non-string fields', () => {
    const result = validateCharacter({ name: 123, standName: 'Stand', color: '#3B82F6' }, palette);
    expect(result).toEqual({ valid: false, error: 'name is required' });
  });
});
