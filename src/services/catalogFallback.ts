// src/services/catalogFallback.ts
//
// Backup plan for the catalogues: we first ask the .NET API (through the normal
// services, which we don't touch). If the API is down, unreachable, or gives
// nothing, we use our static files in src/data/*.json instead.
//
// The JSON files have the OLD format (snake_case: prix_initial, catalogue_images…),
// so we convert each item to the same shape the API sends (CuisineDto, DressingDto,
// MeubleDto). The pages don't see any difference.
//
// Note: the admin pages keep using the normal services directly, so they never
// show these static items (we don't want to "edit" items that aren't in the database).

import type { CuisineDto } from '../types/cuisine';
import type { DressingDto } from '../types/dressing';
import type { MeubleDto } from '../types/meuble';
import type { Projet } from '../types/projet';

import cuisinesJson from '../data/cuisines.json';
import dressingsJson from '../data/dressing.json';
import meublesJson from '../data/meuble.json';
import projetsJson from '../data/projets.json';

/* ---------- small helpers ---------- */

// "72cm" → 72 ; "240 cm" → 240 ; nothing → 0
const cm = (v: unknown): number => parseFloat(String(v ?? '').replace(',', '.')) || 0;

// the JSON keys are not always written the same way ("Largeur" / "largeur"),
// so we look for a key without caring about upper/lower case
const pick = (obj: Record<string, unknown> | undefined, key: string): unknown => {
  if (!obj) return undefined;
  const found = Object.keys(obj).find((k) => k.toLowerCase() === key.toLowerCase());
  return found ? obj[found] : undefined;
};

// list of image paths → the image objects of the API (the first one is the main one)
const toImages = (urls: string[] = []) =>
  urls.map((url, i) => ({ id: i + 1, url, ordreAffichage: i, estPrincipale: i === 0 }));

// colours: the API types use "codeCouleur" for cuisines and "CodeCouleur" for the
// others, so we fill both
const toCouleurs = (list: any[] = []) =>
  list.map((c, i) => ({
    id: i + 1,
    nom: c.nom,
    codeCouleur: c.code_couleur,
    CodeCouleur: c.code_couleur,
    imagePresentationUrl: c.image_presentation,
  }));

// technical info: the composition is a list in the JSON, a text in the API
const toCaracteristiques = (ct: any = {}) => ({
  compositionType: Array.isArray(ct.composition_type) ? ct.composition_type.join(', ') : (ct.composition_type ?? ''),
  caisson: ct.finition_produit?.caisson ?? '',
  facade: ct.finition_produit?.facade ?? '',
});

/* ---------- JSON → API shape ---------- */

const toCuisine = (x: any): CuisineDto => ({
  id: x.id,
  categorie: x.categorie,
  forme: x.forme,
  nom: x.nom,
  prixInitial: x.prix_initial,
  reduction: x.reduction ?? 0,
  description: x.description ?? '',
  nb: x.nb ?? '',
  dimensions: {
    hauteurCaissonBas: cm(x.dimensions?.caisson_bas?.hauteur),
    profondeurCaissonBas: cm(x.dimensions?.caisson_bas?.profondeur),
    hauteurCaissonHaut: cm(x.dimensions?.caisson_haut?.hauteur),
    profondeurCaissonHaut: cm(x.dimensions?.caisson_haut?.profondeur),
  },
  images: toImages(x.catalogue_images),
  caracteristiquesTechniques: toCaracteristiques(x.caracteristiques_techniques),
  couleurs: toCouleurs(x.couleurs),
}) as CuisineDto;

const toDressing = (x: any): DressingDto => ({
  id: x.id,
  categorie: x.categorie,
  forme: x.forme,
  typeOuverture: x.type_ouverture ?? '',
  nom: x.nom,
  prixInitial: x.prix_initial,
  reduction: x.reduction ?? 0,
  description: x.description ?? '',
  dimensions: {
    hauteur: cm(pick(x.dimensions, 'hauteur')),
    largeur: cm(pick(x.dimensions, 'largeur')),
    profondeur: cm(pick(x.dimensions, 'profondeur')),
  },
  images: toImages(x.catalogue_images),
  caracteristiquesTechniques: toCaracteristiques(x.caracteristiques_techniques),
  couleurs: toCouleurs(x.couleurs),
}) as unknown as DressingDto;

