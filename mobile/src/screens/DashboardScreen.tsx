import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ApiError, apiRequest } from '../api';
import { formatDate } from '../date';
import { theme } from '../theme';
import type { Appointment, ChatMessage, Dentist, Patient } from '../types';

type DashboardScreenProps = {
  token: string;
  user: Dentist;
  onSignOut: (notice?: string) => Promise<void>;
};

type Tab = 'overview' | 'patients' | 'appointments' | 'chat';

function errorText(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function DashboardScreen({
  token,
  user,
  onSignOut,
}: DashboardScreenProps) {
  const [tab, setTab] = useState<Tab>('overview');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [threadId, setThreadId] = useState('');
  const [startingChat, setStartingChat] = useState(false);
  const [chatError, setChatError] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const loadDashboard = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const [patientResponse, appointmentResponse] = await Promise.all([
        apiRequest<Patient[]>('/pacientes', { token }),
        apiRequest<Appointment[]>('/agendamentos', { token }),
      ]);
      setPatients(patientResponse);
      setAppointments(appointmentResponse);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        try {
          await onSignOut('Sua sessão expirou. Entre novamente para continuar.');
        } catch {
          setError('Não foi possível encerrar a sessão segura. Tente sair novamente.');
        }
      } else {
        setError(errorText(requestError, 'Não foi possível carregar os dados.'));
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [onSignOut, token]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const sortedAppointments = [...appointments].sort((left, right) =>
    `${left.data} ${left.horaInicio}`.localeCompare(
      `${right.data} ${right.horaInicio}`,
    ),
  );

  async function signOut() {
    setError('');
    try {
      await onSignOut();
    } catch {
      setError('Não foi possível encerrar a sessão segura. Tente novamente.');
    }
  }

  async function openChat() {
    setTab('chat');
    if (threadId || startingChat) return;

    setStartingChat(true);
    setChatError('');
    try {
      const session = await apiRequest<{ threadId: string }>('/chat/session', {
        method: 'POST',
        token,
      });
      setThreadId(session.threadId);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        try {
          await onSignOut('Sua sessão expirou. Entre novamente para continuar.');
        } catch {
          setChatError('Não foi possível encerrar a sessão segura. Tente novamente.');
        }
      } else {
        setChatError(errorText(requestError, 'Não foi possível iniciar o chat.'));
      }
    } finally {
      setStartingChat(false);
    }
  }

  async function sendMessage() {
    const text = draft.trim();
    if (!text || !threadId || sending) return;

    setSending(true);
    setChatError('');
    setMessages((current) => [...current, { role: 'user', content: text }]);

    try {
      const reply = await apiRequest<{ message: string }>(
        `/chat/${encodeURIComponent(threadId)}/message`,
        {
          method: 'POST',
          token,
          body: { message: text },
          timeoutMs: 120_000,
        },
      );
      setDraft('');
      setMessages((current) => [
        ...current,
        { role: 'assistant', content: reply.message },
      ]);
    } catch (requestError) {
      setMessages((current) => current.slice(0, -1));
      if (requestError instanceof ApiError && requestError.status === 401) {
        try {
          await onSignOut('Sua sessão expirou. Entre novamente para continuar.');
        } catch {
          setChatError('Não foi possível encerrar a sessão segura. Tente sair novamente.');
        }
      } else {
        setChatError(errorText(requestError, 'Não foi possível enviar a mensagem.'));
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <View style={styles.headerBrand}>
          <Image
            source={require('../../assets/odobot-icon.png')}
            style={styles.headerMark}
            accessibilityLabel="Logo Odobot"
          />
          <View>
            <Text style={styles.headerTitle}>Odobot</Text>
            <Text style={styles.headerSubtitle}>Painel do dentista</Text>
          </View>
        </View>
        <Pressable
          onPress={() => void signOut()}
          style={styles.signOutButton}
          accessibilityRole="button"
        >
          <Text style={styles.signOutText}>Sair</Text>
        </Pressable>
      </View>

      {tab !== 'chat' && (
        <View style={styles.greeting}>
          <Text style={styles.greetingTitle}>Olá, {user.nome}</Text>
          <Text style={styles.greetingSubtitle}>Acompanhe seu consultório hoje.</Text>
        </View>
      )}

      <View style={styles.body}>
        {tab === 'chat' ? (
          <ChatPanel
            messages={messages}
            draft={draft}
            loading={startingChat}
            sending={sending}
            error={chatError}
            onChangeDraft={setDraft}
            onSend={() => void sendMessage()}
          />
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void loadDashboard(true)}
                tintColor={theme.colors.primary}
              />
            }
            keyboardShouldPersistTaps="handled"
          >
            {!!error && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
                <Pressable
                  onPress={() => void loadDashboard(true)}
                  accessibilityRole="button"
                >
                  <Text style={styles.retryText}>Tentar novamente</Text>
                </Pressable>
              </View>
            )}

            {loading && patients.length === 0 && appointments.length === 0 ? (
              <View style={styles.loadingState}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text style={styles.mutedText}>Carregando seu consultório…</Text>
              </View>
            ) : (
              <>
                {tab === 'overview' && (
                  <>
                    <View style={styles.statsRow}>
                      <StatCard
                        label="Pacientes"
                        value={loading ? '…' : String(patients.length)}
                        detail="da sua conta"
                      />
                      <StatCard
                        label="Agendamentos"
                        value={loading ? '…' : String(appointments.length)}
                        detail="no consultório"
                      />
                    </View>

                    <View style={styles.sectionHeading}>
                      <Text style={styles.sectionTitle}>Próximos agendamentos</Text>
                      <Pressable
                        onPress={() => setTab('appointments')}
                        accessibilityRole="button"
                      >
                        <Text style={styles.seeAll}>Ver todos</Text>
                      </Pressable>
                    </View>

                    {sortedAppointments.length ? (
                      sortedAppointments.slice(0, 5).map((appointment) => (
                        <AppointmentCard
                          key={appointment.id}
                          appointment={appointment}
                        />
                      ))
                    ) : (
                      <EmptyState
                        title="Nenhum agendamento encontrado"
                        detail="Os agendamentos do seu consultório aparecerão aqui."
                      />
                    )}

                    <Pressable
                      onPress={() => void openChat()}
                      style={styles.chatCallout}
                      accessibilityRole="button"
                    >
                      <Image
                        source={require('../../assets/odobot-icon.png')}
                        style={styles.chatCalloutMark}
                        accessibilityLabel="Logo Odobot"
                      />
                      <View style={styles.chatCalloutCopy}>
                        <Text style={styles.chatCalloutTitle}>Converse com o Odobot</Text>
                        <Text style={styles.chatCalloutSubtitle}>
                          Tire dúvidas sobre a rotina do consultório.
                        </Text>
                      </View>
                      <Text style={styles.chevron}>›</Text>
                    </Pressable>
                  </>
                )}

                {tab === 'patients' && (
                  <>
                    <Text style={styles.sectionTitle}>Seus pacientes</Text>
                    {patients.length ? (
                      patients.map((patient) => (
                        <View key={patient.id} style={styles.listCard}>
                          <View style={styles.patientAvatar}>
                            <Text style={styles.patientAvatarText}>
                              {patient.nome.trim().charAt(0).toUpperCase() || 'P'}
                            </Text>
                          </View>
                          <View style={styles.listCardCopy}>
                            <Text style={styles.listCardTitle}>{patient.nome}</Text>
                            <Text style={styles.listCardDetail}>{patient.email}</Text>
                            <Text style={styles.listCardDetail}>{patient.telefone}</Text>
                          </View>
                        </View>
                      ))
                    ) : (
                      <EmptyState
                        title="Nenhum paciente cadastrado"
                        detail="Os pacientes vinculados à sua conta aparecerão aqui."
                      />
                    )}
                  </>
                )}

                {tab === 'appointments' && (
                  <>
                    <Text style={styles.sectionTitle}>Agendamentos</Text>
                    {sortedAppointments.length ? (
                      sortedAppointments.map((appointment) => (
                        <AppointmentCard
                          key={appointment.id}
                          appointment={appointment}
                        />
                      ))
                    ) : (
                      <EmptyState
                        title="Nenhum agendamento encontrado"
                        detail="Os agendamentos do seu consultório aparecerão aqui."
                      />
                    )}
                  </>
                )}
              </>
            )}
          </ScrollView>
        )}
      </View>

      <View style={styles.tabBar}>
        <TabButton
          label="Início"
          selected={tab === 'overview'}
          onPress={() => setTab('overview')}
        />
        <TabButton
          label="Pacientes"
          selected={tab === 'patients'}
          onPress={() => setTab('patients')}
        />
        <TabButton
          label="Agenda"
          selected={tab === 'appointments'}
          onPress={() => setTab('appointments')}
        />
        <TabButton
          label="Chat"
          selected={tab === 'chat'}
          onPress={() => void openChat()}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function StatCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statDetail}>{detail}</Text>
    </View>
  );
}

