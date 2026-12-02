<script setup lang="ts">
import { Bot, CircleCheck, Lock, LockOpen, X } from '@lucide/vue'
import { computed, nextTick, onUnmounted, ref } from 'vue'
import type { CoffreConfig } from '@/content/schema'
import { atteint, evaluerRobustesse, LIBELLES_NIVEAU, type NiveauRobustesse } from './robustesse'
import type { ResultatMinijeu } from './useAnnonce'

type Bloc = CoffreConfig['blocs'][number]

const props = defineProps<{ config: CoffreConfig }>()
const emit = defineEmits<{ termine: [resultat: ResultatMinijeu] }>()

const MAX_BLOCS = 6
const DUREE_ATTAQUE = 1600

const choisis = ref<Bloc[]>([])
const attaque = ref<'pret' | 'en-cours' | 'casse' | 'tenu'>('pret')
const resultat = ref<{ niveau: NiveauRobustesse; temps: string; conseils: { id: string; libelle: string; ok: boolean }[] } | null>(null)
const essais = ref(0)
const retour = ref<HTMLElement | null>(null)

const motDePasse = computed(() => choisis.value.map((b) => b.texte).join('-'))
const interdits = computed(() => props.config.blocs.filter((b) => b.perso).map((b) => b.texte))
const persoChoisis = computed(() => choisis.value.filter((b) => b.perso))

function ajouter(b: Bloc) {
  if (attaque.value !== 'pret' || choisis.value.length >= MAX_BLOCS) return
  choisis.value.push(b)
}
function retirer(i: number) {
  if (attaque.value !== 'pret') return
  choisis.value.splice(i, 1)
}

let minuteur: ReturnType<typeof setTimeout> | undefined
onUnmounted(() => clearTimeout(minuteur))
function lancer() {
  if (choisis.value.length === 0 || attaque.value !== 'pret') return
  essais.value += 1
  const r = evaluerRobustesse(motDePasse.value, interdits.value)
  resultat.value = r
  attaque.value = 'en-cours'
  const animations = document.documentElement.dataset.animations !== 'off' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  minuteur = setTimeout(
    () => {
      attaque.value = atteint(r.niveau, props.config.objectif) ? 'tenu' : 'casse'
      void nextTick(() => retour.value?.focus())
    },
    animations ? DUREE_ATTAQUE : 0,
  )
}
function reessayer() {
  attaque.value = 'pret'
  resultat.value = null
}
function terminer() {
  emit('termine', { reussites: 1, erreurs: essais.value - 1 })
}
</script>

