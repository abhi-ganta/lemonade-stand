import { describe, it, expect } from 'vitest';
import { isBankrupt, isWon, determineStatus } from '@/lib/logic/gameEnd';
import { Resources } from '@/lib/types';

const recipe: Resources = { ice: 1, cups: 1, lemons: 1, sugar: 1 };

describe('isBankrupt', () => {
  it('is true when capital is 0 and resources cannot make another cup', () => {
    expect(isBankrupt(0, { ice: 0, cups: 3, lemons: 3, sugar: 3 }, recipe)).toBe(true);
  });

  it('is false when capital is 0 but resources CAN still make a cup', () => {
    expect(isBankrupt(0, { ice: 3, cups: 3, lemons: 3, sugar: 3 }, recipe)).toBe(false);
  });

  it('is false when capital is positive even with no resources', () => {
    expect(isBankrupt(5, { ice: 0, cups: 0, lemons: 0, sugar: 0 }, recipe)).toBe(false);
  });

  it('is true when capital is negative and resources are insufficient', () => {
    expect(isBankrupt(-1, { ice: 0, cups: 0, lemons: 0, sugar: 0 }, recipe)).toBe(true);
  });
});

describe('isWon', () => {
  it('is true only at 5 stars', () => {
    expect(isWon(5)).toBe(true);
    expect(isWon(4)).toBe(false);
  });
});

describe('determineStatus', () => {
  it('returns active when neither won nor bankrupt', () => {
    expect(determineStatus(10, { ice: 5, cups: 5, lemons: 5, sugar: 5 }, recipe, 2, 'active')).toBe('active');
  });

  it('returns won when 5 stars earned, even at 0 capital', () => {
    expect(determineStatus(0, { ice: 0, cups: 0, lemons: 0, sugar: 0 }, recipe, 5, 'active')).toBe('won');
  });

  it('returns bankrupt when broke and out of resources', () => {
    expect(determineStatus(0, { ice: 0, cups: 0, lemons: 0, sugar: 0 }, recipe, 2, 'active')).toBe('bankrupt');
  });

  it('is terminal-sticky: an already-finished game never changes status', () => {
    expect(determineStatus(1000, { ice: 10, cups: 10, lemons: 10, sugar: 10 }, recipe, 5, 'bankrupt')).toBe('bankrupt');
    expect(determineStatus(0, { ice: 0, cups: 0, lemons: 0, sugar: 0 }, recipe, 0, 'won')).toBe('won');
  });
});
