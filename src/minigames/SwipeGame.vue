<script setup lang="ts">
import { ArrowLeft, ArrowRight, CircleCheck, CircleX, Flame, Timer } from '@lucide/vue'
import { computed, nextTick, onUnmounted, ref } from 'vue'
import type { SwipeConfig } from '@/content/schema'
import { useAnnonce, type ResultatMinijeu } from './useAnnonce'

type Cote = SwipeConfig['cartes'][number]['cote']

const props = defineProps<{ config: SwipeConfig; chrono: boolean }>()
const emit = defineEmits<{ termine: [resultat: ResultatMinijeu] }>()

const DUREE = 8
const SEUIL = 80

const index = ref(0)
const serie = ref(0)
const meilleure = ref(0)
const ratees = ref<{ id: string; texte: string; cote: Cote; explication: string }[]>([])
const fini = ref(false)
const decalage = ref(0)
const restant = ref(DUREE)
const carteEl = ref<HTMLElement | null>(null)
const terminerEl = ref<HTMLElement | null>(null)
const { message, annoncer } = useAnnonce()

const carte = computed(() => props.config.cartes[index.value]!)
const libelle = (c: Cote) => (c === 'gauche' ? props.config.gauche : props.config.droite)
const reussites = computed(() => props.config.cartes.length - ratees.value.length)

let minuteur: ReturnType<typeof setInterval> | undefined
function demarrerChrono() {
  clearInterval(minuteur)
  if (!props.chrono || fini.value) return
  restant.value = DUREE
  minuteur = setInterval(() => {
    restant.value -= 1
    if (restant.value <= 0) envoyer(null)
  }, 1000)
}
demarrerChrono()
onUnmounted(() => clearInterval(minuteur))

/** `null` : le temps est écoulé, la carte compte comme ratée. */
function envoyer(cote: Cote | null) {
  if (fini.value) return
  const c = carte.value
  decalage.value = 0
  if (cote === c.cote) {
    serie.value += 1
    meilleure.value = Math.max(meilleure.value, serie.value)
    void annoncer(serie.value >= 3 ? `Bien vu ! Série de ${serie.value}.` : 'Bien vu !')
  } else {
    serie.value = 0
    ratees.value.push({ ...c })
    void annoncer(`${cote === null ? 'Temps écoulé' : 'Raté'} pour « ${c.texte} » : c’était « ${libelle(c.cote)} ». ${c.explication}`)
  }
  if (index.value === props.config.cartes.length - 1) {
    clearInterval(minuteur)
    fini.value = true
    void nextTick(() => terminerEl.value?.focus())
    return
  }
  index.value += 1
  demarrerChrono()
  void nextTick(() => carteEl.value?.focus())
}

// Glisser la carte au doigt ou à la souris ; les boutons et les flèches du clavier font la même chose.
let depart: number | null = null
function poser(e: PointerEvent) {
  depart = e.clientX
  ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
}
function bouger(e: PointerEvent) {
  if (depart !== null) decalage.value = e.clientX - depart
}
function lever() {
  if (depart === null) return
  depart = null
  if (decalage.value <= -SEUIL) envoyer('gauche')
  else if (decalage.value >= SEUIL) envoyer('droite')
  else decalage.value = 0
}
function clavier(e: KeyboardEvent) {
  if (e.key === 'ArrowLeft') envoyer('gauche')
  else if (e.key === 'ArrowRight') envoyer('droite')
  else return
  e.preventDefault()
}
</script>

