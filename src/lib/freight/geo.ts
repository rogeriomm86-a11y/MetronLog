import { searchLocalCities, type LocalCity } from "./brazil-cities";

export type Place = {
  id: string;
  name: string;
  state: string;
  uf: string;
  label: string;
  lat: number;
  lon: number;
};

const PHOTON_URL = "https://photon.komoot.io/api/";
const OSRM_URL = "https://router.project-osrm.org/route/v1/driving/";
/** Caixa que cobre o Brasil (oeste, sul, leste, norte). */
const BRAZIL_BBOX = "-74.0,-34.0,-33.5,5.4";

const STATE_TO_UF: Record<string, string> = {
  Acre: "AC", Alagoas: "AL", Amapá: "AP", Amazonas: "AM", Bahia: "BA", Ceará: "CE",
  "Distrito Federal": "DF", "Espírito Santo": "ES", Goiás: "GO", Maranhão: "MA",
  "Mato Grosso": "MT", "Mato Grosso do Sul": "MS", "Minas Gerais": "MG", Pará: "PA",
  Paraíba: "PB", Paraná: "PR", Pernambuco: "PE", Piauí: "PI", "Rio de Janeiro": "RJ",
  "Rio Grande do Norte": "RN", "Rio Grande do Sul": "RS", Rondônia: "RO", Roraima: "RR",
  "Santa Catarina": "SC", "São Paulo": "SP", Sergipe: "SE", Tocantins: "TO",
};

const normalize = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const buildPlace = (
  name: string,
  state: string,
  lat: number,
  lon: number,
  id: string,
): Place => {
  const uf = STATE_TO_UF[state] ?? state.slice(0, 2).toUpperCase();
  const label = uf ? `${name} - ${uf}` : name;
  return { id, name, state, uf, label, lat, lon };
};

const toPlace = (city: LocalCity): Place =>
  buildPlace(city.name, city.state, city.lat, city.lon, `local-${city.name}-${city.uf}`);

type PhotonFeature = {
  properties?: Record<string, unknown>;
  geometry?: { coordinates?: number[] };
};

const TYPE_SCORE: Record<string, number> = {
  city: 0,
  town: 1,
  municipality: 2,
  district: 3,
  village: 4,
  hamlet: 5,
  administrative: 6,
  suburb: 7,
};

const parsePhotonFeature = (feature: PhotonFeature): Place | null => {
  const props = feature.properties ?? {};
  const coords = feature.geometry?.coordinates;
  const name = typeof props.name === "string" ? props.name : "";
  if (!name || !coords || coords.length < 2) return null;
  const [lon, lat] = coords;
  if (typeof lat !== "number" || typeof lon !== "number") return null;

  const country = typeof props.country === "string" ? props.country : "";
  if (country && !normalize(country).includes("brasil") && !normalize(country).includes("brazil")) {
    return null;
  }

  const stateRaw = props.state ?? props.county ?? "";
  const state = typeof stateRaw === "string" ? stateRaw : "";
  const type = typeof props.type === "string" ? props.type : "";
  const id = `${props.osm_type ?? "osm"}-${props.osm_id ?? `${lat}-${lon}`}`;

  return buildPlace(name, state, lat, lon, id);
};

/** Busca cidades brasileiras. Usa Photon e recorre à base local se a rede falhar. */
export const searchCities = async (query: string, signal?: AbortSignal): Promise<Place[]> => {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const local = searchLocalCities(trimmed).map(toPlace);

  try {
    const url = `${PHOTON_URL}?q=${encodeURIComponent(trimmed)}&limit=10&bbox=${BRAZIL_BBOX}`;
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`photon ${response.status}`);
    const data = (await response.json()) as { features?: PhotonFeature[] };
    const remote = (data.features ?? [])
      .map(parsePhotonFeature)
      .filter((place): place is Place => place !== null)
      .map((place, index) => ({ place, index }));

    remote.sort((a, b) => {
      const scoreA = TYPE_SCORE[a.place.id.split("-")[0]] ?? 8;
      const scoreB = TYPE_SCORE[b.place.id.split("-")[0]] ?? 8;
      return scoreA - scoreB || a.index - b.index;
    });

    const orderedRemote = remote.map((item) => item.place);
    const merged: Place[] = [...local];
    for (const place of orderedRemote) {
      const key = `${normalize(place.name)}|${normalize(place.state)}`;
      if (!merged.some((item) => `${normalize(item.name)}|${normalize(item.state)}` === key)) {
        merged.push(place);
      }
    }
    return merged.slice(0, 7);
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    return local.slice(0, 7);
  }
};

const haversineKm = (a: Place, b: Place): number => {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};
export type RouteOptions = {
  menor: number;
  medio: number;
  maior: number;
  /** true quando a variação foi estimada (rota única na malha). */
  estimada: boolean;
};

export type RouteOptionResult = {
  options: RouteOptions;
  source: "osrm" | "estimado";
};

const buildOptions = (primary: number, distances: number[]): RouteOptions => {
  const valid = distances.filter((distance) => distance > 0);
  const min = valid.length > 0 ? Math.min(...valid) : primary;
  const max = valid.length > 0 ? Math.max(...valid) : primary;
  const hasSpread = valid.length > 1 && max > 0 && (max - min) / max >= 0.02;

  if (hasSpread) {
    return {
      menor: min,
      maior: max,
      medio: Math.round((min + max) / 2),
      estimada: false,
    };
  }

  return {
    menor: Math.max(Math.round(primary * 0.96), 1),
    medio: primary,
    maior: Math.max(Math.round(primary * 1.04), primary + 1),
    estimada: true,
  };
};

/**
 * Distância rodoviária com três referências (menor, média e maior), usando as
 * rotas alternativas do OSRM. Sem alternativas, aplica uma variação de 4%.
 */
export const fetchRouteOptions = async (
  points: Place[],
  signal?: AbortSignal,
): Promise<RouteOptionResult> => {
  if (points.length < 2) {
    return { options: { menor: 0, medio: 0, maior: 0, estimada: true }, source: "estimado" };
  }

  let estimated = 0;
  for (let index = 1; index < points.length; index += 1) {
    estimated += haversineKm(points[index - 1], points[index]);
  }
  const fallback = Math.max(Math.round(estimated * 1.27), 1);

  try {
    const coordinates = points.map((point) => `${point.lon},${point.lat}`).join(";");
    const url = `${OSRM_URL}${coordinates}?overview=false&alternatives=3`;
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`osrm ${response.status}`);
    const data = (await response.json()) as { routes?: { distance?: number }[] };
    const routes = data.routes ?? [];
    const primaryMeters = routes[0]?.distance;
    if (typeof primaryMeters !== "number" || primaryMeters <= 0) throw new Error("osrm sem rota");

    const primary = Math.round(primaryMeters / 1000);
    const distances = routes
      .map((route) => Math.round((route.distance ?? 0) / 1000))
      .filter((distance) => distance > 0);

    return { options: buildOptions(primary, distances), source: "osrm" };
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    return { options: buildOptions(fallback, [fallback]), source: "estimado" };
  }
};

export const reverseUfByName = (state: string): string => STATE_TO_UF[state] ?? "";
