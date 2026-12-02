import { nextTick, ref } from 'vue'

/**
 * Région `role="status"` des mini-jeux : vide puis remplit le texte, pour qu’un même message répété
 * soit annoncé à nouveau par les lecteurs d’écran.
 */
export function useAnnonce() {
  const message = ref('')
  async function annoncer(texte: string) {
    message.value = ''
    await nextTick()
    message.value = texte
  }
  return { message, annoncer }
}

/** Résultat commun à tous les mini-jeux (octets et récapitulatif). */
export type ResultatMinijeu = { reussites: number; erreurs: number }
