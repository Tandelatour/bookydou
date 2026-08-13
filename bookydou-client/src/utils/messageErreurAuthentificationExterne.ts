import type { TFunction } from 'i18next'

export function traduireErreurAuthentificationExterne(
  t: TFunction,
  codeErreur: string | null,
) {
  switch (codeErreur) {
    case 'configuration-externe-incomplete':
      return t('authExternal.errors.incompleteConfiguration')
    case 'email-deja-utilise':
      return t('authExternal.errors.emailAlreadyUsed')
    case 'fournisseur-inconnu':
      return t('authExternal.errors.unknownProvider')
    case 'compte-externe-invalide':
      return t('authExternal.errors.invalidExternalAccount')
    default:
      return codeErreur ? t('authExternal.errors.default') : null
  }
}
