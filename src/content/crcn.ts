/**
 * Les 16 compétences du CRCN (cadre de référence des compétences numériques, décret n° 2019-919 du 30 août 2019).
 * C’est le cadre que PIX évalue et certifie : les compétences d’une mission y renvoient directement.
 */
export const CRCN = {
  '1.1': 'Mener une recherche et une veille d’information',
  '1.2': 'Gérer des données',
  '1.3': 'Traiter des données',
  '2.1': 'Interagir',
  '2.2': 'Partager et publier',
  '2.3': 'Collaborer',
  '2.4': 'S’insérer dans le monde numérique',
  '3.1': 'Développer des documents textuels',
  '3.2': 'Développer des documents multimédia',
  '3.3': 'Adapter les documents à leur finalité',
  '3.4': 'Programmer',
  '4.1': 'Sécuriser l’environnement numérique',
  '4.2': 'Protéger les données personnelles et la vie privée',
  '4.3': 'Protéger la santé, le bien-être et l’environnement',
  '5.1': 'Résoudre des problèmes techniques',
  '5.2': 'Évoluer dans un environnement numérique',
} as const

export type CompetenceCrcn = keyof typeof CRCN
export const CODES_CRCN = Object.keys(CRCN) as [CompetenceCrcn, ...CompetenceCrcn[]]

/** « 4.1 Sécuriser l’environnement numérique » */
export const libelleCrcn = (code: CompetenceCrcn) => `${code} ${CRCN[code]}`
