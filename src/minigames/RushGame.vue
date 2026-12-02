<script setup lang="ts">
import { CircleCheck, Flag, Inbox, MailOpen, Trash2, TriangleAlert, Wrench } from '@lucide/vue'
import { computed, nextTick, onUnmounted, ref } from 'vue'
import type { RushAction, RushConfig } from '@/content/schema'
import ProgressionJeu, { type EtatPastille } from './ProgressionJeu.vue'
import { useAnnonce, type ResultatMinijeu } from './useAnnonce'

type Message = RushConfig['messages'][number]

const props = defineProps<{ config: RushConfig; chrono: boolean }>()
const emit = defineEmits<{ termine: [resultat: ResultatMinijeu] }>()

/** Avec le chrono, un nouveau message arrive toutes les 5 secondes, même si la boîte n’est pas vide. */
const CADENCE = 5000
const ACTIONS: { id: RushAction; libelle: string; icone: typeof Flag }[] = [
  { id: 'ouvrir', libelle: 'Ouvrir', icone: MailOpen },
  { id: 'supprimer', libelle: 'Supprimer', icone: Trash2 },
  { id: 'signaler', libelle: 'Signaler', icone: Flag },
]

const arrives = ref(Math.min(2, props.config.messages.length))
const traites = ref<{ message: Message; action: RushAction; juste: boolean; repare: boolean }[]>([])
const aReparer = ref<Message | null>(null)
const reussites = ref(0)
const erreurs = ref(0)
const zoneReparation = ref<HTMLElement | null>(null)
const terminerEl = ref<HTMLElement | null>(null)
const { message: annonce, annoncer } = useAnnonce()

const boite = computed(() =>
  props.config.messages.slice(0, arrives.value).filter((m) => !traites.value.some((t) => t.message.id === m.id)),
)
const fini = computed(() => traites.value.length === props.config.messages.length && !aReparer.value)
/** Une pastille par message, dans l’ordre où ils ont été traités. */
const etats = computed<EtatPastille[]>(() =>
  props.config.messages.map((_, i) => {
    const t = traites.value[i]
    if (!t) return null
    return t.juste ? 'bon' : t.repare ? 'repare' : 'rate'
  }),
)
const initiale = (de: string) => (de.match(/\p{L}/u)?.[0] ?? '#').toUpperCase()

let minuteur: ReturnType<typeof setInterval> | undefined
function demarrer() {
  clearInterval(minuteur)
  if (!props.chrono) return
  minuteur = setInterval(() => {
    if (arrives.value < props.config.messages.length) {
      arrives.value += 1
      void annoncer('Nouveau message.')
    } else clearInterval(minuteur)
  }, CADENCE)
}
demarrer()
onUnmounted(() => clearInterval(minuteur))

/** Ce qui compte : ouvrir ce qui est sûr, ne pas ouvrir le reste (supprimer ou signaler, les deux protègent). */
function traiter(m: Message, action: RushAction) {
  if (aReparer.value) return
  const juste = (action === 'ouvrir') === (m.bonne === 'ouvrir')
  traites.value.push({ message: m, action, juste, repare: false })
  if (juste) {
    reussites.value += 1
    void annoncer(`Bien joué. ${m.explication}`)
  } else {
    erreurs.value += 1
    if (action === 'ouvrir') {
      // Pause pendant la réparation : on ne laisse pas la boîte déborder.
      clearInterval(minuteur)
      aReparer.value = m
      void annoncer('Ce message était un piège.')
      void nextTick(() => zoneReparation.value?.focus())
    } else void annoncer(`Ce message était sans danger. ${m.explication}`)
  }
  remplir()
}
function reparer() {
  const t = traites.value.find((x) => x.message.id === aReparer.value?.id)
  if (t) t.repare = true
  reussites.value += 1
  void annoncer(`Réparé. ${aReparer.value?.explication ?? ''}`)
  aReparer.value = null
  demarrer()
  remplir()
}
/** La boîte garde toujours deux messages en attente tant qu’il en reste ; le chrono en ajoute par-dessus. */
function remplir() {
  while (boite.value.length < 2 && arrives.value < props.config.messages.length) arrives.value += 1
  if (fini.value) {
    clearInterval(minuteur)
    void nextTick(() => terminerEl.value?.focus())
  }
}
</script>

