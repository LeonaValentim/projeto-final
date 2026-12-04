import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const DESENVOLVEDORAS = [
  { nome: 'Karine', github: '@github', iniciais: 'K' },
  { nome: 'Ana Giulia', github: '@github', iniciais: 'AG' },
  { nome: 'Leona', github: '@github', iniciais: 'L' },
  { nome: 'Gabriela Maria', github: '@github', iniciais: 'GM' },
];

export default function EditalScreen({ onVoltarMvp }) {
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 768;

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

          <View style={styles.navPill}>
            <TouchableOpacity style={styles.navTab} onPress={onVoltarMvp}>
              <Text style={styles.navTabText}>MVP Acadêmico</Text>
            </TouchableOpacity>
            <View style={[styles.navTab, styles.navTabActive]}>
              <Text style={[styles.navTabText, styles.navTabTextActive]}>
                Documentação &amp; Arquitetura
              </Text>
            </View>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.contentScroll}>
          <Text style={styles.sectionTitle}>Documento de Visão</Text>
          <Text style={styles.sectionSubtitle}>
            Levantamento de requisitos, dor identificada e funcionalidades essenciais
          </Text>

          <View style={styles.visionBox}>
            <View style={[styles.visionGrid, isDesktop && styles.visionGridDesktop]}>
              <View style={[styles.visionCard, isDesktop && styles.visionCardDesktop]}>
                <Text style={styles.visionCardTitle}>Problema / Dor dos Estudantes</Text>
                <Text style={styles.visionCardText}>
                  Estudantes lidam simultaneamente com múltiplas disciplinas, datas de provas,
                  entregas de trabalhos e revisões. O uso de anotações dispersas provoca perda de
                  prazos, acúmulo de matéria e falta de clareza sobre a carga horária diária de
                  estudo.
                </Text>
              </View>

              <View style={[styles.visionCard, isDesktop && styles.visionCardDesktop]}>
                <Text style={styles.visionCardTitle}>Público-Alvo</Text>
                <Text style={styles.visionCardText}>
                  Estudantes universitários, vestibulandos e alunos de cursos técnicos que precisam
                  organizar sua rotina acadêmica e acompanhar o progresso semanal de estudos via
                  smartphone ou navegador web.
                </Text>
              </View>
            </View>

            <View style={[styles.visionCard, { marginTop: 12 }]}>
              <Text style={styles.visionCardTitle}>Funcionalidades Essenciais</Text>
              <Text style={styles.visionCardText}>
                • Gestão de disciplinas, tarefas e prazos com filtros e busca{'\n'}
                • Cronômetro de foco (Pomodoro) com histórico de sessões{'\n'}
                • Lembretes de descanso visual a cada 50 minutos de uso
              </Text>
            </View>
          </View>

          <Text style={styles.devsTitle}>Desenvolvedoras</Text>

          {DESENVOLVEDORAS.map((dev) => (
            <View key={dev.nome} style={styles.devCard}>
              <View style={styles.devAvatar}>
                <Text style={styles.devAvatarText}>{dev.iniciais}</Text>
              </View>
              <View>
                <Text style={styles.devName}>{dev.nome}</Text>
                <Text style={styles.devGithub}>{dev.github}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: { flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center', padding: 16 },
  screenRootMobile: { padding: 0, backgroundColor: '#F8FAFC', alignItems: 'stretch' },
  cardContainer: { flex: 1, width: '100%', maxWidth: 520, backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden' },
  cardContainerMobile: { maxWidth: '100%', borderRadius: 0, borderWidth: 0 },
  headerBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFFFFF', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', flexWrap: 'wrap', gap: 8 },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  logoIconBox: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#3B5BFD', alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  brandTitle: { fontSize: 16, fontWeight: '700', color: '#1E3A8A' },
  navPill: { flexDirection: 'row', backgroundColor: '#EFF6FF', borderRadius: 999, padding: 3, borderWidth: 1, borderColor: '#DBEAFE' },
  navTab: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  navTabActive: { backgroundColor: '#FFFFFF' },
  navTabText: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  navTabTextActive: { color: '#1E3A8A', fontWeight: '700' },
  contentScroll: { padding: 18 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1E3A8A', marginBottom: 4 },
  sectionSubtitle: { fontSize: 12.5, color: '#64748B', marginBottom: 16 },
  visionBox: { backgroundColor: '#EFF6FF', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#DBEAFE', marginBottom: 22 },
  visionGrid: { gap: 12 },
  visionGridDesktop: { flexDirection: 'row' },
  visionCard: { backgroundColor: '#FFFFFF', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: '#E2E8F0' },
  visionCardDesktop: { flex: 1 },
  visionCardTitle: { fontSize: 13, fontWeight: '700', color: '#1E3A8A', marginBottom: 6 },
  visionCardText: { fontSize: 12, lineHeight: 18, color: '#475569' },
  devsTitle: { fontSize: 16, fontWeight: '700', color: '#1E3A8A', marginBottom: 12 },
  devCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EFF6FF', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#DBEAFE', marginBottom: 12 },
  devAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  devAvatarText: { fontSize: 15, fontWeight: '700', color: '#334155' },
  devName: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 2 },
  devGithub: { fontSize: 12.5, fontWeight: '600', color: '#475569' },
});
