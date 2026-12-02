import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { peticion } from '../api';
import { colores } from '../tema';
import { guardarUbicacion, obtenerUbicacion } from '../ubicacion';

// Recuerda el último pago procesado (fuera del componente para que sobreviva si la pantalla se vuelve a montar).
// Si llega el mismo pago otra vez en menos de 5 segundos, no se registra de nuevo.
let ultimoProcesado = { clave: '', hora: 0 };

const COMERCIO_POR_DEFECTO = 'Pago con Apple Pay';
const TARJETA_POR_DEFECTO = 'Apple Pay';

// Textos que llegan cuando el Atajo no reemplazó la variable.
const SIN_REEMPLAZAR = ['COMERCIO', 'MONTO', 'TARJETA'];

// Convierte lo que llega en la URL en texto limpio (o vacío si no sirve).
function texto(valor: string | string[] | undefined): string {
    const v = Array.isArray(valor) ? valor[0] : valor;
    if (!v) return '';
    let limpio = v;
    try {
        limpio = decodeURIComponent(v);
    } catch {
        // Si ya venía decodificado, se usa tal cual.
    }
    limpio = limpio.trim();
    return SIN_REEMPLAZAR.includes(limpio.toUpperCase()) ? '' : limpio;
}

// Interpreta montos como $27.900 · 27.900,00 · COP 27,900.00 · 27900
function leerMonto(valor: string): number | null {
    const solo = valor.replace(/[^\d.,]/g, '');
    if (!solo || !/\d/.test(solo)) return null;

    let normal = solo;
    const tienePunto = solo.includes('.');
    const tieneComa = solo.includes(',');

    if (tienePunto && tieneComa) {
        // El último separador es el de los decimales.
        const decimal = solo.lastIndexOf('.') > solo.lastIndexOf(',') ? '.' : ',';
        const miles = decimal === '.' ? ',' : '.';
        normal = solo.split(miles).join('').replace(decimal, '.');
    } else if (tienePunto || tieneComa) {
        const sep = tienePunto ? '.' : ',';
        const partes = solo.split(sep);
        // Varios separadores, o uno solo seguido de 3 dígitos: son miles (27.900). Si no, son decimales (12,50).
        if (partes.length > 2 || partes[partes.length - 1].length === 3) {
            normal = partes.join('');
        } else {
            normal = partes.join('.');
        }
    }

    const numero = Number(normal);
    return Number.isFinite(numero) && numero > 0 ? Math.round(numero * 100) / 100 : null;
}

// Categoría automática por palabras clave del comercio.
const REGLAS: { categoria: string; patron: RegExp }[] = [
    { categoria: 'Comida', patron: /rappi|ifood|restaurante|rest\b|burger|pizza|kfc|mcdonald|frisby|crepes|juan valdez|starbucks|tostao|oma|cafe|caf[eé]|panader|d1|ara|[eé]xito|carulla|olimpica|jumbo|mercado|supermercado/i },
    { categoria: 'Transporte', patron: /uber|didi|cabify|indriver|taxi|transmilenio|tullave|terpel|primax|texaco|gasolina|peaje|parqueadero|parking/i },
    { categoria: 'Ocio', patron: /netflix|spotify|disney|prime video|hbo|max\b|youtube|cine|cinemark|cinecolombia|procinal|steam|playstation|xbox|bar\b|discoteca/i },
    { categoria: 'Salud', patron: /farmacia|drogueria|droguer[ií]a|cruz verde|locatel|farmatodo|cl[ií]nica|hospital|eps|laboratorio|odont/i },
    { categoria: 'Compras', patron: /amazon|mercadolibre|mercado libre|falabella|zara|h&m|adidas|nike|apple|alkosto|ktronix|homecenter|tienda|store/i },
];

function categoriaDe(comercio: string): string | null {
    const regla = REGLAS.find((r) => r.patron.test(comercio));
    return regla ? regla.categoria : null;
}

// Arma los datos del gasto a partir de los parámetros del enlace.
function datosDe(p: Record<string, string | string[] | undefined>) {
    const comercio = texto(p.comercio) || COMERCIO_POR_DEFECTO;
    const tarjeta = texto(p.tarjeta) || TARJETA_POR_DEFECTO;
    const montoTexto = texto(p.monto);
    const monto = leerMonto(montoTexto);
    return { comercio, tarjeta, montoTexto, monto, categoria: categoriaDe(comercio) };
}

const pesos = (n: number) => '$' + Math.round(n).toLocaleString('es-CO');

