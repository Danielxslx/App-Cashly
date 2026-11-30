import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { enlaceAtajo } from '../EnlaceAtajo';
import { colores } from '../tema';

type Paso = { titulo: string; texto: string; ojo?: string };

const PASOS: Paso[] = [
    {
        titulo: 'Abre la app Atajos',
        texto: 'Viene instalada en el iPhone. Si la borraste, descárgala gratis de la App Store. Tu tarjeta debe estar agregada en Wallet.',
    },
    {
        titulo: 'Crea una automatización',
        texto: 'Ve a la pestaña Automatización (abajo) y toca + o "Nueva automatización".',
    },
    {
        titulo: 'Elige "Transacción"',
        texto: 'Busca "Transacción" en la lista. Selecciona tus tarjetas de Wallet y deja cualquier comercio y categoría.',
    },
    {
        titulo: 'Que se ejecute sola',
        texto: 'Marca "Ejecutar inmediatamente" y desactiva "Notificar al ejecutarse". Toca Siguiente y luego "Nueva acción en blanco" o "Crear atajo nuevo".',
    },
    {
        titulo: 'Agrega "Codificar URL" con el comercio',
        texto: 'Toca Buscar acciones, escribe "codificar" y elige Codificar URL. Toca su campo, elige "Entrada de atajo", toca la burbuja que aparece y escoge Comercio.',
    },
    {
        titulo: 'Agrega otro "Codificar URL" con el monto',
        texto: 'Repite el paso anterior, pero en la burbuja escoge Cantidad.',
        ojo: 'Si el iPhone llena el campo solo con "Texto codificado de URL", bórralo y elige Entrada de atajo → Cantidad.',
    },
    {
        titulo: 'Agrega un tercer "Codificar URL" con la tarjeta',
        texto: 'Igual que los anteriores, pero en la burbuja escoge "Tarjeta o pase". Luego toca esa burbuja otra vez y elige la propiedad Nombre.',
    },
    {
        titulo: 'Agrega "Texto" y pega tu enlace',
        texto: 'Busca la acción Texto. Copia tu enlace con el botón de arriba y pégalo dentro.',
    },
    {
        titulo: 'Cambia COMERCIO, MONTO y TARJETA',
        texto: 'Borra solo la palabra COMERCIO y, en la barra encima del teclado, toca "Texto codificado de URL" del primer Codificar. Haz lo mismo con MONTO (segundo Codificar) y TARJETA (tercero).',
        ojo: 'No borres "comercio=", "monto=" ni "tarjeta=". Para estar seguro, toca cada burbuja → "Revelar acción" y revisa que resalte el Codificar correcto.',
    },
    {
        titulo: 'Agrega "Abrir direcciones URL"',
        texto: 'Búscala y agrégala al final. Debe quedar "Abrir · Texto". No uses la de X-Callback.',
    },
    {
        titulo: 'Guarda y prueba',
        texto: 'Toca ✓. Haz una compra con Apple Pay: Cashly se abrirá sola y mostrará "Gasto registrado" con el comercio, el monto y la categoría.',
    },
];

