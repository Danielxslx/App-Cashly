import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { peticion } from '../api';
import { colores } from '../tema';

type Datos = { comercio: string; monto: string; tarjeta: string };

// Toma un parámetro como texto limpio
const texto = (v: unknown) => {
    const x = Array.isArray(v) ? v[0] : v;
    return typeof x === 'string' ? x.trim() : '';
};

const datosDe = (q: Record<string, unknown> | null | undefined): Datos => ({
    comercio: texto(q?.comercio),
    monto: texto(q?.monto),
    tarjeta: texto(q?.tarjeta),
});

// Entiende "$27.900", "27.900,00", "COP 27,900.00", "27900"...
export function leerMonto(bruto: string): number {
    let s = bruto.replace(/[^\d.,]/g, '');
    if (!s) return 0;
    const punto = s.lastIndexOf('.');
    const coma = s.lastIndexOf(',');
    if (punto >= 0 && coma >= 0) {
        const decimal = punto > coma ? '.' : ',';
        const miles = decimal === '.' ? ',' : '.';
        s = s.split(miles).join('').replace(decimal, '.');
    } else {
        const sep = punto >= 0 ? '.' : coma >= 0 ? ',' : '';
        if (sep) {
            const partes = s.split(sep);
            const sonMiles = partes.length > 2 || partes[partes.length - 1].length === 3;
            s = sonMiles ? partes.join('') : partes.join('.');
        }
    }
    return Math.round(Number(s)) || 0;
}

// Categoría automática por reglas (sin IA)
const REGLAS: [RegExp, string][] = [
    [/rappi|ifood|mcdonald|burger|kfc|frisby|crepes|juan valdez|restaurante|cafe|\bd1\b|\bara\b|exito|carulla|jumbo|olimpica/i, 'Comida'],
    [/uber|didi|cabify|indrive|transmilenio|tu ?llave|terpel|primax|texaco|parqueadero/i, 'Transporte'],
    [/netflix|spotify|disney|hbo|max|youtube|steam|playstation|xbox|cine|cinemark|procinal/i, 'Ocio'],
    [/drogueria|farmacia|cruz verde|farmatodo|locatel|medic|odonto/i, 'Salud'],
    [/amazon|mercado ?libre|falabella|zara|h&m|adidas|nike|apple|temu|shein/i, 'Compras'],
];
const categoriaPorReglas = (comercio: string) =>
    REGLAS.find(([r]) => r.test(comercio))?.[1] ?? '';

type Estado =
    | { tipo: 'cargando' }
    | { tipo: 'ok'; comercio: string; monto: number; categoria: string }
    | { tipo: 'error'; mensaje: string };