<template>
  <div class="jeu rush">
    <section v-if="!fini" class="boite jeu-principal" aria-label="Boîte de réception">
      <header class="boite-entete" aria-hidden="true"><Inbox class="icone-texte" /> Boîte de réception</header>
      <ul class="courriers">
        <li v-for="m in boite" :key="m.id" class="courrier jeu-entre" :class="{ grise: aReparer }">
          <span class="avatar" aria-hidden="true">{{ initiale(m.de) }}</span>
          <div class="contenu">
            <p class="de">{{ m.de }}</p>
            <p class="texte">{{ m.texte }}</p>
          </div>
          <div class="gestes" role="group" :aria-label="`Message de ${m.de}`">
            <button v-for="a in ACTIONS" :key="a.id" type="button" class="btn geste" :disabled="aReparer !== null" @click="traiter(m, a.id)">
              <component :is="a.icone" aria-hidden="true" class="icone-texte" /> {{ a.libelle }}
            </button>
          </div>
        </li>
      </ul>
    </section>

    <div class="jeu-panneau">
    <p class="jeu-consigne">{{ config.consigne }}</p>
    <div class="jeu-statut">
      <ProgressionJeu :etats="etats" :courant="traites.length" :libelle="`Traités : ${traites.length} sur ${config.messages.length}`" />
      <span v-if="!fini && boite.length > 1" class="jeu-statut-extra"><Inbox aria-hidden="true" class="icone-texte" /> {{ boite.length }} en attente</span>
    </div>

    <div v-if="aReparer" ref="zoneReparation" class="jeu-retour encadre encadre-aide" tabindex="-1">
      <p class="jeu-retour-titre"><TriangleAlert aria-hidden="true" class="icone-texte" /> Tu as ouvert le message de {{ aReparer.de }}. Ça se répare.</p>
      <div class="jeu-actions">
        <button type="button" class="btn btn-primaire" @click="reparer"><Wrench aria-hidden="true" class="icone-texte" /> Réparer : {{ aReparer.reparation }}</button>
      </div>
    </div>

    <p role="status" class="jeu-annonce" :class="{ 'encadre encadre-info': annonce && !fini }">{{ fini ? '' : annonce }}</p>

    <template v-if="fini">
      <div class="jeu-retour encadre encadre-bon">
        <p class="jeu-retour-titre"><CircleCheck aria-hidden="true" class="icone-texte" /> Boîte vidée</p>
      </div>
      <ul class="jeu-liste">
        <li v-for="t in traites" :key="t.message.id" class="bilan-ligne" :data-etat="t.juste ? 'bon' : t.repare ? 'repare' : 'rate'">
          <p><strong>{{ t.message.de }}</strong> · {{ t.juste ? 'bien traité' : t.repare ? 'ouvert, puis réparé' : 'à revoir' }}</p>
          <p>{{ t.message.explication }}</p>
        </li>
      </ul>
      <div class="jeu-actions">
        <button ref="terminerEl" type="button" class="btn btn-primaire" @click="emit('termine', { reussites, erreurs })">Terminer le mini-jeu</button>
      </div>
    </template>
    </div>
  </div>
</template>

<style scoped>
.boite { border: 1px solid var(--bord); border-radius: var(--rayon-carte); background: var(--surface); overflow: hidden; }
.boite-entete {
  display: flex; align-items: center; gap: 0.5rem; padding: 0.75rem 1rem;
  font-size: 0.875rem; font-weight: 600; color: var(--texte-doux); background: var(--surface-2); border-bottom: 1px solid var(--bord);
}
.courriers { list-style: none; margin: 0; padding: 0; }
.courrier { display: grid; grid-template-columns: auto 1fr; gap: 0.75rem; padding: 1rem; }
.courrier + .courrier { border-top: 1px solid var(--bord); }
.courrier.grise { opacity: 0.6; }
.avatar {
  display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 50%;
  background: var(--surface-2); border: 1px solid var(--bord); font-weight: 600;
}
.contenu { display: grid; gap: 0.25rem; min-width: 0; }
.contenu p { margin: 0; }
.de { font-weight: 600; }
.texte { color: var(--texte-doux); overflow-wrap: anywhere; }
.gestes { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; }
/* Icône au-dessus du libellé : les trois gestes tiennent sur une ligne, même sur un petit téléphone. */
.geste { flex-direction: column; gap: 0.25rem; min-height: 52px; padding: 0.5rem 0.25rem; font-size: 0.8125rem; box-shadow: none; }
.bilan-ligne { padding: 0.75rem 1rem; border: 1px solid var(--bord); border-left: 4px solid var(--bord-fort); border-radius: var(--rayon); background: var(--surface); }
.bilan-ligne[data-etat='bon'] { border-left-color: var(--bon); }
.bilan-ligne[data-etat='repare'] { border-left-color: var(--aide); }
.bilan-ligne p { margin: 0; }
.bilan-ligne p + p { margin-top: 0.25rem; color: var(--texte-doux); }
</style>
