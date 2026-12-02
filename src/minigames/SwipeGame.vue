<script setup lang="ts">
import { ArrowLeft, ArrowRight, CircleCheck, Flame, Timer } from '@lucide/vue'
import { computed, nextTick, onUnmounted, ref } from 'vue'
import type { SwipeConfig } from '@/content/schema'
import ProgressionJeu, { type EtatPastille } from './ProgressionJeu.vue'
import { insecables } from './typo'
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
const etats = ref<EtatPastille[]>(props.config.cartes.map(() => null))
const fini = ref(false)
const decalage = ref(0)
const restant = ref(DUREE)
const carteEl = ref<HTMLElement | null>(null)
const terminerEl = ref<HTMLElement | null>(null)
const { message, annoncer } = useAnnonce()

const carte = computed(() => props.config.cartes[index.value]!)
const libelle = (c: Cote) => (c === 'gauche' ? props.config.gauche : props.config.droite)
const reussites = computed(() => props.config.cartes.length - ratees.value.length)
const restantes = computed(() => props.config.cartes.length - index.value - 1)
/** Le tampon apparaît à mesure que la carte s’éloigne du centre. */
const tampon = computed(() => Math.min(1, Math.abs(decalage.value) / SEUIL))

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
    etats.value[index.value] = 'bon'
    void annoncer(serie.value >= 3 ? `Bien vu. Série de ${serie.value}.` : 'Bien vu.')
  } else {
    serie.value = 0
    ratees.value.push({ ...c })
    etats.value[index.value] = 'rate'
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
  <div class="jeu swipe">
    <template v-if="!fini">
      <div class="jeu-scene jeu-principal">
        <div class="cotes" aria-hidden="true">
          <span><ArrowLeft class="icone-texte" /> {{ config.gauche }}</span>
          <span>{{ config.droite }} <ArrowRight class="icone-texte" /></span>
        </div>
        <div class="pile" :data-restantes="Math.min(restantes, 2)">
          <blockquote
            :key="carte.id"
            ref="carteEl"
            class="carte-swipe jeu-entre"
            tabindex="-1"
            aria-describedby="aide-swipe"
            :style="{ transform: `translateX(${decalage}px) rotate(${decalage / 18}deg)` }"
            :class="{ glisse: decalage !== 0 }"
            @pointerdown="poser"
            @pointermove="bouger"
            @pointerup="lever"
            @pointercancel="lever"
            @keydown="clavier"
          >
            <span class="tampon gauche" aria-hidden="true" :style="{ opacity: decalage < 0 ? tampon : 0 }">{{ config.gauche }}</span>
            <span class="tampon droite" aria-hidden="true" :style="{ opacity: decalage > 0 ? tampon : 0 }">{{ config.droite }}</span>
            {{ insecables(carte.texte) }}
          </blockquote>
        </div>
        <p id="aide-swipe" class="visually-hidden">Flèche gauche : {{ config.gauche }}. Flèche droite : {{ config.droite }}.</p>
      </div>
    </template>
    <div class="jeu-panneau">
    <p class="jeu-consigne">{{ config.consigne }}</p>
    <div class="jeu-statut">
      <ProgressionJeu :etats="etats" :courant="index" :libelle="`Carte ${fini ? config.cartes.length : index + 1} sur ${config.cartes.length}`" />
      <span v-if="serie >= 2 || (chrono && !fini)" class="jeu-statut-extra">
        <span v-if="serie >= 2"><Flame aria-hidden="true" class="icone-texte" /> Série : {{ serie }}</span>
        <span v-if="chrono && !fini" role="timer" aria-live="off"><Timer aria-hidden="true" class="icone-texte" /> {{ restant }} s</span>
      </span>
    </div>

    <template v-if="!fini">
      <div class="jeu-duo">
        <button type="button" class="btn" @click="envoyer('gauche')"><ArrowLeft aria-hidden="true" class="icone-texte" /> {{ config.gauche }}</button>
        <button type="button" class="btn" @click="envoyer('droite')">{{ config.droite }} <ArrowRight aria-hidden="true" class="icone-texte" /></button>
      </div>
    </template>

    <p role="status" class="jeu-annonce" :class="{ 'encadre encadre-info': message && !fini }">{{ fini ? '' : message }}</p>

    <template v-if="fini">
      <div class="jeu-retour encadre encadre-bon">
        <p class="jeu-retour-titre"><CircleCheck aria-hidden="true" class="icone-texte" /> {{ reussites }} cartes bien envoyées sur {{ config.cartes.length }}</p>
        <p v-if="meilleure >= 3">Meilleure série : {{ meilleure }}</p>
      </div>
      <section v-if="ratees.length" class="a-revoir" aria-labelledby="titre-a-revoir">
        <h3 id="titre-a-revoir">Les cartes à revoir</h3>
        <ul class="jeu-liste">
          <li v-for="r in ratees" :key="r.id" class="revoir">
            <p class="revoir-texte">{{ r.texte }}</p>
            <p><strong>{{ libelle(r.cote) }}</strong> : {{ r.explication }}</p>
          </li>
        </ul>
      </section>
      <div class="jeu-actions">
        <button ref="terminerEl" type="button" class="btn btn-primaire" @click="emit('termine', { reussites, erreurs: ratees.length })">
          Terminer le mini-jeu
        </button>
      </div>
    </template>
    </div>
  </div>
</template>

<style scoped>
.jeu-scene { overflow: hidden; }
.cotes { display: flex; justify-content: space-between; width: 100%; max-width: 26rem; font-size: 0.875rem; font-weight: 600; color: var(--texte-doux); }
.cotes span { display: inline-flex; align-items: center; gap: 0.25rem; }
/* La pile : deux cartes en attente derrière celle qu’on joue, tant qu’il en reste. */
.pile { position: relative; width: 100%; max-width: 22rem; padding-bottom: 1rem; }
.pile::before, .pile::after {
  content: ''; position: absolute; left: 0; right: 0; top: 0; bottom: 1rem;
  background: var(--surface); border: 1px solid var(--bord); border-radius: var(--rayon-carte);
}
.pile::before { transform: translateY(1rem) scale(0.9); opacity: 0.55; }
.pile::after { transform: translateY(0.5rem) scale(0.95); opacity: 0.8; }
.pile[data-restantes='1']::before, .pile[data-restantes='0']::before, .pile[data-restantes='0']::after { display: none; }
.carte-swipe {
  position: relative; z-index: 1; display: grid; place-items: center; min-height: 11rem; margin: 0; padding: 2.5rem 1.5rem 1.5rem;
  font-family: var(--police-titres); font-size: 1.25rem; font-weight: 600; line-height: 1.35; text-align: center; text-wrap: balance;
  background: var(--surface); color: var(--texte); border: 1px solid var(--bord-fort); border-radius: var(--rayon-carte);
  box-shadow: var(--ombre-flottante); touch-action: pan-y; user-select: none; cursor: grab;
  transition: transform var(--duree-entree) var(--courbe);
}
.carte-swipe.glisse { transition: none; cursor: grabbing; }
.carte-swipe:focus-visible { outline: 3px solid var(--focus); outline-offset: 4px; }
.tampon {
  position: absolute; top: 0.75rem; padding: 0.25rem 0.5rem; border: 2px solid currentColor; border-radius: 8px;
  font-family: var(--police-texte); font-size: 0.875rem; font-weight: 600; pointer-events: none;
}
.tampon.gauche { left: 0.75rem; color: var(--risque); transform: rotate(-8deg); }
.tampon.droite { right: 0.75rem; color: var(--bon); transform: rotate(8deg); }
.a-revoir h3 { margin: 0 0 0.5rem; font-size: 1rem; }
.revoir { padding: 0.75rem 1rem; border: 1px solid var(--bord); border-radius: var(--rayon); background: var(--surface); }
.revoir p { margin: 0; }
.revoir-texte { font-weight: 600; margin-bottom: 0.25rem !important; }
</style>
