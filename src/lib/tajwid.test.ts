import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { BASMALA_TAJWID, REGLES_TAJWID, lignesLegende, reglesPresentes, sourateTajwid, texteSimple, versetTajwid, versetTajwidHtml, type VersetTajwid } from './tajwid';

const lire = (n: number) => JSON.parse(fs.readFileSync(path.resolve(__dirname, `../../public/data/tajwid/${String(n).padStart(3, '0')}.json`), 'utf8')) as { s: number; v: VersetTajwid[] };

describe('tajwid en couleurs (10/12, Nadia)', () => {
  it('les 114 sourates sont dans l\'appli, sans balise restante, avec des règles connues', () => {
    let versets = 0;
    const problemes: string[] = [];
    for (let n = 1; n <= 114; n++) {
      const d = lire(n);
      expect(d.s).toBe(n);
      versets += d.v.length;
      for (const v of d.v) for (const m of v) {
        const t = typeof m === 'string' ? m : m[1];
        if (/[[\]]/.test(t) || (typeof m !== 'string' && !REGLES_TAJWID[m[0]])) problemes.push(`${n} : ${t}`);
      }
    }
    expect(problemes).toEqual([]);
    expect(versets).toBe(6236);
  }, 60_000);
  it('la basmala en couleurs est bien Al-Fâtiha 1:1', () => {
    expect(texteSimple(BASMALA_TAJWID)).toBe(texteSimple(lire(1).v[0]));
  });
  it('Ayat al-Kursi (fiche 1000) = 2:255', () => {
    expect(sourateTajwid(1000)).toBe(2);
    const v = lire(2).v;
    expect(versetTajwid(v, 1000, 1)).toBe(v[254]);
    expect(sourateTajwid(115)).toBeNull();
  });
  it('HTML du PDF : couleurs posées, texte échappé', () => {
    expect(versetTajwidHtml(['a<b', ['q', 'د']])).toBe(`a&lt;b<span style="color:${REGLES_TAJWID.q.couleur}">د</span>`);
    expect(reglesPresentes([lire(112).v[0]])).toEqual(['q', 'h']);
    // 11/12 : couleurs de la carte Coran (vert = nasalisation, rouge = allongements) ; « Non prononcée » sur une seule ligne
    expect(REGLES_TAJWID.g.couleur).toBe(REGLES_TAJWID.f.couleur);
    expect(lignesLegende(['h', 'l', 's']).length).toBe(1);
  });
});
