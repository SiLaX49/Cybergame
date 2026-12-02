import { describe, expect, it } from 'vitest'
import { insecables } from '@/minigames/typo'

describe('insecables', () => {
  it('lie les guillemets et la ponctuation haute au mot voisin', () => {
    expect(insecables('Un « modérateur » te demande : vrai ?')).toBe('Un « modérateur » te demande : vrai ?')
  })
})
