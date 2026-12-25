/** Für `test.skip(...nurLokal)`: Diese Prüfung sieht nur den lokalen Stand an, nicht die Seite unter BLECH_URL. */
export const nurLokal: [boolean, string] = [Boolean(process.env.BLECH_URL), 'prüft nur den lokalen Stand']
