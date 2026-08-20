'use client';

import { useState } from 'react';
import { PLAYER_COLOR_PALETTE } from '@/lib/config';
import { validateCharacter } from '@/lib/logic/character';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,theme(colors.lemon/25%),transparent_60%)] p-6">
      <Card className="w-full max-w-md border-2 border-ink/10 shadow-xl">
        <CardHeader className="text-center">
          <span className="mx-auto text-4xl">🍋</span>
          <CardTitle className="font-heading text-2xl">Create Your Lemonade Stand</CardTitle>
          <CardDescription>Every stand needs a name, an owner, and a signature color.</CardDescription>
        </CardHeader>
        <CardContent>
          {(localError || errorMessage) && (
            <p role="alert" className="mb-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {localError ?? errorMessage}
            </p>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="player-name">Your Name</Label>
              <Input
                id="player-name"
                type="text"
                value={name}
                maxLength={30}
                onChange={(event) => setName(event.target.value)}
                placeholder="Alex"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="stand-name">Stand Name</Label>
              <Input
                id="stand-name"
                type="text"
                value={standName}
                maxLength={30}
                onChange={(event) => setStandName(event.target.value)}
                placeholder="Sunny Sips"
              />
            </div>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">Color</legend>
              <div className="flex flex-wrap gap-2">
                {PLAYER_COLOR_PALETTE.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`choose color ${swatch}`}
                    aria-pressed={color === swatch}
                    onClick={() => setColor(swatch)}
                    className="size-9 rounded-full border-2 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    style={{
                      backgroundColor: swatch,
                      borderColor: color === swatch ? 'var(--ink)' : 'transparent',
                    }}
                  />
                ))}
              </div>
            </fieldset>

            <Button type="submit" size="lg" className="mt-2 rounded-full bg-berry font-heading text-base text-white hover:bg-berry/90">
              Open for Business ▶
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
