import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import MapView, { Callout, Marker } from 'react-native-maps';
import { peticion } from '../../api';
import { categorias, colores } from '../../tema';
import { leerUbicaciones, obtenerUbicacion } from '../../ubicacion';

const BOGOTA = { latitude: 4.65, longitude: -74.08, latitudeDelta: 0.15, longitudeDelta: 0.15 };

const pesos = (n: number) => '$' + Math.round(n).toLocaleString('es-CO');

export default function Mapa() {
    const mapa = useRef<MapView>(null);
    const [puntos, setPuntos] = useState<any[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    const cargar = async () => {
        try {
            obtenerUbicacion(); // pide el permiso la primera vez que se abre el mapa
            const [respuesta, ubicaciones] = await Promise.all([
                peticion('/transactions?limit=200'),
                leerUbicaciones(),
            ]);
            const datos = await respuesta.json();
            if (!respuesta.ok) return;

            // Cruza los gastos de la API con las ubicaciones guardadas en el teléfono.
            const conUbicacion = datos.items
                .filter((t: any) => ubicaciones[t.id])
                .map((t: any) => ({ ...t, lat: ubicaciones[t.id].lat, lng: ubicaciones[t.id].lng }));

            setPuntos(conUbicacion);
            setError('');

            if (conUbicacion.length > 0) {
                setTimeout(() => {
                    mapa.current?.fitToCoordinates(
                        conUbicacion.map((p: any) => ({ latitude: p.lat, longitude: p.lng })),
                        { edgePadding: { top: 140, right: 60, bottom: 80, left: 60 }, animated: true }
                    );
                }, 300);
            }
        } catch {
            setError('No se pudo conectar con el servidor');
        } finally {
            setCargando(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            cargar();
        }, [])
    );

    return (
        <View style={styles.contenedor}>
            <MapView ref={mapa} style={StyleSheet.absoluteFill} initialRegion={BOGOTA} showsUserLocation>
                {puntos.map((p) => (
                    <Marker
                        key={p.id}
                        coordinate={{ latitude: p.lat, longitude: p.lng }}
                        pinColor={categorias[p.category]?.color ?? colores.acento}
                    >
                        <Callout>
                            <View style={styles.globo}>
                                <Text style={styles.comercio}>{p.merchant}</Text>
                                <Text style={styles.monto}>{pesos(p.amount)}</Text>
                                <Text style={styles.detalle}>
                                    {p.category ?? 'Sin categoría'} ·{' '}
                                    {new Date(p.occurred_at).toLocaleString('es-CO', {
                                        day: 'numeric',
                                        month: 'short',
                                        hour: 'numeric',
                                        minute: '2-digit',
                                    })}
                                </Text>
                            </View>
                        </Callout>
                    </Marker>
                ))}
            </MapView>

            <View style={styles.encabezado}>
                <Text style={styles.titulo}>Dónde gastaste</Text>
                <Text style={styles.subtitulo}>
                    {puntos.length === 1 ? '1 gasto en el mapa' : `${puntos.length} gastos en el mapa`}
                </Text>
            </View>

            {cargando && <ActivityIndicator style={styles.centro} color={colores.acento} />}

            {!cargando && (error !== '' || puntos.length === 0) && (
                <View style={styles.aviso}>
                    <Text style={styles.avisoTexto}>
                        {error !== ''
                            ? error
                            : 'Aún no hay gastos con ubicación. Los pagos con Apple Pay que registres desde ahora aparecerán aquí.'}
                    </Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    contenedor: { flex: 1, backgroundColor: colores.fondo },
    encabezado: {
        position: 'absolute',
        top: 60,
        left: 16,
        right: 16,
        backgroundColor: colores.tarjeta,
        borderRadius: 16,
        padding: 14,
        borderWidth: 1,
        borderColor: colores.bordes,
    },
    titulo: { color: colores.texto, fontSize: 20, fontWeight: '700' },
    subtitulo: { color: colores.texto2, fontSize: 14, marginTop: 2 },
    centro: { position: 'absolute', top: '50%', alignSelf: 'center' },
    aviso: {
        position: 'absolute',
        bottom: 30,
        left: 16,
        right: 16,
        backgroundColor: colores.tarjeta,
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: colores.bordes,
    },
    avisoTexto: { color: colores.texto2, fontSize: 14, textAlign: 'center' },
    globo: { minWidth: 160, padding: 4 },
    comercio: { fontWeight: '700', fontSize: 15, color: '#111' },
    monto: { fontSize: 15, color: '#111', marginTop: 2 },
    detalle: { fontSize: 12, color: '#555', marginTop: 2 },
});