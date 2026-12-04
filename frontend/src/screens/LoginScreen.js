import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from '../services/api';

export default function LoginScreen({ onLoginSuccess }) {
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 768;

  const [nomeCurso, setNomeCurso] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState(null);

  async function handleEntrar() {
    setErro(null);
    const emailLimpo = email.trim().toLowerCase();

    if (!emailLimpo || !senha) {
      setErro('Preencha o e-mail e a senha para continuar.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
      setErro('Informe um endereço de e-mail válido.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest('/auth/entrar-ou-criar', 'POST', {
        nome_curso: nomeCurso.trim(),
        email: emailLimpo,
        senha,
      });

      await AsyncStorage.setItem('@estudafacil:token', data.token);
      await AsyncStorage.setItem('@estudafacil:user', JSON.stringify(data.user));
      onLoginSuccess(data.user);
    } catch (err) {
      setErro(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={[styles.screenRoot, !isDesktop && styles.screenRootMobile]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollCenter,
          !isDesktop && styles.scrollCenterMobile,
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.cardContainer, !isDesktop && styles.cardContainerMobile]}>
          <View style={styles.headerBar}>
            <View style={styles.logoIconBox}>
              <Ionicons name="book-outline" size={20} color="#FFFFFF" />
            </View>
            <Text style={styles.brandTitle}>EstudaFácil</Text>
          </View>

          <View style={styles.formBody}>
            <View style={styles.capIconBox}>
              <Ionicons name="school-outline" size={26} color="#3B66F5" />
            </View>

            <Text style={styles.portalTitle}>Portal do Estudante</Text>
            <Text style={styles.portalSubtitle}>
              Organize disciplinas, prazos e sessões de estudo
            </Text>

            <View style={styles.dividerContainer}>
              <View style={styles.line} />
              <Text style={styles.dividerLabel}>ACESSE COM SEU E-MAIL</Text>
              <View style={styles.line} />
            </View>

            {erro && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{erro}</Text>
              </View>
            )}

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>
                Nome do Estudante / Curso (obrigatório no 1º acesso)
              </Text>
              <TextInput
                style={styles.textInput}
                placeholder="Ex: Ana — Engenharia de Software"
                placeholderTextColor="#64748B"
                value={nomeCurso}
                onChangeText={setNomeCurso}
                returnKeyType="next"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>E-mail Institucional ou Pessoal</Text>
              <TextInput
                style={[styles.textInput, styles.textInputBlue]}
                placeholder="seu.email@faculdade.edu.br"
                placeholderTextColor="#64748B"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                returnKeyType="next"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Senha</Text>
              <TextInput
                style={styles.textInput}
                placeholder="........"
                placeholderTextColor="#64748B"
                secureTextEntry
                value={senha}
                onChangeText={setSenha}
                returnKeyType="done"
                onSubmitEditing={handleEntrar}
              />
            </View>

            <TouchableOpacity
              style={[styles.actionButton, loading && styles.actionButtonDisabled]}
              onPress={handleEntrar}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#2E5BFF" />
              ) : (
                <Text style={styles.actionButtonText}>Entrar / Criar Conta</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: { flex: 1, backgroundColor: '#FFFFFF' },
  screenRootMobile: { backgroundColor: '#F8FAFC' },
  scrollCenter: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  scrollCenterMobile: { padding: 0, justifyContent: 'flex-start', alignItems: 'stretch' },
  cardContainer: { width: '100%', maxWidth: 420, backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden' },
  cardContainerMobile: { flex: 1, maxWidth: '100%', borderRadius: 0, borderWidth: 0 },
  headerBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  logoIconBox: { width: 34, height: 34, borderRadius: 9, backgroundColor: '#3B5BFD', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  brandTitle: { fontSize: 17, fontWeight: '700', color: '#1E3A8A' },
  formBody: { paddingHorizontal: 24, paddingVertical: 28, alignItems: 'center' },
  capIconBox: { width: 48, height: 48, borderRadius: 12, backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  portalTitle: { fontSize: 21, fontWeight: '700', color: '#1E3A8A', marginBottom: 6 },
  portalSubtitle: { fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 22 },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', width: '100%', marginBottom: 20 },
  line: { flex: 1, height: 1, backgroundColor: '#E2E8F0' },
  dividerLabel: { fontSize: 10, fontWeight: '600', color: '#94A3B8', marginHorizontal: 10 },
  errorBox: { width: '100%', padding: 10, borderRadius: 8, marginBottom: 14, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' },
  errorText: { fontSize: 12, fontWeight: '600', textAlign: 'center', color: '#B91C1C' },
  fieldGroup: { width: '100%', marginBottom: 14 },
  fieldLabel: { fontSize: 12.5, fontWeight: '600', color: '#1E3A8A', marginBottom: 6 },
  textInput: { width: '100%', height: 44, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, paddingHorizontal: 14, fontSize: 13.5, color: '#0F172A' },
  textInputBlue: { backgroundColor: '#E8F0FE', borderColor: '#BFDBFE' },
  actionButton: { marginTop: 12, width: '74%', height: 44, backgroundColor: '#F0F5FF', borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  actionButtonDisabled: { opacity: 0.65 },
  actionButtonText: { color: '#2E5BFF', fontSize: 13.5, fontWeight: '700' },
});
