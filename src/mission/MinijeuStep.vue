<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import type { Minijeu } from '@/content/schema'
import type { RunEvent } from '@/engine/mission-runner'
import CercleGame from '@/minigames/CercleGame.vue'
import ChasseGame from '@/minigames/ChasseGame.vue'
import CoffreGame from '@/minigames/CoffreGame.vue'
import ConfidentialiteGame from '@/minigames/ConfidentialiteGame.vue'
import LoupeGame from '@/minigames/LoupeGame.vue'
import MotDePasseGame from '@/minigames/MotDePasseGame.vue'
import PermissionsGame from '@/minigames/PermissionsGame.vue'
import PuzzleGame from '@/minigames/PuzzleGame.vue'
import RepereGame from '@/minigames/RepereGame.vue'
import RushGame from '@/minigames/RushGame.vue'
import SwipeGame from '@/minigames/SwipeGame.vue'
import TelephoneGame from '@/minigames/TelephoneGame.vue'
import TriGame from '@/minigames/TriGame.vue'
import VerificationGame from '@/minigames/VerificationGame.vue'
import VideurGame from '@/minigames/VideurGame.vue'
import { TITRES_MINIJEUX } from '@/minigames/titres'
import LireAVoixHaute from '@/ui/LireAVoixHaute.vue'

defineProps<{ etape: Minijeu; chrono: boolean }>()
const emit = defineEmits<{ evenement: [evenement: RunEvent] }>()
const titre = ref<HTMLElement | null>(null)
const section = ref<HTMLElement | null>(null)
// Le jeu se joue en entier sous les yeux : la carte du jeu monte en haut de l’écran (sous l’en-tête collant),
// au lieu du défilement minimal du focus qui la laisse à mi-hauteur derrière la scène de l’île.
onMounted(async () => {
  await nextTick()
  titre.value?.focus({ preventScroll: true })
  section.value?.scrollIntoView?.({ block: 'start' })
})

function terminer(resultat: { reussites: number; erreurs: number }) {
  emit('evenement', { type: 'minijeu-termine', ...resultat })
}
</script>

<template>
  <section ref="section" class="minijeu carte">
    <div class="entete-jeu">
      <h2 ref="titre" tabindex="-1">{{ TITRES_MINIJEUX[etape.jeu] }}</h2>
      <LireAVoixHaute :texte="etape.config.consigne" />
    </div>
    <TriGame v-if="etape.jeu === 'tri'" :config="etape.config" :chrono="chrono" @termine="terminer" />
    <RepereGame v-else-if="etape.jeu === 'repere'" :config="etape.config" @termine="terminer" />
    <MotDePasseGame v-else-if="etape.jeu === 'motdepasse'" :config="etape.config" @termine="terminer" />
    <ConfidentialiteGame v-else-if="etape.jeu === 'confidentialite'" :config="etape.config" @termine="terminer" />
    <VerificationGame v-else-if="etape.jeu === 'verification'" :config="etape.config" @termine="terminer" />
    <PermissionsGame v-else-if="etape.jeu === 'permissions'" :config="etape.config" @termine="terminer" />
    <TelephoneGame v-else-if="etape.jeu === 'telephone'" :config="etape.config" @termine="terminer" />
    <ChasseGame v-else-if="etape.jeu === 'chasse'" :config="etape.config" :chrono="chrono" @termine="terminer" />
    <SwipeGame v-else-if="etape.jeu === 'swipe'" :config="etape.config" :chrono="chrono" @termine="terminer" />
    <RushGame v-else-if="etape.jeu === 'rush'" :config="etape.config" :chrono="chrono" @termine="terminer" />
    <CoffreGame v-else-if="etape.jeu === 'coffre'" :config="etape.config" @termine="terminer" />
    <VideurGame v-else-if="etape.jeu === 'videur'" :config="etape.config" @termine="terminer" />
    <PuzzleGame v-else-if="etape.jeu === 'puzzle'" :config="etape.config" @termine="terminer" />
    <LoupeGame v-else-if="etape.jeu === 'loupe'" :config="etape.config" @termine="terminer" />
    <CercleGame v-else-if="etape.jeu === 'cercle'" :config="etape.config" @termine="terminer" />
  </section>
</template>

<style scoped>
.minijeu h2 { margin: 0; }
/* Le titre et « Écouter » sur une même ligne ; le bouton passe dessous si la place manque. */
.entete-jeu { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1rem; margin-bottom: 1rem; }
</style>
