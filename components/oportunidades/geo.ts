/**
 * Geometría simplificada de México para dibujar en SVG sin librerías de mapas.
 * Proyección equirectangular (con corrección cos(lat media) para no "aplastar" el país).
 */

export type Vista = { lonMin: number; lonMax: number; latMin: number; latMax: number; ancho: number; alto: number };

const COS_LAT = Math.cos((23.5 * Math.PI) / 180);

function crearVista(lonMin: number, lonMax: number, latMin: number, latMax: number, ancho: number): Vista {
  const k = ancho / (lonMax - lonMin);
  const alto = Math.round(((latMax - latMin) * k) / COS_LAT);
  return { lonMin, lonMax, latMin, latMax, ancho, alto };
}

/** Todo México: lon -118..-86, lat 14..33 */
export const VISTA_MEXICO = crearVista(-118, -86, 14, 33, 900);
/** Zona centro (Bajío + CDMX + Puebla), donde se concentra la base. */
export const VISTA_CENTRO = crearVista(-104.2, -97.4, 18.6, 22.0, 900);

export function proyectar(v: Vista, lon: number, lat: number): [number, number] {
  const x = ((lon - v.lonMin) / (v.lonMax - v.lonMin)) * v.ancho;
  const y = ((v.latMax - lat) / (v.latMax - v.latMin)) * v.alto;
  return [x, y];
}

/** Contorno aproximado de México (lon, lat), sentido horario desde Tijuana. Hecho a mano, no es cartografía oficial. */
export const CONTORNO_MEXICO: [number, number][] = [
  [-117.12, 32.53], [-114.72, 32.72], [-114.81, 32.49], [-111.07, 31.33], [-108.21, 31.33], [-108.21, 31.78],
  [-106.53, 31.78], [-105.0, 30.68], [-104.45, 29.57], [-103.12, 28.98], [-102.48, 29.78], [-101.4, 29.77],
  [-100.96, 29.35], [-100.11, 28.11], [-99.52, 27.5], [-99.1, 26.42], [-97.5, 25.88],
  // Golfo de México
  [-97.14, 25.95], [-97.67, 24.27], [-97.75, 22.75], [-97.87, 22.25], [-97.3, 21.0], [-96.7, 19.9],
  [-96.1, 19.1], [-95.1, 18.65], [-94.47, 18.14], [-93.4, 18.45], [-92.2, 18.65], [-91.8, 18.55],
  [-90.75, 19.35], [-90.45, 20.7], [-90.3, 21.05], [-88.7, 21.45], [-87.05, 21.55], [-86.8, 21.0],
  [-87.45, 19.5], [-87.85, 18.3], [-88.3, 18.48],
  // Frontera sur (Belice, Guatemala)
  [-88.85, 17.88], [-89.15, 17.95], [-89.15, 17.82], [-90.98, 17.82], [-90.98, 17.25], [-91.45, 17.25],
  [-90.45, 16.08], [-91.73, 16.07], [-92.23, 15.25], [-92.25, 14.53],
  // Pacífico
  [-93.4, 15.6], [-94.4, 16.2], [-95.2, 16.15], [-96.5, 15.65], [-98.0, 16.1], [-99.9, 16.85],
  [-101.5, 17.6], [-102.2, 17.95], [-103.5, 18.3], [-104.3, 19.1], [-105.3, 20.0], [-105.25, 20.6],
  [-105.5, 21.4], [-105.2, 21.9], [-106.0, 22.8], [-106.4, 23.2], [-107.5, 24.4], [-108.1, 25.1],
  [-109.1, 25.6], [-109.45, 26.3], [-110.0, 27.0], [-110.9, 27.9], [-111.8, 28.8], [-112.2, 29.3],
  [-112.8, 30.3], [-113.1, 31.2], [-114.0, 31.5], [-114.8, 31.8],
  // Baja California (costa del Golfo hacia el sur, luego Pacífico hacia el norte)
  [-114.6, 31.0], [-114.4, 30.0], [-113.5, 29.0], [-112.8, 28.0], [-111.8, 26.5], [-111.3, 25.8],
  [-110.6, 24.5], [-109.9, 23.6], [-109.45, 23.2], [-109.9, 22.88], [-110.3, 23.5], [-111.2, 24.4],
  [-112.2, 24.8], [-112.1, 25.8], [-113.2, 26.7], [-114.3, 27.2], [-115.1, 27.85], [-114.2, 28.6],
  [-114.9, 29.7], [-116.0, 30.4], [-116.6, 31.4],
];

export function pathContorno(v: Vista): string {
  return CONTORNO_MEXICO.map(([lon, lat], i) => {
    const [x, y] = proyectar(v, lon, lat);
    return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ") + " Z";
}

/** Centro de cada ciudad + hacia dónde va su etiqueta y un pequeño desplazamiento del racimo en la vista nacional. */
export const CIUDADES: Record<string, { lon: number; lat: number; etiqueta: "izq" | "der" | "arriba" | "abajo"; corto: string; dx?: number; dy?: number }> = {
  "Ciudad de México": { lon: -99.13, lat: 19.43, etiqueta: "abajo", corto: "CDMX", dx: -6, dy: 6 },
  Monterrey: { lon: -100.31, lat: 25.67, etiqueta: "der", corto: "Monterrey" },
  Guadalajara: { lon: -103.35, lat: 20.67, etiqueta: "izq", corto: "Guadalajara", dx: -4 },
  "Querétaro": { lon: -100.39, lat: 20.59, etiqueta: "arriba", corto: "Querétaro", dy: -4 },
  Puebla: { lon: -98.2, lat: 19.04, etiqueta: "der", corto: "Puebla", dx: 14, dy: 4 },
  "Mérida": { lon: -89.59, lat: 20.97, etiqueta: "abajo", corto: "Mérida" },
  Tijuana: { lon: -117.04, lat: 32.51, etiqueta: "abajo", corto: "Tijuana", dx: 10, dy: 10 },
  "León": { lon: -101.68, lat: 21.12, etiqueta: "arriba", corto: "León", dy: -6 },
};
