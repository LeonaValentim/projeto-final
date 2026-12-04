import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';

const DURACAO_PADRAO_SEGUNDOS = 25 * 60;

export default function FocusTimerScreen({ onVoltar }) {
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 768;

  const [disciplina, setDisciplina] = useState('');
  const [segundos, setSegundos] = useState(DURACAO_PADRAO_SEGUNDOS);
  const [rodando, setRodando] = useState(false);
  const [sessoes, setSessoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    carregarHistorico();
  }, []);

  useEffect(() => {
    if (!rodando) return undefined;

    const timer = setInterval(() => {
      setSegundos((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [rodando]);

  useEffect(() => {
    if (rodando && segundos === 0) {
      setRodando(false);
      salvarSessao(25);
    }
  }, [rodando, segundos]);

  async function carregarHistorico() {
    setLoading(true);
    try {
      const lista = await apiRequest('/foco', 'GET');
      setSessoes(lista || []);
      setErro(null);
    } catch (err) {
      setErro(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function salvarSessao(minutos) {
    if (salvando) return;
    const materia = disciplina.trim() || 'Estudo Geral';

    setErro(null);
    setAviso(null);
    setSalvando(true);
    try {
      await apiRequest('/foco', 'POST', { disciplina: materia, minutos });
      setAviso(`Sessão de ${minutos} min salva em "${materia}"!`);
      setSegundos(DURACAO_PADRAO_SEGUNDOS);
      setRodando(false);
      await carregarHistorico();
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  }

  function reiniciarRelogio() {
    setRodando(false);
    setSegundos(DURACAO_PADRAO_SEGUNDOS);
    setAviso(null);
    setErro(null);
  }

  const formatarRelogio = (total) => {
    const m = String(Math.floor(total / 60)).padStart(2, '0');
    const s = String(total % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const minutosDecorridos =
    segundos < DURACAO_PADRAO_SEGUNDOS
      ? Math.max(1, Math.round((DURACAO_PADRAO_SEGUNDOS - segundos) / 60))
      : 25;

  return (
    <View style={[styles.screenRoot, !isDesktop && styles.screenRootMobile]}>
      <View style={[styles.cardContainer, !isDesktop && styles.cardContainerMobile]}>
        <View style={styles.headerBar}>
          <TouchableOpacity style={styles.backBtn} onPress={onVoltar}>
            <Ionicons name="arrow-back" size={20} color="#1E3A8A" />
            <Text style={styles.backText}>Voltar às Tarefas</Text>
          </TouchableOpacity>
          <View style={styles.logoIconBox}>
            <Ionicons name="book-outline" size={18} color="#FFFFFF" />
          </View>
        </View>

        <View style={styles.timerSection}>
          <View style={styles.iconBadge}>
            <Ionicons name="timer-outline" size={26} color="#3B66F5" />
          </View>
          <Text style={styles.title}>Sessão de Estudo</Text>
          <Text style={styles.subtitle}>Mantenha o foco e registre seu progresso</Text>

          {erro && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{erro}</Text>
            </View>
          )}

          {aviso && (
            <View style={styles.successBanner}>
              <Text style={styles.successBannerText}>{aviso}</Text>
            </View>
          )}

          <TextInput
            style={[styles.textInput, styles.textInputBlue]}
            placeholder="Qual disciplina vai estudar agora?"
            placeholderTextColor="#64748B"
            value={disciplina}
            onChangeText={setDisciplina}
          />

          <View style={styles.clockDisplay}>
            <Text style={styles.clockDigits}>{formatarRelogio(segundos)}</Text>
          </View>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.startBtn}
              onPress={() => setRodando((prev) => !prev)}
            >
              <Text style={styles.startBtnText}>
                {rodando ? 'Pausar Foco' : 'Iniciar Foco'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.finishBtn, salvando && styles.btnDisabled]}
              onPress={() => salvarSessao(minutosDecorridos)}
              disabled={salvando}
            >
              <Text style={styles.finishBtnText}>
                {segundos < DURACAO_PADRAO_SEGUNDOS
                  ? `Concluir (${minutosDecorridos}m)`
                  : 'Concluir (+25m)'}
              </Text>
            </TouchableOpacity>
          </View>

          {(rodando || segundos < DURACAO_PADRAO_SEGUNDOS) && (
            <TouchableOpacity style={styles.resetBtn} onPress={reiniciarRelogio}>
              <Ionicons name="refresh-outline" size={15} color="#475569" />
              <Text style={styles.resetBtnText}>Reiniciar cronômetro</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.historySection}>
          <Text style={styles.historyTitle}>Histórico de Sessões Salvas</Text>
          {loading ? (
            <ActivityIndicator color="#2E5BFF" />
          ) : (
            <FlatList
              data={sessoes}
              keyExtractor={(item) => String(item.id)}
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  Nenhuma sessão registrada ainda.
                </Text>
              }
              renderItem={({ item }) => (
                <View style={styles.historyCard}>
                  <Text style={styles.historySubject}>{item.disciplina}</Text>
                  <View style={styles.minutesPill}>
                    <Text style={styles.minutesText}>{item.minutos} min</Text>
                  </View>
                </View>
              )}
            />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: { flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center', padding: 16 },
  screenRootMobile: { padding: 0, backgroundColor: '#F8FAFC', alignItems: 'stretch' },
  cardContainer: { flex: 1, width: '100%', maxWidth: 480, backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden' },
  cardContainerMobile: { maxWidth: '100%', borderRadius: 0, borderWidth: 0 },
  headerBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFFFFF', paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  backBtn: { flexDirection: 'row', alignItems: 'center' },
  backText: { fontSize: 15, fontWeight: '700', color: '#1E3A8A', marginLeft: 8 },
  logoIconBox: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#3B5BFD', alignItems: 'center', justifyContent: 'center' },
  timerSection: { alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  iconBadge: { width: 46, height: 46, borderRadius: 12, backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  title: { fontSize: 20, fontWeight: '700', color: '#1E3A8A' },
  subtitle: { fontSize: 12.5, color: '#64748B', marginBottom: 14 },
  errorBanner: { width: '100%', backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderWidth: 1, padding: 8, borderRadius: 8, marginBottom: 12 },
  errorBannerText: { color: '#B91C1C', fontSize: 12, fontWeight: '600', textAlign: 'center' },
  successBanner: { width: '100%', backgroundColor: '#ECFDF5', borderColor: '#A7F3D0', borderWidth: 1, padding: 8, borderRadius: 8, marginBottom: 12 },
  successBannerText: { color: '#047857', fontSize: 12, fontWeight: '600', textAlign: 'center' },
  textInput: { width: '100%', height: 42, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, fontSize: 13, color: '#0F172A', marginBottom: 14 },
  textInputBlue: { backgroundColor: '#E8F0FE', borderColor: '#BFDBFE' },
  clockDisplay: { width: '100%', paddingVertical: 18, backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#CBD5E1', alignItems: 'center', marginBottom: 14 },
  clockDigits: { fontSize: 42, fontWeight: '700', color: '#1E3A8A', letterSpacing: 2 },
  buttonRow: { flexDirection: 'row', width: '100%', justifyContent: 'space-between' },
  startBtn: { flex: 1, height: 44, backgroundColor: '#3B5BFD', borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  startBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13.5 },
  finishBtn: { flex: 1, height: 44, backgroundColor: '#F0F5FF', borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  finishBtnText: { color: '#2E5BFF', fontWeight: '700', fontSize: 13.5 },
  btnDisabled: { opacity: 0.65 },
  resetBtn: { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingVertical: 6, paddingHorizontal: 12 },
  resetBtnText: { fontSize: 12.5, fontWeight: '600', color: '#475569', marginLeft: 5 },
  historySection: { flex: 1, padding: 18 },
  historyTitle: { fontSize: 13, fontWeight: '700', color: '#1E3A8A', marginBottom: 10 },
  emptyText: { fontSize: 12.5, color: '#64748B', textAlign: 'center', marginTop: 16 },
  historyCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFFFFF', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 8 },
  historySubject: { fontSize: 13.5, fontWeight: '600', color: '#1E3A8A' },
  minutesPill: { backgroundColor: '#EFF6FF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  minutesText: { fontSize: 12, fontWeight: '700', color: '#2E5BFF' },
});
