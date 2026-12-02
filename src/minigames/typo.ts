/**
 * Typographie française à l’affichage : espace insécable après « et avant », :, ?, !, pour qu’un signe ne
 * passe jamais seul en début de ligne (les cartes centrées et équilibrées y sont sensibles).
 */
export function insecables(texte: string): string {
  return texte.replace(/«\s+/g, '« ').replace(/\s+([»:?!;])/g, ' $1')
}
