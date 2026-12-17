import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AuthScreen from './src/screens/AuthScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import { sessionStore } from './src/sessionStore';
import { theme } from './src/theme';
import type { AuthResponse, Dentist } from './src/types';

const TOKEN_KEY = 'odobot.accessToken';
const USER_KEY = 'odobot.dentist';

type Session = {
  token: string;
  user: Dentist;
};

function isDentist(value: unknown): value is Dentist {
  if (!value || typeof value !== 'object') return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.id === 'number' &&
    typeof user.nome === 'string' &&
    typeof user.email === 'string'
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [authNotice, setAuthNotice] = useState('');

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const [token, storedUser] = await Promise.all([
          sessionStore.getItem(TOKEN_KEY),
          sessionStore.getItem(USER_KEY),
        ]);

        if (!token && !storedUser) return;

        let user: unknown;
        try {
          user = storedUser ? JSON.parse(storedUser) : null;
        } catch {
          user = null;
        }

        if (!token || !isDentist(user)) {
          await Promise.all([
            sessionStore.deleteItem(TOKEN_KEY),
            sessionStore.deleteItem(USER_KEY),
          ]);
          if (active) setAuthNotice('Sua sessão local estava inválida. Entre novamente.');
          return;
        }

        if (active) setSession({ token, user });
      } catch {
        if (active) setAuthNotice('Não foi possível recuperar a sessão segura do dispositivo.');
      } finally {
        if (active) setRestoring(false);
      }
    }

    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const handleAuthenticated = useCallback(async (auth: AuthResponse) => {
    try {
      await sessionStore.setItem(TOKEN_KEY, auth.accessToken);
      await sessionStore.setItem(USER_KEY, JSON.stringify(auth.user));
    } catch {
      try {
        await Promise.all([
          sessionStore.deleteItem(TOKEN_KEY),
          sessionStore.deleteItem(USER_KEY),
        ]);
      } catch {
        throw new Error(
          'Não foi possível salvar nem limpar a sessão segura. Feche o app e tente novamente.',
        );
      }
      throw new Error('Não foi possível guardar a sessão segura neste dispositivo.');
    }

    setAuthNotice('');
    setSession({ token: auth.accessToken, user: auth.user });
  }, []);

  const handleSignOut = useCallback(async (notice = '') => {
    await Promise.all([
      sessionStore.deleteItem(TOKEN_KEY),
      sessionStore.deleteItem(USER_KEY),
    ]);
    setSession(null);
    setAuthNotice(notice);
  }, []);

  if (restoring) {
    return (
      <View style={styles.loading}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Abrindo o Odobot…</Text>
      </View>
    );
  }

  return (
    <View style={styles.app}>
      <StatusBar style="dark" />
      {session ? (
        <DashboardScreen
          token={session.token}
          user={session.user}
          onSignOut={handleSignOut}
        />
      ) : (
        <AuthScreen
          initialNotice={authNotice}
          onAuthenticated={handleAuthenticated}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background,
    gap: 12,
  },
  loadingText: {
    color: theme.colors.muted,
    fontSize: 15,
  },
});
