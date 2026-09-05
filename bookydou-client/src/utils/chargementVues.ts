export function chargerProfilView() {
  return import('../views/ProfilView')
}

export function prechargerProfilView(): void {
  void chargerProfilView()
}

export function chargerDetailCollectionView() {
  return import('../views/DetailCollectionView')
}
