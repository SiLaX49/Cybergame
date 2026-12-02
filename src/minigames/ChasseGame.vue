<script setup lang="ts">
import { Star, Timer } from '@lucide/vue'
import { computed, onUnmounted, ref } from 'vue'
import type { ChasseConfig } from '@/content/schema'
import ProgressionJeu, { type EtatPastille } from './ProgressionJeu.vue'
import { useAnnonce, type ResultatMinijeu } from './useAnnonce'

const props = defineProps<{ config: ChasseConfig; chrono: boolean }>()
const emit = defineEmits<{ termine: [resultat: ResultatMinijeu] }>()

const DUREE = 45

type Morceau = { texte: string; passage?: { id: string; piege: boolean; explication: string } }

const trouves = ref<string[]>([])
const leurresTouches = ref<string[]>([])
const revele = ref(false)
const restant = ref(DUREE)
const { message, annoncer } = useAnnonce()

/** Le message découpé : texte simple et passages touchables (pièges et leurres, au même style). */
const morceaux = computed<Morceau[]>(() => {
  const passages = [
    ...props.config.pieges.map((p) => ({ ...p, piege: true })),
    ...props.config.leurres.map((p) => ({ ...p, piege: false })),
  ]
    .map((p) => ({ ...p, debut: props.config.texte.indexOf(p.passage) }))
    .sort((a, b) => a.debut - b.debut)
  const resultat: Morceau[] = []
  let curseur = 0
  for (const p of passages) {
    if (p.debut > curseur) resultat.push({ texte: props.config.texte.slice(curseur, p.debut) })
    resultat.push({ texte: p.passage, passage: { id: p.id, piege: p.piege, explication: p.explication } })
    curseur = p.debut + p.passage.length
  }
  if (curseur < props.config.texte.length) resultat.push({ texte: props.config.texte.slice(curseur) })
  return resultat
})
const total = computed(() => props.config.pieges.length)
const fini = computed(() => revele.value || trouves.value.length === total.value)
const etoiles = computed(() => (leurresTouches.value.length === 0 && !revele.value ? 3 : leurresTouches.value.length <= 2 ? 2 : 1))
const expliques = computed(() => props.config.pieges.filter((p) => trouves.value.includes(p.id) || revele.value))
/** Une pastille par piège, dans l’ordre où ils sont trouvés ; ceux révélés par la solution restent à revoir. */
const etats = computed<EtatPastille[]>(() =>
  props.config.pieges.map((_, i) => (i < trouves.value.length ? 'bon' : revele.value ? 'rate' : null)),
)
const initiale = computed(() => (props.config.de.match(/\p{L}/u)?.[0] ?? '#').toUpperCase())

let minuteur: ReturnType<typeof setInterval> | undefined
if (props.chrono) {
  minuteur = setInterval(() => {
    restant.value -= 1
    if (restant.value <= 0) reveler()
  }, 1000)
}
onUnmounted(() => clearInterval(minuteur))

const marque = (id: string) => trouves.value.includes(id) || leurresTouches.value.includes(id) || (revele.value && props.config.pieges.some((p) => p.id === id))

function toucher(p: NonNullable<Morceau['passage']>) {
  if (fini.value || trouves.value.includes(p.id) || leurresTouches.value.includes(p.id)) return
  if (p.piege) {
    trouves.value.push(p.id)
    void annoncer(`Piège trouvé : ${p.explication}`)
    if (trouves.value.length === total.value) clearInterval(minuteur)
  } else {
    leurresTouches.value.push(p.id)
    void annoncer(`Rien de louche ici. ${p.explication}`)
  }
}
function reveler() {
  clearInterval(minuteur)
  revele.value = true
  void annoncer('Voici tous les pièges.')
}
function terminer() {
  emit('termine', { reussites: trouves.value.length, erreurs: leurresTouches.value.length + (total.value - trouves.value.length) })
}
</script>