function AppointmentCard({ appointment }: { appointment: Appointment }) {
  return (
    <View style={styles.appointmentCard}>
      <View style={styles.appointmentDate}>
        <Text style={styles.appointmentDay}>
          {formatDate(appointment.data).slice(0, 2)}
        </Text>
        <Text style={styles.appointmentMonth}>
          {formatDate(appointment.data).slice(3, 5)}
        </Text>
      </View>
      <View style={styles.appointmentCopy}>
        <Text style={styles.appointmentTitle}>Paciente #{appointment.pacienteId}</Text>
        <Text style={styles.appointmentDetail}>
          {formatDate(appointment.data)} · {appointment.horaInicio}
        </Text>
      </View>
      <Text style={styles.appointmentStatus}>{appointment.status}</Text>
    </View>
  );
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyMark}>
        <Text style={styles.emptyMarkText}>O</Text>
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDetail}>{detail}</Text>
    </View>
  );
}

function TabButton({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.tabButton, selected && styles.tabButtonSelected]}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
    >
      <Text style={[styles.tabLabel, selected && styles.tabLabelSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

function ChatPanel({
  messages,
  draft,
  loading,
  sending,
  error,
  onChangeDraft,
  onSend,
}: {
  messages: ChatMessage[];
  draft: string;
  loading: boolean;
  sending: boolean;
  error: string;
  onChangeDraft: (value: string) => void;
  onSend: () => void;
}) {
  const messagesRef = useRef<ComponentRef<typeof ScrollView>>(null);

  return (
    <View style={styles.chatPanel}>
      <View style={styles.chatHeader}>
        <Image
          source={require('../../assets/odobot-icon.png')}
          style={styles.chatAvatar}
          accessibilityLabel="Logo Odobot"
        />
        <View>
          <Text style={styles.chatTitle}>Odobot</Text>
          <Text style={styles.chatSubtitle}>Assistente do seu consultório</Text>
        </View>
      </View>

      <ScrollView
        ref={messagesRef}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        onContentSizeChange={() => messagesRef.current?.scrollToEnd({ animated: true })}
        keyboardShouldPersistTaps="handled"
      >
        {loading && !messages.length && (
          <View style={styles.loadingState}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text style={styles.mutedText}>Preparando seu chat…</Text>
          </View>
        )}
        {!loading && !messages.length && (
          <View style={styles.chatWelcome}>
            <Text style={styles.chatWelcomeTitle}>Olá!</Text>
            <Text style={styles.chatWelcomeText}>
              Como posso ajudar na rotina do seu consultório?
            </Text>
          </View>
        )}
        {messages.map((message, index) => (
          <View
            key={`${index}-${message.role}`}
            style={[
              styles.messageBubble,
              message.role === 'user' && styles.userBubble,
            ]}
          >
            <Text
              style={[
                styles.messageText,
                message.role === 'user' && styles.userMessageText,
              ]}
            >
              {message.content}
            </Text>
          </View>
        ))}
        {sending && <Text style={styles.mutedText}>O Odobot está respondendo…</Text>}
      </ScrollView>

      {!!error && <Text style={styles.chatError}>{error}</Text>}

      <View style={styles.composer}>
        <TextInput
          value={draft}
          onChangeText={onChangeDraft}
          style={styles.composerInput}
          placeholder={loading ? 'Preparando o chat…' : 'Digite sua mensagem'}
          placeholderTextColor={theme.colors.muted}
          editable={!loading && !sending}
          multiline
          maxLength={4000}
          returnKeyType="send"
          onSubmitEditing={onSend}
          accessibilityLabel="Mensagem para o Odobot"
        />
        <Pressable
          onPress={onSend}
          disabled={loading || sending || !draft.trim()}
          style={[
            styles.sendButton,
            (loading || sending || !draft.trim()) && styles.sendButtonDisabled,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Enviar mensagem"
        >
          <Text style={styles.sendButtonText}>Enviar</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    minHeight: 72,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 8 : 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.sidebar,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.sidebarBorder,
  },
  headerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerMark: {
    width: 40,
    height: 40,
    borderRadius: 13,
    resizeMode: 'cover',
  },
  headerTitle: {
    color: theme.colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  headerSubtitle: {
    marginTop: 2,
    color: theme.colors.muted,
    fontSize: 11,
  },
  signOutButton: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    backgroundColor: 'transparent',
  },
  signOutText: {
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  greeting: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
  },
  greetingTitle: {
    color: theme.colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  greetingSubtitle: {
    marginTop: 4,
    color: theme.colors.muted,
    fontSize: 13,
  },
  body: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 24,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 25,
  },
  statCard: {
    flex: 1,
    minHeight: 126,
    padding: 15,
    borderRadius: 18,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  statLabel: {
    color: theme.colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  statValue: {
    marginTop: 10,
    color: theme.colors.text,
    fontSize: 30,
    fontWeight: '800',
  },
  statDetail: {
    marginTop: 2,
    color: theme.colors.muted,
    fontSize: 11,
  },
  sectionHeading: {
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    marginBottom: 12,
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  seeAll: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  appointmentCard: {
    minHeight: 78,
    marginBottom: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 12,
  },
  appointmentDate: {
    width: 48,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.yellow,
  },
  appointmentDay: {
    color: theme.colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  appointmentMonth: {
    color: theme.colors.muted,
    fontSize: 10,
    fontWeight: '700',
  },
  appointmentCopy: {
    flex: 1,
  },
  appointmentTitle: {
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  appointmentDetail: {
    marginTop: 5,
    color: theme.colors.muted,
    fontSize: 11,
  },
  appointmentStatus: {
    maxWidth: 82,
    color: theme.colors.muted,
    fontSize: 10,
    textAlign: 'right',
  },
  chatCallout: {
    marginTop: 10,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    backgroundColor: theme.colors.chatSurface,
    gap: 12,
  },
  chatCalloutMark: {
    width: 42,
    height: 42,
    borderRadius: 14,
    resizeMode: 'cover',
  },
  chatCalloutCopy: {
    flex: 1,
  },
  chatCalloutTitle: {
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  chatCalloutSubtitle: {
    marginTop: 4,
    color: theme.colors.muted,
    fontSize: 11,
  },
  chevron: {
    color: theme.colors.primary,
    fontSize: 26,
  },
  listCard: {
    marginBottom: 10,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 12,
  },
  patientAvatar: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.chatSurface,
  },
  patientAvatarText: {
    color: theme.colors.primary,
    fontSize: 18,
    fontWeight: '800',
  },
  listCardCopy: {
    flex: 1,
  },
  listCardTitle: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  listCardDetail: {
    marginTop: 4,
    color: theme.colors.muted,
    fontSize: 11,
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 25,
    paddingVertical: 34,
    borderRadius: 18,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  emptyMark: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.yellow,
  },
  emptyMarkText: {
    color: theme.colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  emptyTitle: {
    marginTop: 12,
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyDetail: {
    marginTop: 6,
    color: theme.colors.muted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  loadingState: {
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  mutedText: {
    color: theme.colors.muted,
    fontSize: 13,
  },
  errorBanner: {
    marginBottom: 14,
    padding: 13,
    borderRadius: 13,
    backgroundColor: theme.colors.dangerSurface,
  },
  errorText: {
    color: theme.colors.danger,
    fontSize: 12,
  },
  retryText: {
    marginTop: 8,
    color: theme.colors.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  tabBar: {
    minHeight: 68,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  tabButton: {
    minWidth: 68,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 9,
  },
  tabButtonSelected: {
    backgroundColor: theme.colors.softGreen,
  },
  tabLabel: {
    color: theme.colors.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  tabLabelSelected: {
    color: theme.colors.text,
    fontWeight: '800',
  },
  chatPanel: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: theme.colors.messagesBackground,
  },
  messages: {
    backgroundColor: theme.colors.messagesBackground,
  },
  chatHeader: {
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    gap: 10,
  },
  chatAvatar: {
    width: 42,
    height: 42,
    borderRadius: 15,
    resizeMode: 'cover',
  },
  chatTitle: {
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  chatSubtitle: {
    marginTop: 3,
    color: theme.colors.muted,
    fontSize: 11,
  },
  messagesContent: {
    flexGrow: 1,
    paddingVertical: 15,
    gap: 10,
  },
  chatWelcome: {
    flex: 1,
    minHeight: 150,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  chatWelcomeTitle: {
    color: theme.colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  chatWelcomeText: {
    marginTop: 6,
    color: theme.colors.muted,
    fontSize: 13,
    textAlign: 'center',
  },
  messageBubble: {
    maxWidth: '88%',
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
    borderBottomLeftRadius: 5,
    backgroundColor: theme.colors.chatSurface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  userBubble: {
    alignSelf: 'flex-end',
    borderColor: theme.colors.border,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 5,
    backgroundColor: theme.colors.softGreen,
  },
  messageText: {
    color: theme.colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
  userMessageText: {
    color: theme.colors.text,
  },
  chatError: {
    marginBottom: 8,
    color: theme.colors.danger,
    fontSize: 12,
  },
  composer: {
    minHeight: 52,
    maxHeight: 120,
    paddingLeft: 13,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    gap: 8,
  },
  composerInput: {
    flex: 1,
    maxHeight: 100,
    paddingTop: 12,
    paddingBottom: 12,
    color: theme.colors.text,
    fontSize: 14,
  },
  sendButton: {
    minHeight: 40,
    paddingHorizontal: 13,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
  },
  sendButtonDisabled: {
    opacity: 0.45,
  },
  sendButtonText: {
    color: theme.colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
});
