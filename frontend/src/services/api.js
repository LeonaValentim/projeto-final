import { NativeModules, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3333/api';

function resolverApiUrl() {
  if (!ENV_API_URL.includes('localhost') && !ENV_API_URL.includes('127.0.0.1')) {
    return ENV_API_URL;
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') {
      return ENV_API_URL.replace(/localhost|127\.0\.0\.1/, host);
    }
    return ENV_API_URL;
  }

  const scriptURL =
    NativeModules?.SourceCode?.getConstants?.()?.scriptURL ||
    NativeModules?.SourceCode?.scriptURL ||
    '';

  const match = typeof scriptURL === 'string' ? scriptURL.match(/^https?:\/\/([^:/]+)/i) : null;
  const metroHost = match?.[1];

  if (metroHost && /^(\d{1,3}\.){3}\d{1,3}$/.test(metroHost) && metroHost !== '127.0.0.1') {
    return ENV_API_URL.replace(/localhost|127\.0\.0\.1/, metroHost);
  }

  if (Platform.OS === 'android') {
    return ENV_API_URL.replace(/localhost|127\.0\.0\.1/, '10.0.2.2');
  }

  return ENV_API_URL;
}

const API_URL = resolverApiUrl();
const TOKEN_KEY = '@estudafacil:token';
const USER_KEY = '@estudafacil:user';

let unauthorizedHandler = null;

export function setOnUnauthorized(handler) {
  unauthorizedHandler = handler;
}

export async function apiRequest(endpoint, method = 'GET', body = null) {
  const token = await AsyncStorage.getItem(TOKEN_KEY);

  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : null,
    });
  } catch (err) {
    console.error('[API] Falha de conexão em', `${API_URL}${endpoint}`, err);
    throw new Error(
      `Não foi possível conectar ao servidor (${API_URL}). Verifique sua conexão e se o backend está ativo.`
    );
  }

  if (response.status === 204) return null;

  const rawText = await response.text();
  let data = null;

  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      if (!response.ok) {
        throw new Error(`Erro inesperado do servidor (${response.status}).`);
      }
      throw new Error('Resposta inválida recebida do servidor.');
    }
  }

  if (!response.ok) {
    if (response.status === 401 && token && !endpoint.startsWith('/auth/')) {
      await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    }
    throw new Error(data?.erro || 'Erro na comunicação com o servidor.');
  }

  return data;
}