<template>
  <div class="jeu chasse">
    <article class="message-chasse jeu-principal">
      <header class="entete">
        <span class="avatar" aria-hidden="true">{{ initiale }}</span>
        <span class="qui"><strong>{{ config.de }}</strong><span class="appli">{{ config.appNom }} · à toi</span></span>
      </header>
      <p class="corps">
        <template v-for="(m, i) in morceaux" :key="i">
          <button
            v-if="m.passage"
            type="button"
            class="passage"
            :class="{ piege: marque(m.passage.id) && m.passage.piege, leurre: leurresTouches.includes(m.passage.id) }"
            :aria-pressed="marque(m.passage.id)"
            @click="toucher(m.passage)"
          >{{ m.texte }}</button><template v-else>{{ m.texte }}</template>
        </template>
      </p>
    </article>

    <div class="jeu-panneau">
    <p class="jeu-consigne">{{ config.consigne }}</p>
    <div class="jeu-statut">
      <ProgressionJeu :etats="etats" :courant="trouves.length" :libelle="`Pièges trouvés : ${trouves.length} sur ${total}`" />
      <span v-if="chrono && !fini" class="jeu-statut-extra" role="timer" aria-live="off"><Timer aria-hidden="true" class="icone-texte" /> {{ restant }} s</span>
    </div>

    <p role="status" class="jeu-annonce" :class="{ 'encadre encadre-info': message }">{{ message }}</p>

    <div v-if="fini" class="jeu-retour encadre encadre-bon">
      <p v-if="!revele" class="etoiles" :aria-label="`${etoiles} étoiles sur 3`">
        <Star v-for="n in 3" :key="n" aria-hidden="true" class="etoile" :class="{ pleine: n <= etoiles }" />
      </p>
      <p class="jeu-retour-titre">{{ revele ? 'Les pièges de ce message' : 'Tous les pièges sont trouvés' }}</p>
      <ul class="explications">
        <li v-for="p in expliques" :key="p.id"><strong>« {{ p.passage }} »</strong> : {{ p.explication }}</li>
      </ul>
    </div>
    <div class="jeu-actions">
      <button v-if="!fini" type="button" class="btn" @click="reveler">Voir la solution</button>
      <button v-else type="button" class="btn btn-primaire" @click="terminer">Terminer le mini-jeu</button>
    </div>
    </div>
  </div>
</template>

<style scoped>
.message-chasse { background: var(--surface); border: 1px solid var(--bord); border-radius: var(--rayon-carte); box-shadow: var(--ombre-carte); overflow: hidden; }
.entete { display: flex; align-items: center; gap: 0.75rem; padding: 1rem 1.25rem; border-bottom: 1px solid var(--bord); background: var(--surface-2); }
.avatar { display: grid; place-items: center; flex: none; width: 2.5rem; height: 2.5rem; border-radius: 50%; background: var(--surface); border: 1px solid var(--bord); font-weight: 600; }
.qui { display: grid; line-height: 1.3; }
.qui strong { font-weight: 600; }
.appli { font-size: 0.8125rem; color: var(--texte-doux); }
.corps { margin: 0; padding: 1.25rem; font-size: 1.0625rem; line-height: 2; }
.passage {
  font: inherit; color: inherit; background: none; padding: 0 0.125rem; min-height: 0; cursor: pointer;
  border: none; border-bottom: 2px dotted var(--texte-doux); border-radius: 4px;
  transition: background-color var(--duree) var(--courbe), border-color var(--duree) var(--courbe);
}
@media (hover: hover) { .passage:hover { background: var(--surface-2); } }
.passage:focus-visible { outline: 3px solid var(--focus); }
/* Un piège trouvé est surligné, comme au feutre. */
.passage.piege { background: var(--aide-fond); border-bottom: 3px solid var(--aide); font-weight: 600; }
.passage.leurre { border-bottom: 1px solid var(--bord); color: var(--texte-doux); }
.etoiles { display: flex; gap: 0.25rem; }
.etoile { width: 1.75rem; height: 1.75rem; color: var(--bord-fort); }
.etoile.pleine { color: var(--or); fill: var(--or); }
.explications { margin: 0.25rem 0 0; padding-left: 1.25rem; }
</style>
