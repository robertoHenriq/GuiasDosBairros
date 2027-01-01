export interface Coordenada {
  lat: number;
  lon: number;
}

export function distanciaEmKm(origem: Coordenada, destino: Coordenada) {
  const radianos = Math.PI / 180;
  const deltaLat = (destino.lat - origem.lat) * radianos;
  const deltaLon = (destino.lon - origem.lon) * radianos;
  const a = Math.sin(deltaLat / 2) ** 2
    + Math.cos(origem.lat * radianos) * Math.cos(destino.lat * radianos)
      * Math.sin(deltaLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatarDistancia(distancia: number) {
  return distancia < 1
    ? `${Math.round(distancia * 1000)} m`
    : `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(distancia)} km`;
}
