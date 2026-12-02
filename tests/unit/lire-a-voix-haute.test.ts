import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import LireAVoixHaute from '@/ui/LireAVoixHaute.vue'
import { cliquer } from './helpers'

class FauxEnonce {
  lang = ''
  rate = 1
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(public text: string) {}
}

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(window, 'speechSynthesis')
})

describe('LireAVoixHaute', () => {
  it('sans synthèse vocale, aucun bouton', () => {
    expect(mount(LireAVoixHaute, { props: { texte: 'Bonjour' } }).find('button').exists()).toBe(false)
  })

  it('lit le texte en français, puis s’arrête à la demande', async () => {
    const speak = vi.fn()
    const cancel = vi.fn()
    Object.defineProperty(window, 'speechSynthesis', { value: { speak, cancel }, configurable: true })
    vi.stubGlobal('SpeechSynthesisUtterance', FauxEnonce)
    const w = mount(LireAVoixHaute, { props: { texte: 'Que fais-tu ?' } })
    await cliquer(w, 'Écouter')
    expect(speak).toHaveBeenCalledOnce()
    const enonce = speak.mock.calls[0]![0] as FauxEnonce
    expect([enonce.text, enonce.lang]).toEqual(['Que fais-tu ?', 'fr-FR'])
    expect(w.find('button').attributes('aria-pressed')).toBe('true')
    await cliquer(w, 'Arrêter la lecture')
    expect(cancel).toHaveBeenCalled()
    expect(w.find('button').text()).toContain('Écouter')
  })
})
