<script setup lang="ts">
import { CircleCheck, EyeOff, Send, Trash2, TriangleAlert } from '@lucide/vue'
import { computed, nextTick, ref } from 'vue'
import type { PuzzleConfig } from '@/content/schema'
import ProgressionJeu, { type EtatPastille } from './ProgressionJeu.vue'
import { insecables } from './typo'
import type { ResultatMinijeu } from './useAnnonce'

type Publication = PuzzleConfig['publications'][number]
type Choix = 'publier' | 'garder'

const props = defineProps<{ config: PuzzleConfig }>()
const emit = defineEmits<{ termine: [resultat: ResultatMinijeu] }>()

/** Une pièce de puzzle, tenon en haut et à droite. */
const PIECE = 'M8 28 H36 C36 14 56 14 56 28 H84 V50 C98 50 98 72 84 72 V92 H8 Z'

const index = ref(0)
const choix = ref<Choix | null>(null)
const retiree = ref(false)
/** Pièces que l’inconnu a vues ; une pièce retirée a pu être vue avant d’être supprimée. */
const vues = ref<string[]>([])
const retirees = ref<string[]>([])
const reussites = ref(0)
const erreurs = ref(0)
const etats = ref<EtatPastille[]>(props.config.publications.map(() => null))
const retour = ref<HTMLElement | null>(null)
const publicationEl = ref<HTMLElement | null>(null)
const fini = ref(false)

const publication = computed(() => props.config.publications[index.value]!)
const derniere = computed(() => index.value === props.config.publications.length - 1)
const risquee = (p: Publication) => p.pieces.length > 0
const exposee = computed(() => choix.value === 'publier' && risquee(publication.value) && !retiree.value)
const nomsPieces = (p: Publication) => p.pieces.map((id) => props.config.pieces.find((x) => x.id === id)!.libelle)
const etatPiece = (id: string) => (retirees.value.includes(id) ? 'retiree' : vues.value.includes(id) ? 'vue' : 'cachee')
const piecesTrouvees = computed(() => props.config.pieces.filter((p) => etatPiece(p.id) === 'vue').length)

function decider(c: Choix) {
  if (choix.value) return
  choix.value = c
  const p = publication.value
  if (c === 'publier' && risquee(p)) {
    erreurs.value += 1
    etats.value[index.value] = 'rate'
    for (const id of p.pieces) {
      if (!vues.value.includes(id)) vues.value.push(id)
      retirees.value = retirees.value.filter((x) => x !== id)
    }
  } else {
    if (c === 'publier' || risquee(p)) reussites.value += 1
    etats.value[index.value] = 'bon'
  }
  void nextTick(() => retour.value?.focus())
}
/** Supprimer la publication répare en partie : la pièce a peut-être déjà été vue. */
function retirer() {
  retiree.value = true
  reussites.value += 1
  etats.value[index.value] = 'repare'
  for (const id of publication.value.pieces) if (!retirees.value.includes(id)) retirees.value.push(id)
  void nextTick(() => retour.value?.focus())
}
function suivante() {
  if (derniere.value) {
    fini.value = true
    return
  }
  index.value += 1
  choix.value = null
  retiree.value = false
  void nextTick(() => publicationEl.value?.focus())
}
</script>

