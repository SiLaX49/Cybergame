import type { Minijeu } from '@/content/schema'

/** Nom affiché d’un mini-jeu (titre de l’étape et plateforme de l’île) : il annonce la règle avant la consigne. */
export const TITRES_MINIJEUX: Record<Minijeu['jeu'], string> = {
  tri: 'Mini-jeu',
  repere: 'Mini-jeu',
  motdepasse: 'Mini-jeu',
  confidentialite: 'Mini-jeu',
  verification: 'Mini-jeu',
  permissions: 'Mini-jeu',
  telephone: 'Téléphone jouable',
  chasse: 'Chasse aux pièges',
  swipe: 'Arnaque ou pas ?',
  rush: 'Boîte aux lettres en rush',
  coffre: 'Le coffre-fort',
  videur: 'Le videur',
  puzzle: 'Le puzzle de ton identité',
  loupe: 'La loupe',
  cercle: 'Ton cercle de confiance',
}
