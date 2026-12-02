<script setup lang="ts">
import { CircleCheck, Flag, Inbox, MailOpen, Trash2, TriangleAlert, Wrench } from '@lucide/vue'
import { computed, nextTick, onUnmounted, ref } from 'vue'
import type { RushAction, RushConfig } from '@/content/schema'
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
      void annoncer('Oups, ce message était un piège.')
      void nextTick(() => zoneReparation.value?.focus())
    } else void annoncer(`Ce message était sans danger. ${m.explication}`)
  }
  remplir()
}
function reparer() {
  const t = traites.value.find((x) => x.message.id === aReparer.value?.id)
  if (t) t.repare = true
  reussites.value += 1
  void annoncer(`Réparé ! ${aReparer.value?.explication ?? ''}`)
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
  <div class="rush">
    <p class="consigne">{{ config.consigne }}</p>
    <p class="compteurs">
      <span class="badge"><Inbox aria-hidden="true" class="icone-texte" /> Traités : {{ traites.length }} sur {{ config.messages.length }}</span>
      <span v-if="boite.length > 1" class="badge badge-aide">{{ boite.length }} messages en attente</span>
    </p>

    <div v-if="aReparer" ref="zoneReparation" class="reparation encadre encadre-aide" tabindex="-1">
      <p><TriangleAlert aria-hidden="true" class="icone-texte" /> <strong>Tu as ouvert le message de {{ aReparer.de }}.</strong> Ça se répare !</p>
      <button type="button" class="btn btn-primaire" @click="reparer">
        <Wrench aria-hidden="true" class="icone-texte" /> Réparer : {{ aReparer.reparation }}
      </button>
    </div>

    <ul v-if="!fini" class="boite" aria-label="Boîte de réception">
      <li v-for="m in boite" :key="m.id" class="courrier carte" :class="{ grise: aReparer }">
        <p class="de"><strong>{{ m.de }}</strong></p>
        <p class="texte">{{ m.texte }}</p>
        <div class="gestes" role="group" :aria-label="`Message de ${m.de}`">
          <button v-for="a in ACTIONS" :key="a.id" type="button" class="btn geste" :disabled="aReparer !== null" @click="traiter(m, a.id)">
            <component :is="a.icone" aria-hidden="true" class="icone-texte" /> {{ a.libelle }}
          </button>
        </div>
      </li>
    </ul>

    <p role="status" class="annonce" :class="{ 'encadre encadre-info': annonce && !fini }">{{ fini ? '' : annonce }}</p>

    <div v-if="fini" class="bilan">
      <p class="encadre encadre-bon"><CircleCheck aria-hidden="true" class="icone-texte" /> <strong>Boîte vidée !</strong></p>
      <ul class="recap">
        <li v-for="t in traites" :key="t.message.id" class="encadre" :class="t.juste ? 'encadre-bon' : t.repare ? 'encadre-aide' : 'encadre-doux'">
          <p><strong>{{ t.message.de }}</strong> : {{ t.juste ? 'bien traité' : t.repare ? 'ouvert, puis réparé' : 'à revoir' }}</p>
          <p>{{ t.message.explication }}</p>
        </li>
      </ul>
      <button ref="terminerEl" type="button" class="btn btn-primaire" @click="emit('termine', { reussites, erreurs })">Terminer le mini-jeu</button>
    </div>
  </div>
</template>

<style scoped>
.consigne { color: var(--texte-doux); }
.compteurs { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.boite, .recap { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 0.6rem; }
.courrier { animation: arrivee 0.35s ease-out; }
.courrier.grise { opacity: 0.6; }
.courrier p { margin: 0.2rem 0; }
.de { font-size: 0.95em; }
.gestes { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-top: 0.6rem; }
.geste { flex: 1 1 7rem; }
.reparation { margin: 1rem 0; }
.reparation:focus-visible { outline: 3px solid var(--focus); }
.annonce:empty { display: none; }
.recap p { margin: 0.2rem 0; }
@keyframes arrivee { from { transform: translateY(-12px); opacity: 0; } to { transform: none; opacity: 1; } }
</style>
