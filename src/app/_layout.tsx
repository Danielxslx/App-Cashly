import * as Linking from 'expo-linking';
import { Stack, useRouter } from 'expo-router';
import { useEffect } from 'react';

export default function RootLayout() {
    const router = useRouter();

    useEffect(() => {
        // Si llega un enlace del Atajo, abrimos la pantalla de registro con sus datos
        const abrir = (url: string | null) => {
            if (!url || !url.includes('ingest')) return;
            const { queryParams } = Linking.parse(url);
            setTimeout(() => {
                router.push({
                    pathname: '/ingest',
                    params: { ...(queryParams ?? {}), t: String(Date.now()) },
                } as any);
            }, 1200);
        };

        Linking.getInitialURL().then(abrir); // la app estaba cerrada
        const sub = Linking.addEventListener('url', ({ url }) => abrir(url)); // la app ya estaba abierta
        return () => sub.remove();
    }, []);

    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(admin)" options={{ gestureEnabled: false }} />
        </Stack>
    );
}