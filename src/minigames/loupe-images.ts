/**
 * Images de « La loupe » : chaque image est dessinée dans `LoupeImage.vue` et découpée en zones.
 * Le libellé d’une zone est neutre (il dit où regarder, jamais ce qui cloche) : c’est le nom du bouton
 * pour un lecteur d’écran, il ne doit pas donner la réponse.
 * Coordonnées en pourcentage de l’image (x, y : coin haut gauche ; l, h : largeur, hauteur).
 */
export interface ZoneImage {
  id: string
  libelle: string
  x: number
  y: number
  l: number
  h: number
}

export const IMAGES_LOUPE = {
  'portrait-ia': {
    titre: 'Portrait publié par « Lou_officiel »',
    zones: [
      { id: 'main', libelle: 'La main qui salue', x: 4, y: 40, l: 24, h: 30 },
      { id: 'boucles', libelle: 'Les boucles d’oreilles', x: 32, y: 26, l: 36, h: 14 },
      { id: 'tee-shirt', libelle: 'L’inscription du tee-shirt', x: 34, y: 66, l: 32, h: 14 },
      { id: 'fenetre', libelle: 'La fenêtre derrière', x: 70, y: 6, l: 26, h: 40 },
      { id: 'yeux', libelle: 'Les yeux', x: 38, y: 18, l: 24, h: 10 },
      { id: 'cheveux', libelle: 'Les cheveux', x: 34, y: 2, l: 32, h: 14 },
    ],
  },
  'inondation-ia': {
    titre: 'Photo partagée : « La place de la mairie ce matin »',
    zones: [
      { id: 'horloge', libelle: 'L’horloge de la mairie', x: 40, y: 4, l: 20, h: 18 },
      { id: 'panneau', libelle: 'Le panneau de la rue', x: 4, y: 26, l: 24, h: 16 },
      { id: 'reflet', libelle: 'Le reflet dans l’eau', x: 34, y: 70, l: 34, h: 26 },
      { id: 'voiture', libelle: 'La voiture', x: 70, y: 48, l: 28, h: 24 },
      { id: 'arbre', libelle: 'L’arbre', x: 2, y: 46, l: 22, h: 30 },
      { id: 'ciel', libelle: 'Le ciel', x: 64, y: 2, l: 34, h: 18 },
    ],
  },
} as const satisfies Record<string, { titre: string; zones: readonly ZoneImage[] }>

export type ImageLoupe = keyof typeof IMAGES_LOUPE
export const NOMS_IMAGES_LOUPE = Object.keys(IMAGES_LOUPE) as [ImageLoupe, ...ImageLoupe[]]
