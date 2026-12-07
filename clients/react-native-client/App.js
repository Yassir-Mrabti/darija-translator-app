import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';

const API_BASE = 'http://192.168.1.9:8080/darija-translator/api/translator';

const LANGUAGES = [
  { label: 'Auto', value: '' },
  { label: 'English', value: 'English' },
  { label: 'French', value: 'French' },
  { label: 'Spanish', value: 'Spanish' },
];

export default function App() {
  // Auth state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authHeader, setAuthHeader] = useState(null);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Translator state
  const [text, setText] = useState('');
  const [sourceLang, setSourceLang] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Verify credentials against WildFly health endpoint
  const handleLogin = async () => {
    const user = username.trim();
    if (!user || !password) {
      setLoginError('Please enter both username and password.');
      return;
    }

    setLoginLoading(true);
    setLoginError('');

    try {
      const header = 'Basic ' + btoa(`${user}:${password}`);
      const res = await fetch(`${API_BASE}/health`, {
        method: 'GET',
        headers: { Authorization: header },
      });

      if (res.status === 401) {
        setLoginError('Invalid username or password.');
        return;
      }
      if (!res.ok) {
        setLoginError(`Authentication failed (HTTP ${res.status}).`);
        return;
      }

      setAuthHeader(header);
      setPassword('');
    } catch (e) {
      setLoginError('Could not connect to WildFly server.');
    } finally {
      setLoginLoading(false);
    }
  };

  // Clear session state and return to login
  const handleLogout = (expiredMessage = '') => {
    setAuthHeader(null);
    setPassword('');
    setResult('');
    setError('');
    setCopied(false);
    setLoginError(expiredMessage);
  };

  // Copy translated Darija text to clipboard
  const handleCopy = async () => {
    await Clipboard.setStringAsync(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  // Send translation request with stored Basic Auth header
  const handleTranslate = async () => {
    if (!text.trim()) {
      setError('Type something to translate.');
      return;
    }

    setLoading(true);
    setError('');
    setResult('');
    setCopied(false);

    try {
      const payload = sourceLang
        ? { text: text.trim(), sourceLang }
        : { text: text.trim() };

      const res = await fetch(`${API_BASE}/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        handleLogout('Session expired or invalid credentials. Please sign in again.');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Translation failed.');
        return;
      }

      setResult(data.translatedText);
    } catch (e) {
      setError('Could not connect to WildFly.');
    } finally {
      setLoading(false);
    }
  };

  // Login Screen
  if (!authHeader) {
    return (
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.centerContent} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>MOBILE CLIENT</Text>
            </View>
            <Text style={styles.title}>Darija Translator</Text>
            <Text style={styles.subtitle}>Sign in with your WildFly credentials to continue.</Text>

            {loginError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{loginError}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>Username</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter username"
              placeholderTextColor="#999"
              autoCapitalize="none"
              autoCorrect={false}
              value={username}
              onChangeText={setUsername}
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter password"
              placeholderTextColor="#999"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <TouchableOpacity
              style={[styles.primaryBtn, loginLoading && styles.btnDisabled]}
              onPress={handleLogin}
              disabled={loginLoading}
            >
              <Text style={styles.primaryBtnText}>
                {loginLoading ? 'Signing in...' : 'Sign In'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // Translator Screen
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Darija Translator</Text>
              <Text style={styles.headerSub}>Mobile Client</Text>
            </View>
            <View style={styles.userActions}>
              <View style={styles.userTag}>
                <Ionicons name="person-circle-outline" size={16} color="#444" />
                <Text style={styles.userTagText}>{username.trim()}</Text>
              </View>
              <TouchableOpacity style={styles.logoutBtn} onPress={() => handleLogout()}>
                <Text style={styles.logoutBtnText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.sectionLabel}>SOURCE LANGUAGE</Text>
          <View style={styles.langRow}>
            {LANGUAGES.map((lang) => {
              const active = sourceLang === lang.value;
              return (
                <TouchableOpacity
                  key={lang.label}
                  style={[styles.pill, active && styles.pillActive]}
                  onPress={() => setSourceLang(lang.value)}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>
                    {lang.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.sectionLabel}>TEXT</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Write something to translate..."
            placeholderTextColor="#999"
            value={text}
            onChangeText={setText}
            multiline
            textAlignVertical="top"
          />

          <TouchableOpacity
            style={[styles.primaryBtn, loading && styles.btnDisabled]}
            onPress={handleTranslate}
            disabled={loading}
          >
            <Text style={styles.primaryBtnText}>
              {loading ? 'Translating...' : 'Translate to Darija'}
            </Text>
          </TouchableOpacity>

          {error ? (
            <View style={[styles.errorBox, styles.topGap]}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {result ? (
            <View style={styles.resultCard}>
              <View style={styles.resultHeaderRow}>
                <Text style={styles.resultHeader}>MOROCCAN DARIJA</Text>
                <TouchableOpacity style={styles.copyBtn} onPress={handleCopy}>
                  <Text style={styles.copyBtnText}>{copied ? 'Copied!' : 'Copy'}</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.resultText} selectable>
                {result}
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f4f5f7' },
  centerContent: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  scrollContent: { flexGrow: 1, padding: 20, paddingTop: 56 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 24,
    borderWidth: 1,
    borderColor: '#eaecef',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#f0f1f3',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 50,
    marginBottom: 10,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#555', letterSpacing: 0.4 },
  title: { fontSize: 22, fontWeight: '700', color: '#111', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 22 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f1f3',
  },
  headerTitle: { fontSize: 19, fontWeight: '700', color: '#111' },
  headerSub: { fontSize: 12, color: '#777', marginTop: 2 },
  userActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  userTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#f4f5f7',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 50,
  },
  userTagText: { fontSize: 12, fontWeight: '600', color: '#444' },
  logoutBtn: {
    backgroundColor: '#111',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 50,
  },
  logoutBtnText: { fontSize: 12, fontWeight: '600', color: '#fff' },
  label: { fontSize: 13, fontWeight: '600', color: '#333', marginBottom: 6 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#666',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  langRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  pill: {
    paddingVertical: 7,
    paddingHorizontal: 15,
    borderRadius: 50,
    backgroundColor: '#f0f1f3',
  },
  pillActive: { backgroundColor: '#111' },
  pillText: { fontSize: 13, fontWeight: '500', color: '#333' },
  pillTextActive: { color: '#fff', fontWeight: '600' },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#dcdfe4',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: '#111',
    marginBottom: 16,
  },
  textArea: { minHeight: 115, paddingTop: 12 },
  primaryBtn: {
    backgroundColor: '#111',
    paddingVertical: 13,
    borderRadius: 50,
    alignItems: 'center',
    marginTop: 2,
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  topGap: { marginTop: 16, marginBottom: 0 },
  errorBox: {
    backgroundColor: '#fdecea',
    borderWidth: 1,
    borderColor: '#f5c6cb',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: { color: '#b71c1c', fontSize: 13 },
  resultCard: {
    marginTop: 18,
    padding: 16,
    borderRadius: 14,
    backgroundColor: '#eff8f1',
    borderWidth: 1,
    borderColor: '#d4ebd8',
  },
  resultHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  resultHeader: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: '#2e7d32',
  },
  copyBtn: {
    backgroundColor: '#d6ecd9',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 50,
  },
  copyBtnText: { fontSize: 12, fontWeight: '600', color: '#1b5e20' },
  resultText: {
    fontSize: 22,
    lineHeight: 32,
    color: '#111',
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});