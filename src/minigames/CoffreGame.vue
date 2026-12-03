<script setup lang="ts">
import { Bot, CircleCheck, TriangleAlert, X } from '@lucide/vue'
import { computed, nextTick, onUnmounted, ref } from 'vue'
import type { CoffreConfig } from '@/content/schema'
import { atteint, evaluerRobustesse, LIBELLES_NIVEAU, type NiveauRobustesse } from './robustesse'
import type { ResultatMinijeu } from './useAnnonce'

type Bloc = CoffreConfig['blocs'][number]

const props = defineProps<{ config: CoffreConfig }>()
const emit = defineEmits<{ termine: [resultat: ResultatMinijeu] }>()

const MAX_BLOCS = 6
const DUREE_ATTAQUE = 1600
/** Graduations du cadran, en degrés. */
const GRADUATIONS = Array.from({ length: 12 }, (_, i) => i * 30)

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
  <div class="jeu coffre">
    <div class="jeu-scene jeu-principal" :data-etat="attaque">
      <!-- Le coffre : son cadran tourne pendant l’attaque, sa porte s’ouvre s’il cède. Décoratif, le texte dit tout. -->
      <svg class="dessin-coffre" viewBox="0 0 160 136" aria-hidden="true" focusable="false">
        <rect x="26" y="124" width="20" height="8" rx="2" fill="var(--texte)" />
        <rect x="114" y="124" width="20" height="8" rx="2" fill="var(--texte)" />
        <rect x="8" y="6" width="144" height="120" rx="14" fill="var(--surface)" stroke="var(--texte)" stroke-width="3" />
        <rect x="20" y="18" width="120" height="96" rx="8" fill="var(--texte)" opacity="0.85" />
        <g class="porte">
          <rect x="20" y="18" width="120" height="96" rx="8" fill="var(--surface-2)" stroke="var(--bord-fort)" stroke-width="2" />
          <circle cx="126" cy="30" r="4" class="voyant" />
          <g class="cadran">
            <circle cx="72" cy="66" r="24" fill="var(--surface)" stroke="var(--texte)" stroke-width="3" />
            <line v-for="a in GRADUATIONS" :key="a" x1="72" y1="45" x2="72" y2="49" stroke="var(--texte-doux)" stroke-width="2" :transform="`rotate(${a} 72 66)`" />
            <line x1="72" y1="66" x2="72" y2="50" stroke="var(--primaire)" stroke-width="4" stroke-linecap="round" />
            <circle cx="72" cy="66" r="4" fill="var(--texte)" />
          </g>
          <rect x="116" y="56" width="8" height="22" rx="4" fill="var(--texte)" />
        </g>
      </svg>

      <ol class="combinaison" aria-label="Ta phrase de passe">
        <li v-for="(b, i) in choisis" :key="`${b.id}-${i}`">
          <button type="button" class="puce" :disabled="attaque !== 'pret'" :aria-label="`Retirer « ${b.texte} »`" @click="retirer(i)">
            {{ b.texte }} <X v-if="attaque === 'pret'" aria-hidden="true" class="icone-texte" />
          </button>
        </li>
        <li v-for="n in MAX_BLOCS - choisis.length" :key="`vide-${n}`" class="emplacement" aria-hidden="true" />
      </ol>

      <div v-if="attaque === 'en-cours'" class="robot" role="status">
        <span><Bot aria-hidden="true" class="icone-texte" /> Le robot essaie des millions de combinaisons</span>
        <span class="barre" aria-hidden="true"><span class="remplissage" /></span>
      </div>
    </div>

    <div class="jeu-panneau">
    <p class="jeu-consigne">{{ config.consigne }}</p>
    <p class="avertissement jeu-consigne"><TriangleAlert aria-hidden="true" class="icone-texte" /> Le jeu ne garde rien, mais n’utilise jamais ces blocs pour un vrai compte</p>

    <template v-if="attaque === 'pret'">
      <div class="blocs" role="group" :aria-label="`Blocs à assembler, ${choisis.length} sur ${MAX_BLOCS} au plus`">
        <button v-for="b in config.blocs" :key="b.id" type="button" class="bloc" :disabled="choisis.length >= MAX_BLOCS" @click="ajouter(b)">
          {{ b.texte }}
        </button>
      </div>
      <div class="jeu-actions">
        <button type="button" class="btn btn-primaire" :disabled="!choisis.length" @click="lancer">
          <Bot aria-hidden="true" class="icone-texte" /> Lancer le robot
        </button>
      </div>
    </template>

    <div v-if="resultat && (attaque === 'casse' || attaque === 'tenu')" ref="retour" class="jeu-retour encadre" :class="attaque === 'tenu' ? 'encadre-bon' : 'encadre-aide'" tabindex="-1">
      <p v-if="attaque === 'tenu'" class="jeu-retour-titre"><CircleCheck aria-hidden="true" class="icone-texte" /> Le coffre tient</p>
      <p v-else class="jeu-retour-titre">Le robot a ouvert le coffre en {{ resultat.temps }}</p>
      <p v-if="attaque === 'tenu'">Niveau {{ LIBELLES_NIVEAU[resultat.niveau].toLowerCase() }} : le robot mettrait {{ resultat.temps }}.</p>
      <p v-else>Niveau {{ LIBELLES_NIVEAU[resultat.niveau].toLowerCase() }}. Pas grave : on améliore et on réessaie.</p>
      <p v-if="persoChoisis.length">« {{ persoChoisis.map((b) => b.texte).join(' », « ') }} » : un robot essaie d’abord ce qu’on sait de toi.</p>
      <ul v-if="attaque === 'casse'" class="conseils">
        <li v-for="c in resultat.conseils.filter((x) => !x.ok)" :key="c.id">{{ c.libelle }}</li>
      </ul>
    </div>
    <div v-if="attaque === 'casse' || attaque === 'tenu'" class="jeu-actions">
      <button v-if="attaque === 'casse'" type="button" class="btn btn-primaire" @click="reessayer">Réessayer</button>
      <button v-else type="button" class="btn btn-primaire" @click="terminer">Terminer le mini-jeu</button>
    </div>
    </div>
  </div>