<template>
  <div class="swipe">
    <p class="consigne">{{ config.consigne }}</p>
    <p class="compteurs">
      <span class="badge">Carte {{ fini ? config.cartes.length : index + 1 }} sur {{ config.cartes.length }}</span>
      <span v-if="serie >= 2" class="badge badge-bon"><Flame aria-hidden="true" class="icone-texte" /> Série : {{ serie }}</span>
      <span v-if="chrono && !fini" class="badge badge-aide" role="timer" aria-live="off"><Timer aria-hidden="true" class="icone-texte" /> {{ restant }} s</span>
    </p>

    <template v-if="!fini">
      <div class="zone-swipe">
        <span class="cible gauche" aria-hidden="true"><ArrowLeft class="icone-texte" /> {{ config.gauche }}</span>
        <span class="cible droite" aria-hidden="true">{{ config.droite }} <ArrowRight class="icone-texte" /></span>
        <!-- Pas de role=application : les flèches sont un raccourci, les boutons restent le chemin principal. -->
        <blockquote
          :key="carte.id"
          ref="carteEl"
          class="carte carte-swipe"
          tabindex="-1"
          :aria-describedby="`aide-swipe`"
          :style="{ transform: `translateX(${decalage}px) rotate(${decalage / 20}deg)` }"
          :class="{ penche: Math.abs(decalage) > 10 }"
          @pointerdown="poser"
          @pointermove="bouger"
          @pointerup="lever"
          @pointercancel="lever"
          @keydown="clavier"
        >
          {{ carte.texte }}
        </blockquote>
        <p id="aide-swipe" class="visually-hidden">Flèche gauche : {{ config.gauche }}. Flèche droite : {{ config.droite }}.</p>
      </div>
      <div class="boutons-swipe">
        <button type="button" class="btn" @click="envoyer('gauche')"><ArrowLeft aria-hidden="true" class="icone-texte" /> {{ config.gauche }}</button>
        <button type="button" class="btn" @click="envoyer('droite')">{{ config.droite }} <ArrowRight aria-hidden="true" class="icone-texte" /></button>
      </div>
    </template>

    <p role="status" class="annonce" :class="{ 'encadre encadre-info': message && !fini }">{{ fini ? '' : message }}</p>

    <div v-if="fini" class="bilan">
      <p class="encadre encadre-bon">
        <CircleCheck aria-hidden="true" class="icone-texte" />
        <strong>{{ reussites }} cartes bien envoyées sur {{ config.cartes.length }}</strong>
        <template v-if="meilleure >= 3"> · meilleure série : {{ meilleure }}</template>
      </p>
      <template v-if="ratees.length">
        <h3>Les cartes à revoir</h3>
        <ul class="ratees">
          <li v-for="r in ratees" :key="r.id" class="encadre encadre-doux">
            <p><CircleX aria-hidden="true" class="icone-texte" /> {{ r.texte }}</p>
            <p><strong>{{ libelle(r.cote) }}</strong> : {{ r.explication }}</p>
          </li>
        </ul>
      </template>
      <button ref="terminerEl" type="button" class="btn btn-primaire" @click="emit('termine', { reussites, erreurs: ratees.length })">
        Terminer le mini-jeu
      </button>
    </div>
  </div>
</template>

<style scoped>
.consigne { color: var(--texte-doux); }
.compteurs { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.zone-swipe { position: relative; padding: 2.4rem 0 0.5rem; margin: 0.5rem 0; overflow: hidden; }
.cible { position: absolute; top: 0.4rem; font-weight: 700; color: var(--texte-doux); display: flex; align-items: center; gap: 0.25rem; }
.cible.gauche { left: 0; }
.cible.droite { right: 0; }
.carte-swipe {
  margin: 0 auto; max-width: 26rem; min-height: 8rem; display: flex; align-items: center; justify-content: center;
  text-align: center; font-size: 1.2em; font-weight: 600; touch-action: pan-y; user-select: none; cursor: grab;
  border-top: 8px solid var(--primaire); transition: transform 0.2s ease;
}
.carte-swipe.penche { transition: none; }
.carte-swipe:focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }
.boutons-swipe { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; margin: 1rem 0; }
.boutons-swipe .btn { min-height: 56px; }
.annonce:empty { display: none; }
.ratees { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 0.5rem; }
.ratees p { margin: 0.2rem 0; }
</style>
