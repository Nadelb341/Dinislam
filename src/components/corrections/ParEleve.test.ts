import { describe, expect, it } from 'vitest';
import { grouperParEleve } from './ParEleve';

describe('corrections regroupées par élève', () => {
  it('une carte par élève, tous ses envois dedans, dans l\'ordre', () => {
    const l = [{ e: 'liam', n: 1 }, { e: 'melina', n: 2 }, { e: 'liam', n: 3 }];
    expect(grouperParEleve(l, (x) => x.e)).toEqual([
      { cle: 'liam', items: [{ e: 'liam', n: 1 }, { e: 'liam', n: 3 }] },
      { cle: 'melina', items: [{ e: 'melina', n: 2 }] },
    ]);
  });
});
