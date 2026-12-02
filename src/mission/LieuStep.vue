<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Leviers, Lieu } from '@/content/schema'
import type { LieuResultat, PhaseScenario, RunEvent } from '@/engine/mission-runner'
import { propsRecuperation, RECUPERATIONS } from '@/recovery/registry'
import type { ContexteSensible } from '@/recovery/textes'
import type { Mode } from '@/store/progress'
import { focusAuChangement, focusAuMontage } from '@/ui/focus'
import Hulotte from '@/ui/Hulotte.vue'
import LireAVoixHaute from '@/ui/LireAVoixHaute.vue'
import { useTexte } from '@/ui/useTexte'
import ChoixList from './ChoixList.vue'
import DecorScene from './DecorScene.vue'
import PourquoiForm from './PourquoiForm.vue'
import ReactionPanel from './ReactionPanel.vue'
import { PASSER } from './textesSensibles'

const props = defineProps<{
  lieu: Lieu
  phase: PhaseScenario
  resultat?: LieuResultat
  mode: Mode
  sensible: boolean
  leviers: Leviers
  /** Thème sensible de la mission : adapte les textes des gestes de récupération. */
  contexte?: ContexteSensible
  /** Le choix fait ouvre la route de réparation (réaction « Tu avances quand même »). */
  versReparation?: boolean
}>()
const emit = defineEmits<{ evenement: [evenement: RunEvent] }>()
const t = useTexte()

const TITRES: Record<Exclude<PhaseScenario, 'situation'>, string> = {
  pourquoi: 'Qu’est-ce qui t’a donné envie de le faire ?',
  consequence: 'Et alors, que se passe-t-il ?',
  recuperation: 'Maintenant, limite les dégâts',
}

// Retour au même lieu après un piège : le message est lu avec la question quand le titre reçoit le focus.
const retour = computed(() => props.phase === 'situation' && !!props.resultat?.essais.length)
const idRester = computed(() => `rester-${props.lieu.id}`)

const article = ref<HTMLElement | null>(null)
const titre = ref<HTMLElement | null>(null)
focusAuMontage(article)
focusAuChangement(() => props.phase, titre)
</script>

<template>
  <article ref="article" class="lieu" tabindex="-1" :aria-label="`Lieu : ${lieu.lieu}`">
    <div class="lieu-grille">
      <figure class="lieu-decor">
        <DecorScene :decor="lieu.decor" />
        <figcaption>{{ lieu.lieu }}</figcaption>
      </figure>
      <div class="lieu-panneau">
        <div class="recit carte">
          <Hulotte :expression="phase === 'situation' ? 'reflechit' : 'encourage'" :taille="56" class="recit-icone" />
          <div class="recit-texte">
            <p>{{ t(lieu.guide, lieu.guideSimple) }}</p>
            <LireAVoixHaute v-if="phase === 'situation'" :texte="`${t(lieu.guide, lieu.guideSimple)} ${lieu.question}`" />
          </div>
        </div>
        <h2 ref="titre" tabindex="-1" :aria-describedby="retour ? idRester : undefined">
          {{ phase === 'situation' ? lieu.question : TITRES[phase] }}
        </h2>
        <p v-if="retour" :id="idRester" class="rester encadre encadre-info">Retour au même moment : essaie un autre choix.</p>
        <ChoixList
          v-if="phase === 'situation'"
          :choix="lieu.choix"
          :essayes="resultat?.essais ?? []"
          :graine="lieu.id"
          :mode="mode"
          @choisir="(id) => emit('evenement', { type: 'choisir', choixId: id })"
        />
        <PourquoiForm
          v-else-if="phase === 'pourquoi' && lieu.pourquoi"
          :pourquoi="lieu.pourquoi"
          :leviers="leviers"
          :graine="lieu.id"
          :mode="mode"
          @expliquer="(levier) => emit('evenement', { type: 'expliquer', levier })"
        />
        <ReactionPanel
          v-else-if="phase === 'consequence' && resultat"
          :lieu="lieu"
          :resultat="resultat"
          :leviers="leviers"
          :sensible="sensible"
          :vers-reparation="versReparation"
          @continuer="emit('evenement', { type: 'continuer' })"
          @rejouer="emit('evenement', { type: 'rejouer' })"
        />
        <component
          :is="RECUPERATIONS[lieu.recuperation.action]"
          v-else-if="phase === 'recuperation' && lieu.recuperation"
          v-bind="propsRecuperation(lieu.recuperation.action, contexte)"
          @fait="emit('evenement', { type: 'recuperation-faite' })"
        />
        <div v-if="sensible" class="actions">
          <button type="button" class="btn btn-discret" @click="emit('evenement', { type: 'passer' })">
            {{ PASSER.lieu }}
          </button>
        </div>
      </div>
    </div>
  </article>
</template>

<style scoped>
.lieu:focus { outline: none; }
.lieu-grille { display: grid; gap: 1.5rem; grid-template-columns: minmax(0, 22rem) minmax(0, 1fr); align-items: start; }
@media (max-width: 48rem) { .lieu-grille { grid-template-columns: minmax(0, 1fr); } }
.lieu-decor { margin: 0; }
.lieu-panneau {
  padding: 1.5rem; background: var(--surface); border: 1px solid var(--bord);
  border-radius: var(--rayon-carte); box-shadow: var(--ombre-carte);
}
.lieu-panneau > h2 { margin-top: 1.25rem; }
.lieu-decor figcaption { margin-top: 0.4rem; font-weight: 700; font-size: 1.1em; }
.recit { display: flex; gap: 0.75rem; align-items: flex-start; padding: 1rem; background: var(--surface-2); box-shadow: none; border-radius: 16px 16px 16px 4px; }
.recit-texte { display: flex; flex-direction: column; align-items: flex-start; gap: 0.5rem; align-self: center; }
.recit p { margin: 0; }
.recit-icone { flex: none; }
</style>