type Estado = 'cargando' | 'ok' | 'error';

export default function Ingest() {
    const p = useLocalSearchParams<{ comercio?: string; monto?: string; tarjeta?: string; t?: string }>();
    const [estado, setEstado] = useState<Estado>('cargando');
    const [mensaje, setMensaje] = useState('Registrando tu pago…');
    const [resumen, setResumen] = useState('');

    const registrar = async () => {
        const d = datosDe(p);

        if (d.monto === null) {
            setEstado('error');
            setMensaje(`No se pudo leer el monto${d.montoTexto ? ` («${d.montoTexto}»)` : ''}. Revisa la variable Cantidad en el Atajo.`);
            return;
        }

        const clave = `${d.comercio}|${d.monto}|${d.tarjeta}`;
        if (ultimoProcesado.clave === clave && Date.now() - ultimoProcesado.hora < 5000) {
            setEstado('ok');
            setMensaje('Este pago ya se registró.');
            setResumen(`${d.comercio} · ${pesos(d.monto)}`);
            return;
        }

        setEstado('cargando');
        setMensaje('Registrando tu pago…');

        // La ubicación se pide en paralelo: no retrasa el registro del gasto.
        const ubicacionPendiente = obtenerUbicacion();

        try {
            const respuesta = await peticion('/transactions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    merchant: d.comercio,
                    amount: d.monto,
                    card: d.tarjeta,
                    category: d.categoria,
                }),
            });

            if (respuesta.ok) {
                const datos = await respuesta.json();
                ultimoProcesado = { clave, hora: Date.now() };
                setEstado('ok');
                setMensaje('¡Gasto registrado!');
                setResumen(`${d.comercio} · ${pesos(d.monto)}${d.categoria ? ` · ${d.categoria}` : ''}`);
                // Guarda en el teléfono dónde se hizo el gasto, para la pestaña Mapa.
                guardarUbicacion(datos.id, await ubicacionPendiente);
                return;
            }

            if (respuesta.status === 401) {
                setEstado('error');
                setMensaje('Tu sesión se cerró. Inicia sesión en Cashly y vuelve a intentarlo.');
                return;
            }

            const error = await respuesta.json().catch(() => null);
            setEstado('error');
            setMensaje(error?.error ? `No se pudo registrar: ${error.error}` : `No se pudo registrar (código ${respuesta.status}).`);
        } catch {
            setEstado('error');
            setMensaje('No se pudo conectar con el servidor. Revisa tu conexión y reintenta.');
        }
    };

    useEffect(() => {
        registrar();
    }, [p.t, p.comercio, p.monto, p.tarjeta]);

    return (
        <View style={styles.contenedor}>
            <View style={styles.tarjeta}>
                {estado === 'cargando' && <ActivityIndicator size="large" color={colores.acento} />}
                {estado === 'ok' && <Ionicons name="checkmark-circle" size={64} color={colores.acento} />}
                {estado === 'error' && <Ionicons name="alert-circle" size={64} color="#E5484D" />}

                <Text style={styles.titulo}>{mensaje}</Text>
                {resumen !== '' && estado === 'ok' && <Text style={styles.resumen}>{resumen}</Text>}

                {estado === 'error' && (
                    <Pressable style={styles.boton} onPress={registrar}>
                        <Text style={styles.textoBoton}>Reintentar</Text>
                    </Pressable>
                )}

                {estado !== 'cargando' && (
                    <Pressable style={styles.botonSecundario} onPress={() => router.replace('/(tabs)/transacciones')}>
                        <Text style={styles.textoSecundario}>Ver movimientos</Text>
                    </Pressable>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    contenedor: {
        flex: 1,
        backgroundColor: colores.fondo,
        justifyContent: 'center',
        padding: 24,
    },
    tarjeta: {
        backgroundColor: colores.tarjeta,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colores.bordes,
        padding: 28,
        alignItems: 'center',
        gap: 14,
    },
    titulo: {
        color: colores.texto,
        fontSize: 20,
        fontWeight: '700',
        textAlign: 'center',
    },
    resumen: {
        color: colores.texto2,
        fontSize: 16,
        textAlign: 'center',
    },
    boton: {
        backgroundColor: colores.acento,
        borderRadius: 12,
        paddingVertical: 14,
        alignSelf: 'stretch',
        alignItems: 'center',
        marginTop: 6,
    },
    textoBoton: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
    botonSecundario: {
        paddingVertical: 10,
    },
    textoSecundario: {
        color: colores.texto2,
        fontSize: 15,
        fontWeight: '600',
    },
});