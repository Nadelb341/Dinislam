/** 🎙️ Nom d'un envoi « par verset » (11/12, Nadia) : 0 = la basmala, sinon « verset N ». */
export const nomVerset = (v: number | null | undefined) => (v === 0 ? 'la basmala' : `verset ${v}`);