<template>
  <div class="coffre">
    <p class="consigne">{{ config.consigne }}</p>
    <p class="encadre encadre-aide"><strong>Le jeu ne garde rien :</strong> n’utilise jamais ces blocs pour un vrai compte.</p>

    <div class="coffre-visuel carte" :class="attaque">
      <component :is="attaque === 'casse' ? LockOpen : Lock" aria-hidden="true" class="cadenas" />
      <p class="combinaison" aria-live="off">
        <span v-if="!choisis.length" class="vide">Ta phrase de passe apparaît ici</span>
        <template v-else>
          <button
            v-for="(b, i) in choisis"
            :key="`${b.id}-${i}`"
            type="button"
            class="puce"
            :disabled="attaque !== 'pret'"
            :aria-label="`Retirer « ${b.texte} »`"
            @click="retirer(i)"
          >{{ b.texte }} <X aria-hidden="true" class="icone-texte" /></button>
        </template>
      </p>
      <div v-if="attaque === 'en-cours'" class="robot" role="status">
        <Bot aria-hidden="true" class="icone-texte" /> Le robot essaie des millions de combinaisons…
        <span class="barre" aria-hidden="true"><span class="remplissage" /></span>
      </div>
    </div>

    <template v-if="attaque === 'pret'">
      <p class="compteur badge">Blocs : {{ choisis.length }} sur {{ MAX_BLOCS }} au plus</p>
      <div class="blocs" role="group" aria-label="Blocs à assembler">
        <button
          v-for="b in config.blocs"
          :key="b.id"
          type="button"
          class="btn bloc"
          :disabled="choisis.length >= MAX_BLOCS"
          @click="ajouter(b)"
        >{{ b.texte }}</button>
      </div>
      <div class="actions">
        <button type="button" class="btn btn-primaire" :disabled="!choisis.length" @click="lancer">
          <Bot aria-hidden="true" class="icone-texte" /> Lancer le robot
        </button>
      </div>
    </template>

    <div v-if="resultat && (attaque === 'casse' || attaque === 'tenu')" ref="retour" class="retour encadre" :class="attaque === 'tenu' ? 'encadre-bon' : 'encadre-aide'" tabindex="-1">
      <p v-if="attaque === 'tenu'">
        <CircleCheck aria-hidden="true" class="icone-texte" /> <strong>Le coffre tient !</strong>
        Niveau {{ LIBELLES_NIVEAU[resultat.niveau].toLowerCase() }} : le robot mettrait {{ resultat.temps }}.
      </p>
      <p v-else>
        <strong>Le robot a ouvert le coffre en {{ resultat.temps }}.</strong>
        Niveau {{ LIBELLES_NIVEAU[resultat.niveau].toLowerCase() }}. Pas grave : on améliore et on réessaie.
      </p>
      <p v-if="persoChoisis.length">« {{ persoChoisis.map((b) => b.texte).join(' », « ') }} » : un robot essaie d’abord ce qu’on sait de toi.</p>
      <ul v-if="attaque === 'casse'" class="conseils">
        <li v-for="c in resultat.conseils.filter((x) => !x.ok)" :key="c.id">{{ c.libelle }}</li>
      </ul>
    </div>
    <div class="actions">
      <button v-if="attaque === 'casse'" type="button" class="btn btn-primaire" @click="reessayer">Réessayer</button>
      <button v-else-if="attaque === 'tenu'" type="button" class="btn btn-primaire" @click="terminer">Terminer le mini-jeu</button>
    </div>
  </div>
</template>

<style scoped>
.consigne { color: var(--texte-doux); }
.coffre-visuel { display: flex; flex-direction: column; align-items: center; gap: 0.6rem; margin: 1rem 0; text-align: center; border: 3px solid var(--bord); }
.coffre-visuel.tenu { border-color: var(--bon); }
.coffre-visuel.casse { border-color: var(--aide); }
.coffre-visuel.en-cours .cadenas { animation: secousse 0.25s infinite; }
.cadenas { width: 3rem; height: 3rem; color: var(--texte); }
.combinaison { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.3rem; margin: 0; min-height: 2.5rem; }
.vide { color: var(--texte-doux); }
.puce {
  display: inline-flex; align-items: center; gap: 0.2rem; font: inherit; font-weight: 700; padding: 0.3rem 0.6rem;
  border-radius: 999px; border: 2px solid var(--primaire); background: var(--surface); color: var(--texte); cursor: pointer;
}
.puce:focus-visible { outline: 3px solid var(--focus); }
.puce:disabled { cursor: default; }
.robot { display: flex; flex-direction: column; align-items: center; gap: 0.4rem; }
.barre { display: block; width: 12rem; height: 0.6rem; border-radius: 999px; background: var(--bord); overflow: hidden; }
.remplissage { display: block; height: 100%; width: 100%; background: var(--primaire); transform-origin: left; animation: remplir 1.6s linear forwards; }
.blocs { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.8rem 0; }
.bloc { flex: 0 1 auto; }
.retour { margin: 1rem 0; }
.retour p { margin: 0.3rem 0; }
.conseils { margin: 0.3rem 0 0; }
@keyframes remplir { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes secousse { 0%, 100% { transform: rotate(0); } 25% { transform: rotate(-6deg); } 75% { transform: rotate(6deg); } }
</style>
