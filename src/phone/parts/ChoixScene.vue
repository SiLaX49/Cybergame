<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Choix } from '@/content/schema'
import { ordreAffichage } from '@/engine/ordre'
import type { Mode } from '@/store/progress'
import { useTexte } from '@/ui/useTexte'
import { GESTES_TELEPHONE, gesteDuChoix, LIBELLES_GESTES } from '../gestes'

/**
 * Les choix d’un scénario, joués comme des gestes sur le téléphone : une icône et un verbe (« Payer »,
 * « Vérifier autrement »…) au lieu d’une phrase à lire. Un détail court s’ajoute quand le verbe ne suffit pas :
 * la bulle envoyée pour « Répondre », le texte du choix quand deux choix ont le même geste. « Lire les réponses
 * en entier » réaffiche les phrases. Le groupe est nommé par la question (`labelledby` : id du `h2` de l’en-tête).
 */
const props = defineProps<{ choix: Choix[]; graine: string; mode: Mode; labelledby: string }>()
const emit = defineEmits<{ choisir: [choixId: string] }>()
/** Lettre de chaque geste, comme dans un QCM : utile pour voter et en parler à voix haute en classe. */
const LETTRES = ['A', 'B', 'C', 'D']
const t = useTexte()
const selection = ref<string | null>(null)
const enEntier = ref(false)
const choixAffiches = computed(() => ordreAffichage(props.choix, props.graine))
const gestes = computed(() => props.choix.map(gesteDuChoix))

function detail(c: Choix): string | null {
  const geste = gesteDuChoix(c)
  if (geste === 'repondre' && c.reponse) return `« ${t(c.reponse, c.reponseSimple)} »`
  return gestes.value.filter((g) => g === geste).length > 1 ? c.texte : null
}
function cliquer(choixId: string) {
  if (props.mode === 'classe') selection.value = choixId
  else emit('choisir', choixId)
}
function validerClasse() {
  if (selection.value) emit('choisir', selection.value)
}
</script>

<template>
  <div class="choix-scene">
    <div class="gestes" role="group" :aria-labelledby="labelledby">
      <button
        v-for="(c, i) in choixAffiches"
        :key="c.id"
        type="button"
        class="geste"
        :data-choix="c.id"
        :data-qualite="c.qualite"
        :aria-pressed="mode === 'classe' ? selection === c.id : undefined"
        @click="cliquer(c.id)"
      >
        <span class="lettre" aria-hidden="true">{{ LETTRES[i] }}</span>
        <component :is="GESTES_TELEPHONE[gesteDuChoix(c)].icone" aria-hidden="true" class="icone-geste" />
        <span class="verbe">{{ LIBELLES_GESTES[gesteDuChoix(c)] }}</span>
        <span v-if="enEntier" class="phrase">{{ c.texte }}</span>
        <span v-else-if="detail(c)" class="detail">{{ detail(c) }}</span>
      </button>
    </div>
    <div class="pied">
      <button type="button" class="btn btn-discret" :aria-pressed="enEntier" @click="enEntier = !enEntier">
        {{ enEntier ? 'Masquer les phrases' : 'Lire les réponses en entier' }}
      </button>
      <button v-if="mode === 'classe'" type="button" class="btn btn-primaire" :disabled="!selection" @click="validerClasse">
        Valider le choix de la classe
      </button>
    </div>
  </div>
</template>

<style scoped>
.choix-scene { display: grid; gap: 0.75rem; margin-block: 1rem; }
.gestes { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: 0.75rem; }
.geste {
  position: relative; display: grid; justify-items: center; gap: 0.5rem;
  min-height: 6.5rem; padding: 1.25rem 0.75rem 1rem; text-align: center; align-content: center;
  font: inherit; color: var(--texte); background: var(--surface);
  border: 1px solid var(--bord-fort); border-radius: var(--rayon-carte); box-shadow: var(--ombre-legere); cursor: pointer;
  transition: background-color var(--duree) var(--courbe), border-color var(--duree) var(--courbe), transform var(--duree) var(--courbe);
}
@media (hover: hover) { .geste:hover { background: var(--surface-2); border-color: var(--primaire); } }
.geste:active { transform: scale(0.97); }
.geste:focus-visible { outline: none; box-shadow: 0 0 0 6px var(--focus-lisere); border-color: var(--primaire); }
.geste[aria-pressed='true'] { background: var(--surface-2); border-color: var(--primaire); box-shadow: 0 0 0 1px var(--primaire); }
.lettre { position: absolute; top: 0.5rem; left: 0.75rem; font-size: 0.8125rem; font-weight: 600; color: var(--texte-doux); }
.icone-geste { width: 2rem; height: 2rem; color: var(--primaire); }
.verbe { font-family: var(--police-titres); font-size: 1.0625rem; font-weight: 600; line-height: 1.25; }
.detail, .phrase { font-size: 0.875rem; line-height: 1.4; color: var(--texte-doux); }
.phrase { text-align: left; justify-self: stretch; }
.pied { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; }
.pied .btn-discret { padding-inline: 0.25rem; }
</style>