const toMeuble = (x: any): MeubleDto => ({
  id: x.id,
  categorie: x.categorie,
  forme: x.forme,
  nom: x.nom,
  prixInitial: x.prix_initial,
  reduction: x.reduction ?? 0,
  description: x.description ?? '',
  dimensions: {
    hauteur: cm(pick(x.dimensions, 'hauteur')),
    largeur: cm(pick(x.dimensions, 'largeur')),
    profondeur: cm(pick(x.dimensions, 'profondeur')),
  },
  images: toImages(x.catalogue_images),
  caracteristiquesTechniques: toCaracteristiques(x.caracteristiques_techniques),
  couleurs: toCouleurs(x.couleurs),
}) as unknown as MeubleDto;

/* ---------- API first, static files second ---------- */

// We import the service only when needed, inside try/catch: that way, even if the
// service file itself crashes when it loads (for example PUBLIC_API_URL missing in
// .env), we still fall back to the static data instead of breaking the page.
async function apiOrStatic<T>(
  label: string,
  loadFromApi: () => Promise<T[]>,
  staticItems: () => T[],
): Promise<T[]> {
  try {
    const data = await loadFromApi();
    if (Array.isArray(data) && data.length > 0) return data;
    console.warn(`[catalogFallback] ${label}: the API gave nothing, we use the static data.`);
  } catch (error) {
    console.warn(`[catalogFallback] ${label}: API unreachable, we use the static data.`, error);
  }
  return staticItems();
}

export const getCuisinesWithFallback = () =>
  apiOrStatic<CuisineDto>(
    'cuisines',
    async () => (await import('./cuisineService')).getCuisines(),
    () => (cuisinesJson as any[]).map(toCuisine),
  );

export const getDressingsWithFallback = () =>
  apiOrStatic<DressingDto>(
    'dressings',
    async () => (await import('./dressingService')).getDressings(),
    () => (dressingsJson as any[]).map(toDressing),
  );

export const getMeublesWithFallback = () =>
  apiOrStatic<MeubleDto>(
    'meubles',
    async () => (await import('./meubleService')).getMeubles(),
    () => (meublesJson as any[]).map(toMeuble),
  );

/* ---------- One model by its id (details pages) ----------
   Same idea: the API first; if it can't give the model, we look for it in the
   static files. null = really not found → the page sends a 404. */
async function oneApiOrStatic<T extends { id: string }>(
  label: string,
  id: string,
  loadFromApi: () => Promise<T | null>,
  staticItems: () => T[],
): Promise<T | null> {
  if (!id) return null;
  try {
    const item = await loadFromApi();
    if (item) return item;
  } catch (error) {
    console.warn(`[catalogFallback] ${label} "${id}": API unreachable, we look in the static data.`, error);
  }
  return staticItems().find((x) => String(x.id) === String(id)) ?? null;
}

export const getCuisineByIdWithFallback = (id: string) =>
  oneApiOrStatic<CuisineDto>(
    'cuisine', id,
    async () => (await import('./cuisineService')).getCuisineById(id),
    () => (cuisinesJson as any[]).map(toCuisine),
  );

export const getDressingByIdWithFallback = (id: string) =>
  oneApiOrStatic<DressingDto>(
    'dressing', id,
    async () => (await import('./dressingService')).getDressingById(id),
    () => (dressingsJson as any[]).map(toDressing),
  );

export const getMeubleByIdWithFallback = (id: string) =>
  oneApiOrStatic<MeubleDto>(
    'meuble', id,
    async () => (await import('./meubleService')).getMeubleById(id),
    () => (meublesJson as any[]).map(toMeuble),
  );

/* ---------- Projects (réalisations) ----------
   JSON format: catalogue_images = [{ titre, image3d }] for a 3D render,
   [{ titre, image }] for a real photo. We turn it into the API shape (Projet).
   The main image = the first REAL photo (else the first image). */
const toProjet = (x: any): Projet => {
  const list = (x.catalogue_images ?? []) as any[];
  const firstReal = list.findIndex((i) => i.image);
  return {
    id: x.id,
    categorie: x.categorie ?? '',
    nom: x.nom,
    description: x.description ?? '',
    images: list.map((i, k) => ({
      id: k + 1,
      title: i.titre ?? '',
      url: i.image3d ?? i.image,
      est3D: Boolean(i.image3d),
      ordreAffichage: k,
      estPrincipale: k === (firstReal >= 0 ? firstReal : 0),
    })),
  };
};

// note: projetService has no try/catch of its own (it throws), our wrapper catches it
export const getProjetsWithFallback = () =>
  apiOrStatic<Projet>(
    'projets',
    async () => (await import('./projetService')).getProjets(),
    () => (projetsJson as any[]).map(toProjet),
  );

export const getProjetByIdWithFallback = (id: string) =>
  oneApiOrStatic<Projet>(
    'projet', id,
    async () => (await import('./projetService')).getProjetById(id),
    () => (projetsJson as any[]).map(toProjet),
  );
