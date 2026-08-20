import { Player } from '../types';
import { NAME_MAX_LENGTH } from '../config';

export interface CharacterInput {
  name: unknown;
  standName: unknown;
  color: unknown;
}

export type CharacterValidationResult =
  | { valid: true; character: Player }
  | { valid: false; error: string };

function validateField(value: unknown, fieldName: string): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { ok: false, error: `${fieldName} is required` };
  }
  const trimmed = value.trim();
  if (trimmed.length > NAME_MAX_LENGTH) {
    return { ok: false, error: `${fieldName} must be ${NAME_MAX_LENGTH} characters or fewer` };
  }
  return { ok: true, value: trimmed };
}

export function validateCharacter(input: CharacterInput, palette: string[]): CharacterValidationResult {
  const name = validateField(input.name, 'name');
  if (!name.ok) return { valid: false, error: name.error };

  const standName = validateField(input.standName, 'standName');
  if (!standName.ok) return { valid: false, error: standName.error };

  if (typeof input.color !== 'string' || !palette.includes(input.color)) {
    return { valid: false, error: 'color must be one of the available palette colors' };
  }

  return {
    valid: true,
    character: { name: name.value, standName: standName.value, color: input.color },
  };
}