</template>

<style scoped>
.avertissement { display: flex; align-items: flex-start; gap: 0.5rem; font-size: 0.875rem; color: var(--texte-doux); }
.avertissement .icone-texte { flex: none; margin-top: 0.125rem; }
.dessin-coffre { width: min(60%, 12rem); height: auto; overflow: visible; }
.porte { transform-box: fill-box; transform-origin: left center; transition: transform 480ms var(--courbe); }
.voyant { fill: var(--bord-fort); transition: fill var(--duree-entree) var(--courbe); }
.cadran { transform-box: fill-box; transform-origin: center; }
[data-etat='en-cours'] .cadran { animation: tourne 0.8s linear infinite; }
[data-etat='casse'] .porte { transform: scaleX(0.3) skewY(-6deg); }
[data-etat='casse'] .voyant { fill: var(--aide); }
[data-etat='tenu'] .voyant { fill: var(--bon); }
.combinaison { list-style: none; display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; padding: 0; margin: 0; }
.emplacement { width: 3.5rem; height: 2.5rem; border: 2px dashed var(--bord-fort); border-radius: 10px; }
.puce {
  display: inline-flex; align-items: center; gap: 0.25rem; height: 2.5rem; padding: 0 0.75rem;
  font: inherit; font-weight: 600; color: var(--texte); background: var(--surface);
  border: 2px solid var(--primaire); border-radius: 10px; cursor: pointer;
}
.puce:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.puce:disabled { cursor: default; }
.robot { display: grid; justify-items: center; gap: 0.5rem; font-size: 0.875rem; color: var(--texte-doux); }
.barre { display: block; width: 12rem; height: 8px; border-radius: 4px; background: var(--bord); overflow: hidden; }
.remplissage { display: block; height: 100%; background: var(--primaire); transform-origin: left; animation: remplir 1.6s linear forwards; }
/* Les blocs ressemblent à des touches de clavier. */
.blocs { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.bloc {
  min-height: 44px; padding: 0.5rem 1rem; font: inherit; font-weight: 600; color: var(--texte);
  background: var(--surface); border: 1px solid var(--bord-fort); border-radius: 10px; box-shadow: var(--ombre-legere); cursor: pointer;
  transition: transform var(--duree) var(--courbe), background-color var(--duree) var(--courbe);
}
@media (hover: hover) { .bloc:not(:disabled):hover { background: var(--surface-2); } }
.bloc:not(:disabled):active { transform: scale(0.96); }
.bloc:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.bloc:disabled { color: var(--texte-doux); cursor: not-allowed; }
.conseils { margin: 0.25rem 0 0; padding-left: 1.25rem; }
@keyframes remplir { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes tourne { to { transform: rotate(360deg); } }
</style>
