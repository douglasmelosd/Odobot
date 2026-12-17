import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ApiError, apiRequest } from '../api';
import { theme } from '../theme';
import type { AuthResponse } from '../types';

type AuthScreenProps = {
  initialNotice: string;
  onAuthenticated: (auth: AuthResponse) => Promise<void>;
};

type AuthMode = 'login' | 'signup';
type DentistSex = 'M' | 'F' | 'NAO_INFORMADO';

const sexOptions: { value: DentistSex; label: string }[] = [
  { value: 'M', label: 'Masculino' },
  { value: 'F', label: 'Feminino' },
  { value: 'NAO_INFORMADO', label: 'Prefiro não informar' },
];

function readableError(error: unknown, fallback: string): string {
  return error instanceof ApiError || error instanceof Error
    ? error.message
    : fallback;
}

export default function AuthScreen({
  initialNotice,
  onAuthenticated,
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [sex, setSex] = useState<DentistSex | ''>('');
  const [cro, setCro] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function submit() {
    setError('');
    setSuccess('');
    setBusy(true);

    try {
      if (mode === 'signup') {
        if (!sex) {
          setError('Selecione uma opção para o sexo.');
          return;
        }

        if (password.length < 6) {
          setError('A senha deve ter pelo menos 6 caracteres.');
          return;
        }

        await apiRequest('/dentistas', {
          method: 'POST',
          body: {
            nome: name.trim(),
            sexo: sex,
            cro: cro.trim(),
            email: email.trim(),
            telefone: phone.trim(),
            senha: password,
          },
        });
        setName('');
        setSex('');
        setCro('');
        setEmail('');
        setPhone('');
        setPassword('');
        setMode('login');
        setSuccess('Cadastro realizado. Entre com seu e-mail e senha.');
        return;
      }

      const auth = await apiRequest<AuthResponse>('/auth/dentista/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      await onAuthenticated(auth);
    } catch (requestError) {
      setError(
        readableError(
          requestError,
          mode === 'login'
            ? 'Não foi possível entrar. Confira seus dados e a conexão.'
            : 'Não foi possível cadastrar o dentista.',
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError('');
    setSuccess('');
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <View style={styles.heading}>
            <View style={styles.brandLockup}>
              <Image
                source={require('../../assets/odobot-icon.png')}
                style={styles.brandLogo}
                accessibilityLabel="Logo Odobot"
              />
              <Text style={styles.brand}>Odobot</Text>
            </View>
            <Text style={styles.title}>
              {mode === 'login' ? 'Bem-vindo' : 'Cadastro de dentista'}
            </Text>
            <Text style={styles.description}>
              {mode === 'login'
                ? 'Entre para continuar'
                : 'Preencha seus dados para continuar'}
            </Text>
          </View>

          {!!initialNotice && <Text style={styles.notice}>{initialNotice}</Text>}
          {!!error && <Text style={styles.error}>{error}</Text>}
          {!!success && <Text style={styles.success}>{success}</Text>}

          {mode === 'signup' && (
            <>
              <FormField
                label="Nome"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
              <SexField value={sex} onChange={setSex} />
              <FormField
                label="CRO"
                value={cro}
                onChangeText={setCro}
                autoCapitalize="characters"
              />
            </>
          )}

          <FormField
            label="E-mail"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />

          {mode === 'signup' && (
            <FormField
              label="Telefone"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Senha</Text>
            <View style={styles.passwordRow}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                style={styles.passwordInput}
                placeholder="Digite sua senha"
                placeholderTextColor={theme.colors.muted}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                textContentType={mode === 'login' ? 'password' : 'newPassword'}
                returnKeyType="done"
                onSubmitEditing={() => void submit()}
                accessibilityLabel="Senha"
              />
              <Pressable
                onPress={() => setShowPassword((visible) => !visible)}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                <Text style={styles.showPassword}>
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={() => void submit()}
            disabled={busy}
            style={({ pressed }) => [
              styles.submit,
              pressed && !busy && styles.submitPressed,
              busy && styles.submitDisabled,
            ]}
            accessibilityRole="button"
          >
            {busy ? (
              <ActivityIndicator color={theme.colors.text} />
            ) : (
              <Text style={styles.submitText}>
                {mode === 'login' ? 'Entrar' : 'Criar cadastro'}
              </Text>
            )}
          </Pressable>

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>
              {mode === 'login' ? 'Ainda não tem cadastro?' : 'Já tem cadastro?'}
            </Text>
            <Pressable
              onPress={() => changeMode(mode === 'login' ? 'signup' : 'login')}
              accessibilityRole="button"
            >
              <Text style={styles.switchAction}>
                {mode === 'login' ? ' Criar conta' : ' Entrar'}
              </Text>
            </Pressable>
          </View>
        </View>
        <Text style={styles.footer}>Acesso exclusivo para dentistas</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type FormFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoComplete?: 'email';
};

function FormField({
  label,
  value,
  onChangeText,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  autoComplete,
}: FormFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        style={styles.input}
        placeholder={label}
        placeholderTextColor={theme.colors.muted}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        autoCorrect={false}
        accessibilityLabel={label}
      />
    </View>
  );
}

function SexField({
  value,
  onChange,
}: {
  value: DentistSex | '';
  onChange: (value: DentistSex) => void;
}) {
  return (
    <View style={styles.sexField}>
      <Text style={styles.label}>Sexo</Text>
      <View style={styles.sexOptions}>
        {sexOptions.map((option) => (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[
              styles.sexOption,
              value === option.value && styles.sexOptionSelected,
            ]}
            accessibilityRole="radio"
            accessibilityState={{ checked: value === option.value }}
          >
            <Text
              style={[
                styles.sexOptionText,
                value === option.value && styles.sexOptionTextSelected,
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 36,
    paddingBottom: 28,
  },
  heading: {
    marginBottom: 26,
    alignItems: 'center',
  },
  brandLockup: {
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandLogo: {
    width: 46,
    height: 46,
    borderRadius: 14,
  },
  brand: {
    color: theme.colors.text,
    fontSize: 20,
    fontWeight: '700',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 20,
    padding: 24,
    backgroundColor: theme.colors.surface,
    shadowColor: theme.colors.text,
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  title: {
    marginTop: 12,
    marginBottom: 8,
    color: theme.colors.text,
    fontSize: 28,
    fontWeight: '700',
  },
  description: {
    margin: 0,
    color: theme.colors.muted,
    fontSize: 14,
  },
  field: {
    marginTop: 14,
  },
  sexField: {
    marginTop: 14,
  },
  sexOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sexOption: {
    minHeight: 44,
    flexGrow: 1,
    flexBasis: '30%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: 10,
    backgroundColor: theme.colors.surface,
  },
  sexOptionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.softGreen,
  },
  sexOptionText: {
    color: theme.colors.muted,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  sexOptionTextSelected: {
    color: theme.colors.text,
    fontWeight: '700',
  },
  label: {
    marginBottom: 7,
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    color: theme.colors.text,
    backgroundColor: theme.colors.background,
    fontSize: 15,
  },
  passwordRow: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    backgroundColor: theme.colors.background,
  },
  passwordInput: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 15,
  },
  showPassword: {
    paddingVertical: 10,
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  submit: {
    minHeight: 52,
    marginTop: 22,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
  },
  submitPressed: {
    backgroundColor: theme.colors.green,
  },
  submitDisabled: {
    opacity: 0.7,
  },
  submitText: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  switchText: {
    color: theme.colors.muted,
    fontSize: 14,
  },
  switchAction: {
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  error: {
    padding: 11,
    borderRadius: 10,
    overflow: 'hidden',
    color: theme.colors.danger,
    backgroundColor: theme.colors.dangerSurface,
    fontSize: 13,
  },
  success: {
    padding: 11,
    borderRadius: 10,
    overflow: 'hidden',
    color: theme.colors.text,
    backgroundColor: theme.colors.successSurface,
    fontSize: 13,
  },
  notice: {
    marginBottom: 12,
    color: theme.colors.muted,
    fontSize: 13,
  },
  footer: {
    marginTop: 20,
    color: theme.colors.muted,
    fontSize: 12,
  },
});
