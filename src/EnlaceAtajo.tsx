import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { colores } from './tema';

// Enlace con espacios para reemplazar en el Atajo
export const enlaceAtajo = () =>
    Linking.createURL('/ingest', {
        queryParams: { comercio: 'COMERCIO', monto: 'MONTO', tarjeta: 'TARJETA' },
    });

export default function EnlaceAtajo() {
    const router = useRouter();
    const enlace = enlaceAtajo();

    const compartir = () => Share.share({ message: enlace });

    const probar = () =>
        router.push({
            pathname: '/ingest',
            params: { comercio: 'Prueba Rappi', monto: '$1.000', tarjeta: 'Tarjeta de prueba' },
        } as any);

    return (
        <View style={styles.caja}>
            <Text style={styles.titulo}>Registro automático (enlace a la app)</Text>
            <Text style={styles.enlace} selectable>
                {enlace}
            </Text>

            <Pressable style={styles.boton} onPress={compartir}>
                <Ionicons name="share-outline" size={18} color="#FFFFFF" />
                <Text style={styles.textoBoton}>Compartir enlace para el Atajo</Text>
            </Pressable>

            <Pressable style={styles.secundario} onPress={probar}>
                <Ionicons name="flash-outline" size={18} color={colores.texto} />
                <Text style={styles.textoSecundario}>Probar registro ($1.000)</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    caja: {
        backgroundColor: colores.tarjeta,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colores.bordes,
        padding: 16,
        marginTop: 12,
        gap: 10,
    },
    titulo: {
        fontSize: 15,
        fontWeight: '800',
        color: colores.texto,
    },
    enlace: {
        fontSize: 12,
        color: colores.texto2,
        backgroundColor: colores.fondo,
        padding: 10,
        borderRadius: 10,
    },
    boton: {
        flexDirection: 'row',
        gap: 8,
        backgroundColor: colores.acento,
        paddingVertical: 13,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    textoBoton: {
        color: '#FFFFFF',
        fontWeight: '800',
    },
    secundario: {
        flexDirection: 'row',
        gap: 8,
        paddingVertical: 12,
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: colores.bordes,
        alignItems: 'center',
        justifyContent: 'center',
    },
    textoSecundario: {
        color: colores.texto,
        fontWeight: '700',
    },
});