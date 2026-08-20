import { NextResponse } from 'next/server';
import { resetGame } from '@/lib/store';

export async function POST() {
  const state = resetGame();
  return NextResponse.json({ state }, { status: 200 });
}