export default function GuiaAtajo() {
    const router = useRouter();
    const enlace = enlaceAtajo();

    const probar = () =>
        router.push({
            pathname: '/ingest',
            params: { comercio: 'Prueba Rappi', monto: '$1.000', tarjeta: 'Tarjeta de prueba' },
        } as any);

    return (
        <View style={s.contenedor}>
            <ScrollView contentContainerStyle={s.contenido} showsVerticalScrollIndicator={false}>
                <Pressable style={s.volver} onPress={() => router.back()} hitSlop={10}>
                    <Ionicons name="chevron-back" size={22} color={colores.acento} />
                    <Text style={s.volverTexto}>Perfil</Text>
                </Pressable>

                <Text style={s.titulo}>Registra tus pagos de Apple Pay solos</Text>
                <Text style={s.intro}>
                    Cada vez que pagas con tu tarjeta, el iPhone abre Cashly con el comercio, el
                    monto y la tarjeta, y el gasto queda guardado. Se configura una sola vez, en
                    unos 5 minutos.
                </Text>

                <View style={s.cajaEnlace}>
                    <Text style={s.etiqueta}>TU ENLACE</Text>
                    <Text style={s.enlace} selectable>
                        {enlace}
                    </Text>
                    <Pressable style={s.boton} onPress={() => Share.share({ message: enlace })}>
                        <Ionicons name="copy-outline" size={18} color="#FFFFFF" />
                        <Text style={s.textoBoton}>Copiar mi enlace</Text>
                    </Pressable>
                </View>

                {PASOS.map((p, i) => (
                    <View key={i} style={s.paso}>
                        <View style={s.numero}>
                            <Text style={s.numeroTexto}>{i + 1}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={s.pasoTitulo}>{p.titulo}</Text>
                            <Text style={s.pasoTexto}>{p.texto}</Text>
                            {p.ojo ? (
                                <View style={s.ojo}>
                                    <Ionicons name="alert-circle-outline" size={16} color="#B45309" />
                                    <Text style={s.ojoTexto}>{p.ojo}</Text>
                                </View>
                            ) : null}
                        </View>
                    </View>
                ))}

                <View style={s.nota}>
                    <Text style={s.notaTitulo}>¿Quieres probar sin comprar?</Text>
                    <Text style={s.pasoTexto}>
                        Este botón simula un pago de $1.000 y lo registra igual que el Atajo.
                    </Text>
                    <Pressable style={s.secundario} onPress={probar}>
                        <Ionicons name="flash-outline" size={18} color={colores.texto} />
                        <Text style={s.textoSecundario}>Probar registro ($1.000)</Text>
                    </Pressable>
                </View>

                <View style={s.nota}>
                    <Text style={s.notaTitulo}>Si algo falla</Text>
                    <Text style={s.pasoTexto}>
                        Cashly muestra el motivo en pantalla. Revisa que hayas iniciado sesión, que
                        cada burbuja venga de un Codificar distinto y que no haya espacios ni saltos
                        de línea dentro del enlace.
                    </Text>
                </View>
            </ScrollView>
        </View>
    );
}

const s = StyleSheet.create({
    contenedor: { flex: 1, backgroundColor: colores.fondo },
    contenido: { padding: 20, paddingTop: 60, paddingBottom: 50 },
    volver: { flexDirection: 'row', alignItems: 'center', gap: 2, marginBottom: 14 },
    volverTexto: { color: colores.acento, fontSize: 16, fontWeight: '600' },
    titulo: { fontSize: 26, fontWeight: '800', color: colores.texto, letterSpacing: -0.6 },
    intro: { fontSize: 15, color: colores.texto2, lineHeight: 21, marginTop: 8, marginBottom: 18 },

    cajaEnlace: {
        backgroundColor: colores.tarjeta,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colores.bordes,
        padding: 16,
        gap: 10,
        marginBottom: 22,
    },
    etiqueta: { fontSize: 12, fontWeight: '700', color: colores.texto2, letterSpacing: 0.5 },
    enlace: { fontSize: 12, color: colores.texto2, backgroundColor: colores.fondo, padding: 10, borderRadius: 10 },
    boton: {
        flexDirection: 'row',
        gap: 8,
        backgroundColor: colores.acento,
        paddingVertical: 13,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    textoBoton: { color: '#FFFFFF', fontWeight: '800' },

    paso: { flexDirection: 'row', gap: 14, marginBottom: 18 },
    numero: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: colores.acento,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 1,
    },
    numeroTexto: { color: '#FFFFFF', fontWeight: '800' },
    pasoTitulo: { fontSize: 16, fontWeight: '800', color: colores.texto },
    pasoTexto: { fontSize: 14, color: colores.texto2, lineHeight: 20, marginTop: 3 },
    ojo: {
        flexDirection: 'row',
        gap: 6,
        backgroundColor: '#FEF3C7',
        borderRadius: 10,
        padding: 10,
        marginTop: 8,
    },
    ojoTexto: { flex: 1, fontSize: 13, color: '#92400E', lineHeight: 18 },

    nota: {
        backgroundColor: colores.tarjeta,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colores.bordes,
        padding: 16,
        marginTop: 8,
        gap: 4,
    },
    notaTitulo: { fontSize: 15, fontWeight: '800', color: colores.texto },
    secundario: {
        flexDirection: 'row',
        gap: 8,
        paddingVertical: 12,
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: colores.bordes,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 10,
    },
    textoSecundario: { color: colores.texto, fontWeight: '700' },
});