<template>
  <div class="jeu puzzle">
    <section class="jeu-scene dossier jeu-principal" aria-labelledby="titre-dossier">
      <h3 id="titre-dossier" class="dossier-titre">Ce que l’inconnu a trouvé sur toi : {{ piecesTrouvees }} sur {{ config.pieces.length }}</h3>
      <ul class="pieces">
        <li v-for="p in config.pieces" :key="p.id" class="piece" :data-etat="etatPiece(p.id)">
          <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" class="forme">
            <path :d="PIECE" />
            <text v-if="etatPiece(p.id) === 'cachee'" x="46" y="70" text-anchor="middle">?</text>
          </svg>
          <span class="nom">{{ p.libelle }}</span>
          <span class="etat">{{ etatPiece(p.id) === 'vue' ? 'trouvé' : etatPiece(p.id) === 'retiree' ? 'retiré, peut-être déjà vu' : 'caché' }}</span>
        </li>
      </ul>
    </section>

    <div class="jeu-panneau">
    <p class="jeu-consigne">{{ config.consigne }}</p>
    <div class="jeu-statut">
      <ProgressionJeu :etats="etats" :courant="fini ? -1 : index" :libelle="`Publication ${index + 1} sur ${config.publications.length}`" />
    </div>

    <template v-if="!fini">
      <article ref="publicationEl" :key="publication.id" class="post jeu-entre" tabindex="-1" aria-label="Ta publication">
        <header class="post-entete" aria-hidden="true">
          <span class="avatar">T</span>
          <span><strong>Toi</strong><span class="post-meta">Brouillon, pas encore publié</span></span>
        </header>
        <p class="post-texte">{{ insecables(publication.texte) }}</p>
      </article>
      <div v-if="!choix" class="jeu-duo" role="group" aria-label="Que fais-tu de cette publication ?">
        <button type="button" class="btn" @click="decider('publier')"><Send aria-hidden="true" class="icone-texte" /> Publier</button>
        <button type="button" class="btn" @click="decider('garder')"><EyeOff aria-hidden="true" class="icone-texte" /> Garder pour moi</button>
      </div>
      <div v-else ref="retour" class="jeu-retour encadre" :class="exposee ? 'encadre-aide' : 'encadre-bon'" tabindex="-1">
        <p v-if="exposee" class="jeu-retour-titre"><TriangleAlert aria-hidden="true" class="icone-texte" /> L’inconnu récupère : {{ nomsPieces(publication).join(', ') }}.</p>
        <p v-else-if="retiree" class="jeu-retour-titre"><Trash2 aria-hidden="true" class="icone-texte" /> Publication supprimée. Bon réflexe, même si quelqu’un a pu la voir avant.</p>
        <p v-else-if="choix === 'publier'" class="jeu-retour-titre"><CircleCheck aria-hidden="true" class="icone-texte" /> Publiée sans risque.</p>
        <p v-else-if="risquee(publication)" class="jeu-retour-titre"><CircleCheck aria-hidden="true" class="icone-texte" /> Bien gardée.</p>
        <p v-else class="jeu-retour-titre">Gardée pour toi. Tu pouvais la publier : elle ne dit pas où te trouver.</p>
        <p v-if="exposee">Tu peux encore supprimer la publication.</p>
        <p>{{ publication.explication }}</p>
      </div>
      <div v-if="choix" class="jeu-actions">
        <button v-if="exposee" type="button" class="btn btn-primaire" @click="retirer"><Trash2 aria-hidden="true" class="icone-texte" /> Supprimer la publication</button>
        <button type="button" class="btn" :class="{ 'btn-primaire': !exposee }" @click="suivante">
          {{ derniere ? 'Voir le bilan' : 'Publication suivante' }}
        </button>
      </div>
    </template>

    <template v-else>
      <p class="jeu-retour encadre" :class="piecesTrouvees === 0 ? 'encadre-bon' : 'encadre-info'" role="status">
        <template v-if="piecesTrouvees === 0">L’inconnu n’a rien trouvé : il ne sait pas où te trouver. Et tu as quand même partagé ta semaine.</template>
        <template v-else>L’inconnu a {{ piecesTrouvees }} pièce{{ piecesTrouvees > 1 ? 's' : '' }} du puzzle. Chaque pièce gardée pour toi rend le puzzle impossible à finir.</template>
      </p>
      <div class="jeu-actions">
        <button type="button" class="btn btn-primaire" @click="emit('termine', { reussites, erreurs })">Terminer le mini-jeu</button>
      </div>
    </template>
    </div>
  </div>
</template>

<style scoped>
.dossier { justify-items: stretch; }
.dossier-titre { margin: 0; font-size: 1rem; font-weight: 600; }
.pieces { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(6.5rem, 1fr)); gap: 0.75rem; }
.piece { display: grid; justify-items: center; gap: 0.25rem; text-align: center; }
.forme { width: 4rem; height: 4rem; overflow: visible; }
.forme path { fill: var(--surface); stroke: var(--bord-fort); stroke-width: 3; stroke-dasharray: 6 5; transition: fill var(--duree-entree) var(--courbe); }
.forme text { font: 600 32px var(--police-titres); fill: var(--texte-doux); }
.piece[data-etat='vue'] .forme { animation: pose var(--duree-entree) var(--courbe); }
.piece[data-etat='vue'] .forme path { fill: var(--aide); stroke: var(--aide); stroke-dasharray: none; }
.piece[data-etat='retiree'] .forme path { fill: var(--aide-fond); stroke: var(--aide); }
.nom { font-weight: 600; line-height: 1.3; }
.etat { font-size: 0.8125rem; color: var(--texte-doux); }
.post { display: grid; gap: 0.75rem; padding: 1rem; background: var(--surface); border: 1px solid var(--bord); border-radius: var(--rayon-carte); box-shadow: var(--ombre-carte); }
.post:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.post-entete { display: flex; align-items: center; gap: 0.75rem; }
.post-entete > span:last-child { display: grid; line-height: 1.3; }
.avatar { display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 50%; background: var(--primaire); color: var(--primaire-texte); font-weight: 600; }
.post-meta { font-size: 0.8125rem; color: var(--texte-doux); }
.post-texte { margin: 0; font-size: 1.125rem; }
@keyframes pose { from { transform: scale(0.7) rotate(-12deg); } to { transform: none; } }
</style>
