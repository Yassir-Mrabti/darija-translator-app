import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const API_URL = 'http://192.168.1.9:8080/darija-translator/api/translator/translate';
const AUTH = 'Basic ' + btoa('wisd:wisd2026');

const LANGUAGES = [
  { label: 'Auto', value: '' },
  { label: 'English', value: 'English' },
  { label: 'French', value: 'French' },
  { label: 'Spanish', value: 'Spanish' },
];

export default function App() {
  // 1. States (Mémoire dyal l-écran)
  const [text, setText] = useState('');
  const [sourceLang, setSourceLang] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // 2. Appel dyal WildFly API
  const handleTranslate = async () => {
    if (!text.trim()) {
      setError('Type something to translate.');
      return;
    }

    setLoading(true);
    setError('');
    setResult('');

    try {
      const payload = sourceLang
        ? { text: text.trim(), sourceLang }
        : { text: text.trim() };

      const res = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: AUTH,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        setError('401 Unauthorized: Check username and password.');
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

  // 3. UI (Chno kay-ban f l-écran)
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Darija Translator Mobile App</Text>

      <View style={styles.langRow}>
        {LANGUAGES.map((lang) => (
          <TouchableOpacity
            key={lang.label}
            style={[styles.pill, sourceLang === lang.value && styles.pillActive]}
            onPress={() => setSourceLang(lang.value)}
          >
            <Text style={[styles.pillText, sourceLang === lang.value && styles.pillTextActive]}>
              {lang.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TextInput
        style={styles.input}
        placeholder="Write something..."
        value={text}
        onChangeText={setText}
        multiline
      />

      <TouchableOpacity style={styles.btn} onPress={handleTranslate} disabled={loading}>
        <Text style={styles.btnText}>
          {loading ? 'Translating...' : 'Translate'}
        </Text>
      </TouchableOpacity>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {result ? <Text style={styles.result}>{result}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, paddingTop: 60, backgroundColor: '#f5f5f5' },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 16 },
  langRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  pill: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 999, backgroundColor: '#e5e5e5' },
  pillActive: { backgroundColor: '#111' },
  pillText: { fontSize: 13, color: '#333' },
  pillTextActive: { color: '#fff', fontWeight: 'bold' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, minHeight: 90, marginBottom: 12 },
  btn: { backgroundColor: '#111', padding: 14, borderRadius: 999, alignItems: 'center', marginBottom: 16 },
  btnText: { color: '#fff', fontWeight: 'bold' },
  result: { backgroundColor: '#eef7ee', padding: 14, borderRadius: 8, fontSize: 20, textAlign: 'right', writingDirection: 'rtl' },
  error: { backgroundColor: '#fdecea', color: '#b71c1c', padding: 12, borderRadius: 8 },
});