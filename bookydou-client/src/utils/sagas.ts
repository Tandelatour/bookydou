import type { SagaCollectionDto } from '../dto/collections/SagasCollectionDto'

export function listerNumerosManquants(saga: SagaCollectionDto): number[] {
  return [...saga.tomesManquants.map((tome) => tome.numero), ...saga.numerosSansFiche]
    .sort((premier, second) => premier - second)
}

export function compterTomesPresents(saga: SagaCollectionDto): number {
  const numeros = new Set(saga.livres.flatMap((livre) => (livre.numero === null ? [] : [livre.numero])))
  return numeros.size
}

// [2, 5, 6, 7] devient « 2, 5 à 7 ».
export function resumerNumeros(numeros: number[], motIntervalle: string): string {
  const intervalles: Array<{ debut: number, fin: number }> = []
  for (const numero of numeros) {
    const dernier = intervalles.at(-1)
    if (dernier && numero === dernier.fin + 1) {
      dernier.fin = numero
    }
    else {
      intervalles.push({ debut: numero, fin: numero })
    }
  }

  return intervalles.map(({ debut, fin }) => {
    if (debut === fin) return String(debut)
    return fin === debut + 1 ? `${debut}, ${fin}` : `${debut} ${motIntervalle} ${fin}`
  }).join(', ')
}
