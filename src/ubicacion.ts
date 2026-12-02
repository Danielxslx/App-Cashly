import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

export type Ubicacion = { lat: number; lng: number; precision?: number; fecha: string };

const CLAVE = 'cashly.ubicaciones';

// Pide permiso y devuelve la ubicación actual. Si algo falla, devuelve null (el gasto se registra igual).
export async function obtenerUbicacion(): Promise<Ubicacion | null> {
    try {
        const permiso = await Location.requestForegroundPermissionsAsync();
        if (permiso.status !== 'granted') return null;

        // Primero la última conocida (es instantánea); si es vieja, pide una nueva con máximo 5 s de espera.
        const reciente = await Location.getLastKnownPositionAsync({ maxAge: 2 * 60 * 1000, requiredAccuracy: 200 });
        const pos =
            reciente ??
            (await Promise.race([
                Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
                new Promise<null>((ok) => setTimeout(() => ok(null), 5000)),
            ]));
        if (!pos) return null;

        return {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            precision: pos.coords.accuracy ?? undefined,
            fecha: new Date().toISOString(),
        };
    } catch {
        return null;
    }
}

export async function leerUbicaciones(): Promise<Record<string, Ubicacion>> {
    try {
        const texto = await AsyncStorage.getItem(CLAVE);
        return texto ? JSON.parse(texto) : {};
    } catch {
        return {};
    }
}

export async function guardarUbicacion(idGasto: string | undefined, ubicacion: Ubicacion | null) {
    if (!idGasto || !ubicacion) return;
    try {
        const todas = await leerUbicaciones();
        todas[idGasto] = ubicacion;
        await AsyncStorage.setItem(CLAVE, JSON.stringify(todas));
    } catch {
        // Si no se pudo guardar la ubicación, el gasto ya quedó registrado: no se hace nada más.
    }
}