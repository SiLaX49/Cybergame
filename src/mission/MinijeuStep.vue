<script setup lang="ts">
import { ref } from 'vue'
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
import { focusAuMontage } from '@/ui/focus'

defineProps<{ etape: Minijeu; chrono: boolean }>()
/** Le nom du jeu annonce la règle avant même la consigne. */
const TITRES: Record<Minijeu['jeu'], string> = {
  tri: 'Mini-jeu',
  repere: 'Mini-jeu',
  motdepasse: 'Mini-jeu',
  confidentialite: 'Mini-jeu',
  verification: 'Mini-jeu',
  permissions: 'Mini-jeu',
  telephone: 'Téléphone jouable',
  chasse: 'Chasse aux pièges',
  swipe: 'Arnaque ou pas ?',
  rush: 'Boîte aux lettres en rush',
  coffre: 'Le coffre-fort',
  videur: 'Le videur',
  puzzle: 'Le puzzle de ton identité',
  loupe: 'La loupe',
  cercle: 'Ton cercle de confiance',
}
const emit = defineEmits<{ evenement: [evenement: RunEvent] }>()
const titre = ref<HTMLElement | null>(null)
focusAuMontage(titre)

function terminer(resultat: { reussites: number; erreurs: number }) {
  emit('evenement', { type: 'minijeu-termine', ...resultat })
}
</script>

<template>
  <section class="minijeu carte">
    <h2 ref="titre" tabindex="-1">{{ TITRES[etape.jeu] }}</h2>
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
.minijeu h2 { margin-top: 0; }
</style>
