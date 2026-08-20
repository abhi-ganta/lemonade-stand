import { NextResponse } from 'next/server';
import { getState, setState, resetGame } from '@/lib/store';
import { validateCharacter } from '@/lib/logic/character';
import { PLAYER_COLOR_PALETTE } from '@/lib/config';

export async function POST(request?: Request) {
  let body: unknown = null;
  if (request) {
    try {
      body = await request.json();
    } catch {
      body = null;
    }
  }

  if (body && typeof body === 'object') {
    const { name, standName, color } = body as Record<string, unknown>;
    const result = validateCharacter({ name, standName, color }, PLAYER_COLOR_PALETTE);
    if (!result.valid) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    resetGame();
    const state = { ...getState(), player: result.character };
    setState(state);
    return NextResponse.json({ state }, { status: 200 });
  }

  const state = resetGame();
  return NextResponse.json({ state }, { status: 200 });
}
