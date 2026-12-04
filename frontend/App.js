import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  StyleSheet,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import FocusTimerScreen from './src/screens/FocusTimerScreen';
import EditalScreen from './src/screens/EditalScreen';
import { setOnUnauthorized } from './src/services/api';

const INTERVALO_DESCANSO_MS = 50 * 60 * 1000;

export default function App() {
  const [user, setUser] = useState(null);
  const [tela, setTela] = useState('dashboard');
  const [carregandoSessao, setCarregandoSessao] = useState(true);
  const [mostrarDescanso, setMostrarDescanso] = useState(false);

  useEffect(() => {
    if (!user) {
      setMostrarDescanso(false);
      return undefined;
    }

    const timer = setInterval(() => {
      setMostrarDescanso(true);
    }, INTERVALO_DESCANSO_MS);

    return () => clearInterval(timer);
  }, [user]);

  useEffect(() => {
    setOnUnauthorized(() => {
      setUser(null);
      setTela('dashboard');
    });

    async function restaurarSessao() {
      try {
        const [salvo, token] = await AsyncStorage.multiGet([
          '@estudafacil:user',
          '@estudafacil:token',
        ]);
        const userJson = salvo?.[1];
        const tokenVal = token?.[1];

        if (userJson && tokenVal) {
          setUser(JSON.parse(userJson));
        } else if (userJson || tokenVal) {
          await AsyncStorage.multiRemove(['@estudafacil:token', '@estudafacil:user']);
        }
      } catch {
        await AsyncStorage.multiRemove(['@estudafacil:token', '@estudafacil:user']);
      } finally {
        setCarregandoSessao(false);
      }
    }

    restaurarSessao();

    return () => setOnUnauthorized(null);
  }, []);

  async function handleLogout() {
    await AsyncStorage.multiRemove(['@estudafacil:token', '@estudafacil:user']);
    setUser(null);
    setTela('dashboard');
  }

  if (carregandoSessao) {
    return (
      <View style={[styles.safeWrapper, styles.loadingCenter]}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color="#3B5BFD" />
      </View>
    );
  }

  return (
    <View style={styles.safeWrapper}>
      <StatusBar style="dark" />
      {!user ? (
        <LoginScreen onLoginSuccess={(u) => setUser(u)} />
      ) : tela === 'focus' ? (
        <FocusTimerScreen onVoltar={() => setTela('dashboard')} />
      ) : tela === 'edital' ? (
        <EditalScreen onVoltarMvp={() => setTela('dashboard')} />
      ) : (
        <DashboardScreen
          user={user}
          onIrParaFoco={() => setTela('focus')}
          onIrParaEdital={() => setTela('edital')}
          onLogout={handleLogout}
        />
      )}

      <Modal
        visible={mostrarDescanso}
        transparent
        animationType="fade"
        onRequestClose={() => setMostrarDescanso(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconBox}>
              <Ionicons name="eye-outline" size={28} color="#3B5BFD" />
            </View>
            <Text style={styles.modalTitle}>Lembrete de descanso visual</Text>
            <Text style={styles.modalText}>
              Você completou 50 minutos de uso. Desvie o olhar da tela por 20 segundos, pisque
              devagar e hidrate-se antes de continuar.
            </Text>
            <TouchableOpacity
              style={styles.modalBtn}
              onPress={() => setMostrarDescanso(false)}
            >
              <Text style={styles.modalBtnText}>Entendi, continuar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const topPadding =
  Platform.OS === 'android'
    ? RNStatusBar.currentHeight || 24
    : Platform.OS === 'ios'
      ? 44
      : 0;

const styles = StyleSheet.create({
  safeWrapper: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: topPadding,
  },
  loadingCenter: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modalIconBox: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1E3A8A',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalText: {
    fontSize: 13,
    lineHeight: 19,
    color: '#475569',
    textAlign: 'center',
    marginBottom: 18,
  },
  modalBtn: {
    width: '100%',
    height: 42,
    backgroundColor: '#3B5BFD',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13.5,
  },
});