export default function Ingest() {
    const router = useRouter();
    const p = useLocalSearchParams();
    const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' });
    const ultimos = useRef<Datos>({ comercio: '', monto: '', tarjeta: '' });
    const procesado = useRef({ clave: '', hora: 0 });

    const registrar = async (d: Datos) => {
        ultimos.current = d;
        setEstado({ tipo: 'cargando' });
        const comercio = (d.comercio || 'Pago con Apple Pay').slice(0, 200);
        const monto = leerMonto(d.monto);
        const tarjeta = (d.tarjeta || 'Apple Pay').slice(0, 60);

        if (monto <= 0) {
            setEstado({ tipo: 'error', mensaje: `No entendí el monto: "${d.monto}"` });
            return;
        }

        const categoria = categoriaPorReglas(comercio);
        const cuerpo: any = { merchant: comercio, amount: monto, card: tarjeta };
        if (categoria) cuerpo.category = categoria;

        try {
            const r = await peticion('/transactions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(cuerpo),
            });
            if (r.ok) {
                setEstado({ tipo: 'ok', comercio, monto, categoria });
            } else if (r.status === 401) {
                setEstado({ tipo: 'error', mensaje: 'Inicia sesión en Cashly y vuelve a intentarlo' });
            } else {
                const e = await r.json().catch(() => ({}));
                const msg = typeof e.error === 'string' ? e.error : JSON.stringify(e.error ?? e);
                setEstado({ tipo: 'error', mensaje: `Error ${r.status}: ${msg}` });
            }
        } catch {
            setEstado({ tipo: 'error', mensaje: 'No se pudo conectar con el servidor' });
        }
    };

    // Evita registrar dos veces el mismo enlace en menos de 5 segundos
    const procesar = (d: Datos) => {
        const clave = `${d.comercio}|${d.monto}|${d.tarjeta}`;
        const ahora = Date.now();
        if (procesado.current.clave === clave && ahora - procesado.current.hora < 5000) return;
        procesado.current = { clave, hora: ahora };
        registrar(d);
    };

    // 1. Cuando la pantalla se abre
    useEffect(() => {
        procesar(datosDe(p));
    }, []);

    // 2. Cuando llega un enlace nuevo con la pantalla ya abierta
    useEffect(() => {
        const sub = Linking.addEventListener('url', ({ url }) => {
            const { path, queryParams } = Linking.parse(url);
            if (path && path.includes('ingest')) {
                procesar(datosDe(queryParams));
            }
        });
        return () => sub.remove();
    }, []);

    return (
        <View style={styles.contenedor}>
            {estado.tipo === 'cargando' && (
                <>
                    <ActivityIndicator size="large" color={colores.acento} />
                    <Text style={styles.titulo}>Registrando pago…</Text>
                </>
            )}

            {estado.tipo === 'ok' && (
                <>
                    <View style={[styles.circulo, { backgroundColor: '#DCFCE7' }]}>
                        <Ionicons name="checkmark" size={44} color="#16A34A" />
                    </View>
                    <Text style={styles.titulo}>Gasto registrado</Text>
                    <Text style={styles.monto}>$ {estado.monto.toLocaleString('es-CO')}</Text>
                    <Text style={styles.detalle}>
                        {estado.comercio}
                        {estado.categoria ? ` · ${estado.categoria}` : ''}
                    </Text>
                </>
            )}

            {estado.tipo === 'error' && (
                <>
                    <View style={[styles.circulo, { backgroundColor: '#FEE2E2' }]}>
                        <Ionicons name="alert" size={44} color={colores.gasto} />
                    </View>
                    <Text style={styles.titulo}>No se pudo registrar</Text>
                    <Text style={styles.detalle}>{estado.mensaje}</Text>
                    <Pressable style={styles.secundario} onPress={() => registrar(ultimos.current)}>
                        <Text style={styles.textoSecundario}>Reintentar</Text>
                    </Pressable>
                </>
            )}

            {estado.tipo !== 'cargando' && (
                <Pressable style={styles.boton} onPress={() => router.replace('/gastos' as any)}>
                    <Text style={styles.textoBoton}>Ir a mis gastos</Text>
                </Pressable>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    contenedor: {
        flex: 1,
        backgroundColor: colores.fondo,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 28,
    },
    circulo: {
        width: 84,
        height: 84,
        borderRadius: 42,
        alignItems: 'center',
        justifyContent: 'center',
    },
    titulo: {
        fontSize: 22,
        fontWeight: '800',
        color: colores.texto,
        marginTop: 18,
    },
    monto: {
        fontSize: 36,
        fontWeight: '800',
        color: colores.texto,
        marginTop: 8,
        letterSpacing: -1,
    },
    detalle: {
        fontSize: 15,
        color: colores.texto2,
        textAlign: 'center',
        marginTop: 6,
    },
    boton: {
        backgroundColor: colores.acento,
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
        alignSelf: 'stretch',
        marginTop: 32,
    },
    textoBoton: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '800',
    },
    secundario: {
        marginTop: 18,
        paddingVertical: 10,
        paddingHorizontal: 22,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: colores.bordes,
    },
    textoSecundario: {
        color: colores.texto,
        fontWeight: '700',
    },
});