'use client';

import { useState } from 'react';
import { PLAYER_COLOR_PALETTE } from '@/lib/config';
import { validateCharacter } from '@/lib/logic/character';

export interface CharacterCreationProps {
  defaultName?: string;
  defaultStandName?: string;
  defaultColor?: string;
  onSubmit: (character: { name: string; standName: string; color: string }) => void | Promise<void>;
  errorMessage: string | null;
}

export default function CharacterCreation({
  defaultName = '',
  defaultStandName = '',
  defaultColor = PLAYER_COLOR_PALETTE[0],
  onSubmit,
  errorMessage,
}: CharacterCreationProps) {
  const [name, setName] = useState(defaultName);
  const [standName, setStandName] = useState(defaultStandName);
  const [color, setColor] = useState(defaultColor);
  const [localError, setLocalError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const result = validateCharacter({ name, standName, color }, PLAYER_COLOR_PALETTE);
    if (!result.valid) {
      setLocalError(result.error);
      return;
    }
    setLocalError(null);
    onSubmit(result.character);
  }

  return (
    <div className="character-creation">
      <h1>Create Your Lemonade Stand</h1>

      {(localError || errorMessage) && <p role="alert">{localError ?? errorMessage}</p>}

      <form onSubmit={handleSubmit}>
        <label htmlFor="player-name">Your Name</label>
        <input
          id="player-name"
          type="text"
          value={name}
          maxLength={30}
          onChange={(event) => setName(event.target.value)}
        />

        <label htmlFor="stand-name">Stand Name</label>
        <input
          id="stand-name"
          type="text"
          value={standName}
          maxLength={30}
          onChange={(event) => setStandName(event.target.value)}
        />

        <fieldset>
          <legend>Color</legend>
          {PLAYER_COLOR_PALETTE.map((swatch) => (
            <button
              key={swatch}
              type="button"
              aria-label={`choose color ${swatch}`}
              aria-pressed={color === swatch}
              onClick={() => setColor(swatch)}
              style={{
                backgroundColor: swatch,
                outline: color === swatch ? '3px solid black' : 'none',
              }}
            />
          ))}
        </fieldset>

        <button type="submit">Open for Business ▶</button>
      </form>
    </div>
  );
}
