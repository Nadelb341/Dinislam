import { describe, expect, it } from 'vitest';
import { dejaPersonnelPour } from './enregistrementPerso';

const v = 'https://www.youtube.com/embed/SQ7kDgW8z9c';
const contenus = [
  { file_url: v, target_user_id: 'norah' },
  { file_url: v, target_user_id: 'norah' },
  { file_url: 'https://www.youtube.com/embed/autre', target_user_id: 'melina' },
  { file_url: v, target_user_id: null },
];

describe('dejaPersonnelPour (enregistrements personnels)', () => {
  it("prévient si la vidéo de Norah va à un autre élève", () => {
    expect(dejaPersonnelPour(contenus, v, 'test')).toEqual(['norah']);
  });
  it('prévient si la vidéo de Norah va à tous les élèves', () => {
    expect(dejaPersonnelPour(contenus, v, '')).toEqual(['norah']);
  });
  it('ne prévient pas si on la redonne à Norah elle-même', () => {
    expect(dejaPersonnelPour(contenus, v, 'norah')).toEqual([]);
  });
  it('ne prévient pas pour une vidéo nouvelle', () => {
    expect(dejaPersonnelPour(contenus, 'https://www.youtube.com/embed/neuve', 'test')).toEqual([]);
  });
});
