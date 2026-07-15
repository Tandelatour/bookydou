export const EXPRESSION_EMAIL = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
export const EXPRESSION_LOGIN = /^[A-Za-z][A-Za-z0-9.-]*[A-Za-z0-9]$/

export function emailEstValide(email: string) {
  return EXPRESSION_EMAIL.test(email)
}

export function loginEstValide(login: string) {
  return EXPRESSION_LOGIN.test(login)
}

export function motDePasseEstValide(motDePasse: string) {
  return motDePasse.length >= 6 && motDePasse.length <= 50
}
