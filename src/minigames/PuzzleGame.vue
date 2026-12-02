<script setup lang="ts">
import { CircleCheck, EyeOff, Puzzle, Send, Trash2 } from '@lucide/vue'
import { computed, nextTick, ref } from 'vue'
import type { PuzzleConfig } from '@/content/schema'
import type { ResultatMinijeu } from './useAnnonce'

type Publication = PuzzleConfig['publications'][number]
type Choix = 'publier' | 'garder'

const props = defineProps<{ config: PuzzleConfig }>()
const emit = defineEmits<{ termine: [resultat: ResultatMinijeu] }>()

const index = ref(0)
const choix = ref<Choix | null>(null)
const retiree = ref(false)
/** Pièces que l’inconnu a vues ; une pièce retirée a pu être vue avant d’être supprimée. */
const vues = ref<string[]>([])
const retirees = ref<string[]>([])
const reussites = ref(0)
const erreurs = ref(0)
const retour = ref<HTMLElement | null>(null)
const publicationEl = ref<HTMLElement | null>(null)
const fini = ref(false)

const publication = computed(() => props.config.publications[index.value]!)
const derniere = computed(() => index.value === props.config.publications.length - 1)
const risquee = (p: Publication) => p.pieces.length > 0
const nomsPieces = (p: Publication) => p.pieces.map((id) => props.config.pieces.find((x) => x.id === id)!.libelle)
const etatPiece = (id: string) => (retirees.value.includes(id) ? 'retiree' : vues.value.includes(id) ? 'vue' : 'cachee')
const piecesTrouvees = computed(() => props.config.pieces.filter((p) => etatPiece(p.id) === 'vue').length)

function decider(c: Choix) {
  if (choix.value) return
  choix.value = c
  const p = publication.value
  if (c === 'publier' && risquee(p)) {
    erreurs.value += 1
    for (const id of p.pieces) {
      if (!vues.value.includes(id)) vues.value.push(id)
      retirees.value = retirees.value.filter((x) => x !== id)
    }
  } else if (c === 'publier' || risquee(p)) reussites.value += 1
  void nextTick(() => retour.value?.focus())
}
/** Supprimer la publication répare en partie : la pièce a peut-être déjà été vue. */
function retirer() {
  retiree.value = true
  reussites.value += 1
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
  <div class="puzzle">
    <p class="consigne">{{ config.consigne }}</p>

    <section class="plateau carte" aria-labelledby="titre-plateau">
      <h3 id="titre-plateau"><Puzzle aria-hidden="true" class="icone-texte" /> Ce que l’inconnu a trouvé sur toi : {{ piecesTrouvees }} sur {{ config.pieces.length }}</h3>
      <ul class="pieces">
        <li v-for="p in config.pieces" :key="p.id" class="piece" :class="etatPiece(p.id)">
          <span class="forme" aria-hidden="true" />
          <span class="nom">{{ p.libelle }}</span>
          <span class="etat">{{ etatPiece(p.id) === 'vue' ? 'trouvé' : etatPiece(p.id) === 'retiree' ? 'retiré, peut-être déjà vu' : 'caché' }}</span>
        </li>
      </ul>
    </section>

    <template v-if="!fini">
      <p class="badge">Publication {{ index + 1 }} sur {{ config.publications.length }}</p>
      <blockquote ref="publicationEl" class="carte publication" tabindex="-1">{{ publication.texte }}</blockquote>
      <div v-if="!choix" class="choix" role="group" aria-label="Que fais-tu de cette publication ?">
        <button type="button" class="btn" @click="decider('publier')"><Send aria-hidden="true" class="icone-texte" /> Publier</button>
        <button type="button" class="btn" @click="decider('garder')"><EyeOff aria-hidden="true" class="icone-texte" /> Garder pour moi</button>
      </div>
      <div v-else ref="retour" class="retour encadre" :class="choix === 'publier' && risquee(publication) && !retiree ? 'encadre-aide' : 'encadre-bon'" tabindex="-1">
        <p v-if="choix === 'publier' && risquee(publication) && !retiree">
          <strong>L’inconnu récupère : {{ nomsPieces(publication).join(', ') }}.</strong> Tu peux encore supprimer la publication.
        </p>
        <p v-else-if="retiree"><strong>Publication supprimée.</strong> Bon réflexe, même si quelqu’un a pu la voir avant.</p>
        <p v-else-if="choix === 'publier'"><CircleCheck aria-hidden="true" class="icone-texte" /> <strong>Publiée sans risque.</strong></p>
        <p v-else-if="risquee(publication)"><CircleCheck aria-hidden="true" class="icone-texte" /> <strong>Bien gardée !</strong></p>
        <p v-else><strong>Gardée pour toi.</strong> Tu pouvais la publier : elle ne dit pas où te trouver.</p>
        <p>{{ publication.explication }}</p>
      </div>
      <div class="actions">
        <button v-if="choix === 'publier' && risquee(publication) && !retiree" type="button" class="btn btn-primaire" @click="retirer">
          <Trash2 aria-hidden="true" class="icone-texte" /> Supprimer la publication
        </button>
        <button v-if="choix" type="button" class="btn" :class="{ 'btn-primaire': !(choix === 'publier' && risquee(publication) && !retiree) }" @click="suivante">
          {{ derniere ? 'Voir le bilan' : 'Publication suivante' }}
        </button>
      </div>
    </template>

    <template v-else>
      <p class="encadre" :class="piecesTrouvees === 0 ? 'encadre-bon' : 'encadre-info'" role="status">
        <template v-if="piecesTrouvees === 0">L’inconnu n’a rien trouvé : il ne sait pas où te trouver. Et tu as quand même partagé ta journée !</template>
        <template v-else>L’inconnu a {{ piecesTrouvees }} pièce{{ piecesTrouvees > 1 ? 's' : '' }} du puzzle. Chaque pièce gardée pour toi rend le puzzle impossible à finir.</template>
      </p>
      <div class="actions">
        <button type="button" class="btn btn-primaire" @click="emit('termine', { reussites, erreurs })">Terminer le mini-jeu</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.consigne { color: var(--texte-doux); }
.plateau h3 { margin: 0 0 0.6rem; font-size: 1.05em; }
.pieces { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr)); gap: 0.5rem; }
.piece { display: flex; flex-direction: column; align-items: center; gap: 0.2rem; padding: 0.5rem; border-radius: 12px; border: 2px dashed var(--bord-fort); text-align: center; }
.piece.vue { border-style: solid; border-color: var(--aide); background: var(--aide-fond); animation: pose 0.4s ease-out; }
.piece.retiree { border-color: var(--aide); }
.forme {
  width: 2.2rem; height: 2.2rem; background: var(--bord);
  /* Une pièce de puzzle : un carré avec un tenon. */
  clip-path: polygon(0 20%, 35% 20%, 35% 0, 65% 0, 65% 20%, 100% 20%, 100% 100%, 0 100%);
}
.piece.vue .forme { background: var(--aide); }
.nom { font-weight: 700; }
.etat { font-size: 0.85em; color: var(--texte-doux); }
.publication { margin: 1rem 0; font-size: 1.1em; border-left: 8px solid var(--primaire); }
.choix { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
.choix .btn { min-height: 56px; }
.retour { margin: 1rem 0; }
.retour p { margin: 0.3rem 0; }
@keyframes pose { from { transform: scale(0.6); } to { transform: none; } }
</style>
