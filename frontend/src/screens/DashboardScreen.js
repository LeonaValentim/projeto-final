import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';

const EXEMPLOS = [
  {
    disciplina: 'Estrutura de dados',
    titulo: 'Leitura do capítulo 4 - Árvores binárias de busca',
    prazo: 'Amanhã, 19:00',
  },
  {
    disciplina: 'Banco de dados',
    titulo: 'Simulado prático: Normalização e políticas RLS',
    prazo: 'Sexta, 23:59',
  },
  {
    disciplina: 'Cálculo I',
    titulo: 'Lista de Derivadas e Limites',
    prazo: 'Segunda, 14:00',
  },
];

function confirmarExclusao(titulo, onConfirm) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`Deseja excluir "${titulo}"?`)) {
      onConfirm();
    }
    return;
  }

  Alert.alert(
    'Excluir atividade',
    `Deseja excluir "${titulo}"?`,
    [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: onConfirm },
    ],
    { cancelable: true }
  );
}

function obterIniciais(nome, email) {
  const base = (nome || email || 'EF').trim();
  const partes = base.split(/\s+/).filter(Boolean);
  if (partes.length >= 2) {
    return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
  }
  return base.slice(0, 2).toUpperCase();
}

export default function DashboardScreen({ user, onIrParaFoco, onIrParaEdital, onLogout }) {
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 768;

  const [tarefas, setTarefas] = useState([]);
  const [minutosFoco, setMinutosFoco] = useState(0);
  const [disciplina, setDisciplina] = useState('');
  const [titulo, setTitulo] = useState('');
  const [prazo, setPrazo] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [filtro, setFiltro] = useState('todas');
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    carregarDados();
  }, []);

  async function carregarDados() {
    setLoading(true);
    try {
      const [listaTarefas, listaFoco] = await Promise.all([
        apiRequest('/tarefas', 'GET'),
        apiRequest('/foco', 'GET').catch(() => []),
      ]);
      setTarefas(listaTarefas || []);
      const totalMin = (listaFoco || []).reduce((acc, s) => acc + (Number(s.minutos) || 0), 0);
      setMinutosFoco(totalMin);
      setErro(null);
    } catch (err) {
      setErro(err.message);
    } finally {
      setLoading(false);
    }
  }

  function limparFormulario() {
    setEditandoId(null);
    setDisciplina('');
    setTitulo('');
    setPrazo('');
    setErro(null);
  }

  async function salvarTarefa() {
    if (!disciplina.trim() || !titulo.trim() || !prazo.trim()) {
      setErro('Preencha disciplina, atividade e prazo.');
      return;
    }

    setErro(null);
    setSalvando(true);
    try {
      const payload = {
        disciplina: disciplina.trim(),
        titulo: titulo.trim(),
        prazo: prazo.trim(),
      };

      if (editandoId) {
        await apiRequest(`/tarefas/${editandoId}`, 'PUT', payload);
      } else {
        await apiRequest('/tarefas', 'POST', payload);
      }

      limparFormulario();
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  }

  async function restaurarExemplos() {
    if (salvando) return;
    setErro(null);
    setSalvando(true);
    try {
      for (const ex of EXEMPLOS) {
        await apiRequest('/tarefas', 'POST', ex);
      }
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  }

  async function alternarConclusao(item) {
    setErro(null);
    try {
      await apiRequest(`/tarefas/${item.id}`, 'PUT', { concluida: !item.concluida });
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    }
  }

  function solicitarExclusao(item) {
    confirmarExclusao(item.titulo, async () => {
      setErro(null);
      try {
        await apiRequest(`/tarefas/${item.id}`, 'DELETE');
        if (editandoId === item.id) {
          limparFormulario();
        }
        await carregarDados();
      } catch (err) {
        setErro(err.message);
      }
    });
  }

  const totalTarefas = tarefas.length;
  const concluidasCount = tarefas.filter((t) => t.concluida).length;
  const pendentesCount = totalTarefas - concluidasCount;
  const horasFocoTexto =
    minutosFoco >= 60 ? `${(minutosFoco / 60).toFixed(1).replace('.0', '')}h` : `${minutosFoco}m`;

  const tarefasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return tarefas.filter((t) => {
      if (filtro === 'pendentes' && t.concluida) return false;
      if (filtro === 'concluidas' && !t.concluida) return false;
      if (termo) {
        const disc = (t.disciplina || '').toLowerCase();
        const tit = (t.titulo || '').toLowerCase();
        return disc.includes(termo) || tit.includes(termo);
      }
      return true;
    });
  }, [tarefas, filtro, busca]);

  const nomeUsuario = user?.user_metadata?.nome_curso || 'Estudante';
  const iniciais = obterIniciais(user?.user_metadata?.nome_curso, user?.email);

  const renderHeader = () => (
    <View>
      <View style={styles.userPillCard}>
        <View style={styles.userInfoLeft}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{iniciais}</Text>
          </View>
          <View style={styles.userTextCol}>
            <View style={styles.userNameRow}>
              <Text style={styles.userName} numberOfLines={1}>
                {nomeUsuario}
              </Text>
              <View style={styles.activeBadge}>
                <View style={styles.activeDot} />
                <Text style={styles.activeBadgeText}>ativa</Text>
              </View>
            </View>
            <Text style={styles.userEmail} numberOfLines={1}>
              {user?.email}
            </Text>
          </View>
        </View>

        <View style={styles.userActionsRow}>
          <TouchableOpacity
            style={styles.pillOutlineBtn}
            onPress={restaurarExemplos}
            disabled={salvando}
          >
            <Text style={styles.pillOutlineBtnText}>Restaurar exemplos</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.pillOutlineBtn} onPress={onLogout}>
            <Text style={styles.pillOutlineBtnText}>sair</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.kpiGrid}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Total de tarefas</Text>
          <Text style={styles.kpiValue}>{totalTarefas}</Text>
          <Text style={styles.kpiSub}>atividades cadastradas</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Pendentes</Text>
          <Text style={styles.kpiValue}>{pendentesCount}</Text>
          <Text style={styles.kpiSub}>Aguardando estudo/entrega</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Concluídas</Text>
          <Text style={styles.kpiValue}>{concluidasCount}</Text>
          <Text style={styles.kpiSub}>metas finalizadas</Text>
        </View>

        <TouchableOpacity style={[styles.kpiCard, styles.kpiCardBlue]} onPress={onIrParaFoco}>
          <Text style={[styles.kpiLabel, styles.kpiTextWhite]}>Horas focadas</Text>
          <Text style={[styles.kpiValue, styles.kpiTextWhite]}>{horasFocoTexto}</Text>
          <Text style={[styles.kpiSub, styles.kpiSubWhite]}>Toque para abrir o timer</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.formSection}>
        <Text style={styles.sectionTitle}>
          {editandoId ? 'Editar Atividade' : '+ Nova Sessão / Tarefa'}
        </Text>

        {erro && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{erro}</Text>
          </View>
        )}

        <TextInput
          style={styles.textInput}
          placeholder="Disciplina / Matéria * (Ex: Cálculo I, Banco de Dados)"
          placeholderTextColor="#64748B"
          value={disciplina}
          onChangeText={setDisciplina}
        />
        <TextInput
          style={[styles.textInput, styles.textInputBlue]}
          placeholder="Título da tarefa / Tópico *"
          placeholderTextColor="#64748B"
          value={titulo}
          onChangeText={setTitulo}
        />
        <TextInput
          style={styles.textInput}
          placeholder="Data / Prazo * (ex: Amanhã, 07:00)"
          placeholderTextColor="#64748B"
          value={prazo}
          onChangeText={setPrazo}
        />

        <View style={styles.formActionsRow}>
          <TouchableOpacity
            style={[styles.primaryBtn, salvando && styles.btnDisabled]}
            onPress={salvarTarefa}
            disabled={salvando}
          >
            {salvando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryBtnText}>
                {editandoId ? 'Salvar Alterações' : '+ Adicionar ao Plano de Estudos'}
              </Text>
            )}
          </TouchableOpacity>

          {editandoId && (
            <TouchableOpacity style={styles.cancelBtn} onPress={limparFormulario}>
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.filterBar}>
        <View style={styles.filterTabs}>
          {[
            { key: 'todas', label: 'Todas' },
            { key: 'pendentes', label: 'Pendentes' },
            { key: 'concluidas', label: 'Concluídas' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.filterTab, filtro === tab.key && styles.filterTabActive]}
              onPress={() => setFiltro(tab.key)}
            >
              <Text
                style={[styles.filterTabText, filtro === tab.key && styles.filterTabTextActive]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={15} color="#475569" />
          <TextInput
            style={styles.searchInput}
            placeholder="Busca por disciplina ou tópico..."
            placeholderTextColor="#64748B"
            value={busca}
            onChangeText={setBusca}
          />
        </View>
      </View>
    </View>
  );

  return (
    <View style={[styles.screenRoot, !isDesktop && styles.screenRootMobile]}>
      <View style={[styles.cardContainer, !isDesktop && styles.cardContainerMobile]}>
        <View style={styles.headerBar}>
          <View style={styles.brandRow}>
            <View style={styles.logoIconBox}>
              <Ionicons name="book-outline" size={18} color="#FFFFFF" />
            </View>
            <Text style={styles.brandTitle}>EstudaFácil</Text>
          </View>

          <View style={styles.headerButtons}>
            <TouchableOpacity style={styles.editalBtn} onPress={onIrParaEdital}>
              <Ionicons name="document-text-outline" size={15} color="#1E3A8A" />
              <Text style={styles.editalBtnText}>Edital</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.focoBtn} onPress={onIrParaFoco}>
              <Ionicons name="timer-outline" size={16} color="#2E5BFF" />
              <Text style={styles.focoBtnText}>Foco</Text>
            </TouchableOpacity>
          </View>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#3B5BFD" />
          </View>
        ) : (
          <FlatList
            data={tarefasFiltradas}
            keyExtractor={(item) => String(item.id)}
            ListHeaderComponent={renderHeader()}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <Text style={styles.emptyText}>
                Nenhuma tarefa encontrada para este filtro.
              </Text>
            }
            renderItem={({ item }) => (
              <View style={[styles.taskRow, item.concluida && styles.taskRowDone]}>
                <View style={styles.taskTopRow}>
                  <View style={styles.taskBadgesRow}>
                    <TouchableOpacity
                      style={styles.radioWrap}
                      onPress={() => alternarConclusao(item)}
                    >
                      <Ionicons
                        name={item.concluida ? 'checkmark-circle' : 'ellipse-outline'}
                        size={20}
                        color={item.concluida ? '#3B5BFD' : '#64748B'}
                      />
                    </TouchableOpacity>
                    <View style={styles.subjectPill}>
                      <Text style={styles.subjectPillText}>{item.disciplina}</Text>
                    </View>
                  </View>

                  <View style={styles.taskRightActions}>
                    <TouchableOpacity
                      style={[
                        styles.statusActionBtn,
                        item.concluida ? styles.statusReopenBtn : styles.statusDoneBtn,
                      ]}
                      onPress={() => alternarConclusao(item)}
                    >
                      <Text
                        style={[
                          styles.statusActionText,
                          item.concluida ? styles.statusReopenText : styles.statusDoneText,
                        ]}
                      >
                        {item.concluida ? 'Reabrir' : 'Concluir'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.iconAction}
                      onPress={() => {
                        setEditandoId(item.id);
                        setDisciplina(item.disciplina);
                        setTitulo(item.titulo);
                        setPrazo(item.prazo);
                        setErro(null);
                      }}
                    >
                      <Ionicons name="create-outline" size={18} color="#1E3A8A" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.iconAction}
                      onPress={() => solicitarExclusao(item)}
                    >
                      <Ionicons name="trash-outline" size={18} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </View>

                <Text style={[styles.taskTitle, item.concluida && styles.taskTitleDone]}>
                  {item.titulo}
                </Text>
                <Text style={styles.taskDeadline}>Prazo: {item.prazo}</Text>
              </View>
            )}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: { flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center', padding: 16 },
  screenRootMobile: { padding: 0, backgroundColor: '#CBD5E1', alignItems: 'stretch' },
  cardContainer: { flex: 1, width: '100%', maxWidth: 520, backgroundColor: '#E2E8F0', borderRadius: 12, borderWidth: 1, borderColor: '#CBD5E1', overflow: 'hidden' },
  cardContainerMobile: { maxWidth: '100%', borderRadius: 0, borderWidth: 0 },
  headerBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  logoIconBox: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#3B5BFD', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  brandTitle: { fontSize: 16, fontWeight: '700', color: '#1E3A8A' },
  headerButtons: { flexDirection: 'row', alignItems: 'center' },
  editalBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#DBEAFE', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8, marginRight: 8 },
  editalBtnText: { color: '#1E3A8A', fontSize: 12, fontWeight: '700', marginLeft: 4 },
  focoBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0F5FF', borderWidth: 1, borderColor: '#BFDBFE', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  focoBtnText: { color: '#2E5BFF', fontSize: 12, fontWeight: '700', marginLeft: 4 },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: 14, paddingBottom: 28 },
  userPillCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 14, flexWrap: 'wrap', gap: 8 },
  userInfoLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 150 },
  avatarCircle: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#3B5BFD', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  avatarText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  userTextCol: { flex: 1 },
  userNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  userName: { fontSize: 13, fontWeight: '700', color: '#0F172A', maxWidth: 120 },
  activeBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#DBEAFE', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#3B5BFD', marginRight: 4 },
  activeBadgeText: { fontSize: 10, fontWeight: '700', color: '#1E3A8A' },
  userEmail: { fontSize: 10.5, color: '#64748B' },
  userActionsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pillOutlineBtn: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: '#FFFFFF' },
  pillOutlineBtnText: { fontSize: 11, fontWeight: '700', color: '#0F172A' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 14, gap: 10 },
  kpiCard: { width: '48.3%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#E2E8F0' },
  kpiCardBlue: { backgroundColor: '#3B5BFD', borderColor: '#2E5BFF' },
  kpiLabel: { fontSize: 12.5, fontWeight: '700', color: '#1E3A8A', marginBottom: 4 },
  kpiValue: { fontSize: 22, fontWeight: '700', color: '#0F172A', marginBottom: 2 },
  kpiSub: { fontSize: 10.5, color: '#94A3B8' },
  kpiTextWhite: { color: '#FFFFFF' },
  kpiSubWhite: { color: '#DBEAFE' },
  formSection: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#E2E8F0' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  errorBanner: { backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderWidth: 1, padding: 8, borderRadius: 8, marginBottom: 10 },
  errorBannerText: { color: '#B91C1C', fontSize: 12, textAlign: 'center' },
  textInput: { height: 42, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, paddingHorizontal: 12, fontSize: 12.5, color: '#0F172A', marginBottom: 10 },
  textInputBlue: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
  formActionsRow: { flexDirection: 'row', alignItems: 'center' },
  primaryBtn: { flex: 1, height: 42, backgroundColor: '#3B5BFD', borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  cancelBtn: { marginLeft: 8, height: 42, paddingHorizontal: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  cancelBtnText: { color: '#475569', fontWeight: '600', fontSize: 13 },
  btnDisabled: { opacity: 0.65 },
  filterBar: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 10, marginBottom: 12, gap: 8 },
  filterTabs: { flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 999, padding: 3 },
  filterTab: { flex: 1, paddingVertical: 6, alignItems: 'center', borderRadius: 999 },
  filterTabActive: { backgroundColor: '#FFFFFF' },
  filterTabText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  filterTabTextActive: { color: '#3B5BFD', fontWeight: '700' },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5F9', borderRadius: 999, paddingHorizontal: 12, height: 36, borderWidth: 1, borderColor: '#E2E8F0' },
  searchInput: { flex: 1, marginLeft: 6, fontSize: 12, color: '#0F172A' },
  emptyText: { fontSize: 12.5, color: '#475569', textAlign: 'center', marginTop: 16 },
  taskRow: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#3B5BFD', borderRadius: 16, padding: 12, marginBottom: 10 },
  taskRowDone: { opacity: 0.8, backgroundColor: '#F8FAFC' },
  taskTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  taskBadgesRow: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
  radioWrap: { marginRight: 6 },
  subjectPill: { backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#93C5FD', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  subjectPillText: { fontSize: 11, fontWeight: '700', color: '#2E5BFF' },
  taskRightActions: { flexDirection: 'row', alignItems: 'center' },
  statusActionBtn: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, marginRight: 6 },
  statusDoneBtn: { backgroundColor: '#2563EB' },
  statusReopenBtn: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#0F172A' },
  statusActionText: { fontSize: 11, fontWeight: '700' },
  statusDoneText: { color: '#FFFFFF' },
  statusReopenText: { color: '#0F172A' },
  iconAction: { padding: 4, marginLeft: 2 },
  taskTitle: { fontSize: 13.5, fontWeight: '600', color: '#0F172A', marginBottom: 2 },
  taskTitleDone: { textDecorationLine: 'line-through', color: '#64748B' },
  taskDeadline: { fontSize: 11, color: '#64748B' },
});
