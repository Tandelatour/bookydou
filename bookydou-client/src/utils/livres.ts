export function extraireAnneePublication(datePublication: string | null | undefined): string | null {
  if (!datePublication) {
    return null
  }

  const date = new Date(datePublication)

  if (Number.isNaN(date.getTime())) {
    return null
  }

  return String(date.getUTCFullYear())
}
