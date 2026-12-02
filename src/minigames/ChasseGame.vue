<script setup lang="ts">
import { Search, Star, Timer } from '@lucide/vue'
import { computed, onUnmounted, ref } from 'vue'
import type { ChasseConfig } from '@/content/schema'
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
const expliques = computed(() =>
  props.config.pieges.filter((p) => trouves.value.includes(p.id) || revele.value),
)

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
  <div class="chasse">
    <p class="consigne">{{ config.consigne }}</p>
    <p class="compteurs">
      <span class="badge"><Search aria-hidden="true" class="icone-texte" /> Pièges trouvés : {{ trouves.length }} sur {{ total }}</span>
      <span v-if="chrono && !fini" class="badge badge-aide" role="timer" aria-live="off"><Timer aria-hidden="true" class="icone-texte" /> {{ restant }} s</span>
    </p>
    <div class="message-chasse carte">
      <p class="entete"><strong>{{ config.de }}</strong> <span class="appli">{{ config.appNom }}</span></p>
      <p class="bulle">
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
    </div>
    <p role="status" class="annonce" :class="{ 'encadre encadre-info': message }">{{ message }}</p>
    <div v-if="fini" class="bilan encadre encadre-bon">
      <p v-if="!revele" class="etoiles" :aria-label="`${etoiles} étoiles sur 3`">
        <Star v-for="n in 3" :key="n" aria-hidden="true" class="etoile" :class="{ pleine: n <= etoiles }" />
      </p>
      <p><strong>{{ revele ? 'Les pièges de ce message :' : 'Tous les pièges sont trouvés !' }}</strong></p>
      <ul>
        <li v-for="p in expliques" :key="p.id"><strong>« {{ p.passage }} »</strong> : {{ p.explication }}</li>
      </ul>
    </div>
    <div class="actions">
      <button v-if="!fini" type="button" class="btn" @click="reveler">Voir la solution</button>
      <button v-else type="button" class="btn btn-primaire" @click="terminer">Terminer le mini-jeu</button>
    </div>
  </div>
</template>

<style scoped>
.consigne { color: var(--texte-doux); }
.compteurs { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.message-chasse { margin: 1rem 0; }
.entete { margin: 0 0 0.6rem; display: flex; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; }
.appli { color: var(--texte-doux); font-size: 0.9em; }
.bulle { font-size: 1.1em; line-height: 1.9; margin: 0; }
.passage {
  font: inherit; color: inherit; background: none; padding: 0 0.1em; min-height: 0; cursor: pointer;
  border: none; border-bottom: 2px dotted var(--texte-doux); border-radius: 3px;
}
.passage:hover { background: var(--surface-2); }
.passage:focus-visible { outline: 3px solid var(--focus); }
.passage.piege { background: var(--aide-fond); border-bottom: 3px solid var(--aide); font-weight: 700; }
.passage.leurre { border-bottom-style: solid; border-bottom-color: var(--bord); color: var(--texte-doux); }
.annonce:empty { display: none; }
.etoiles { display: flex; gap: 0.25rem; margin: 0; }
.etoile { width: 2rem; height: 2rem; color: var(--bord-fort); }
.etoile.pleine { color: var(--or); fill: var(--or); }
</style>
