import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Button, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
// We DO NOT import the native voice library here to prevent phone crashes on Expo Go

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const username = Array.isArray(params.username) ? params.username[0] : (params.username || 'Anonymous');

  const [isRecording, setIsRecording] = useState(false);
  const [text, setText] = useState('');

  // Ref for Web Browser Speech API
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // 1. SETUP FOR WEB (Real Voice)
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRecognition) {
          recognitionRef.current = new SpeechRecognition();
          recognitionRef.current.continuous = true;
          recognitionRef.current.interimResults = true;
          recognitionRef.current.lang = 'en-US';

          recognitionRef.current.onresult = (event: any) => {
            let currentSessionTranscript = '';
            for (let i = 0; i < event.results.length; i++) {
              currentSessionTranscript += event.results[i][0].transcript;
            }
            setText(currentSessionTranscript);
          };
        }
      }
    }
  }, []);

  const toggleRecording = () => {
    if (isRecording) {
      // --- STOP ---
      setIsRecording(false);
      if (Platform.OS === 'web' && recognitionRef.current) {
        recognitionRef.current.stop();
      }
    } else {
      // --- START ---
      setIsRecording(true);

      if (Platform.OS === 'web') {
        // A. Real Voice (Laptop)
        if (recognitionRef.current) {
          setText('');
          recognitionRef.current.start();
        } else {
          alert("Web Speech API not supported. Please use Chrome.");
          setIsRecording(false);
        }
      } else {
        // B. Simulated Voice (Phone)
        // We wait 1.5 seconds and then "type" the text automatically
        setText('');
        setTimeout(() => {
          const simulatedText = "The EV charging station at Main Street is broken.";
          setText(simulatedText);
          setIsRecording(false);
          Alert.alert("Demo Mode", "Real voice requires a custom build. Simulating input for now.");
        }, 1500);
      }
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Record Summary</Text>
      <Text style={{ marginBottom: 10 }}>Logged in as: <Text style={{ fontWeight: 'bold' }}>{username}</Text></Text>

      <View style={[styles.micPlaceholder, isRecording && styles.recordingActive]}>
        {isRecording ? <ActivityIndicator size="large" color="red" /> : <Text style={{ fontSize: 40 }}>🎤</Text>}
      </View>

      <Text style={styles.instructions}>
        {isRecording ? "Listening..." : "Tap to Record"}
      </Text>

      <TextInput
        style={styles.previewText}
        multiline
        value={text}
        onChangeText={setText}
        placeholder="Speech text will appear here..."
      />

      <View style={styles.buttonContainer}>
        <Button
          title={isRecording ? "Stop Recording" : "Start Recording"}
          onPress={toggleRecording}
          color={isRecording ? "red" : "#007AFF"}
        />
      </View>

      <Button
        title="Next: Review & Save"
        onPress={() => router.push({
          pathname: '/selection',
          params: { text: text, username: username }
        })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20, alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  micPlaceholder: { height: 100, width: 100, borderRadius: 50, backgroundColor: '#ddd', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  recordingActive: { backgroundColor: '#ffcccc', borderWidth: 2, borderColor: 'red' },
  instructions: { marginBottom: 10, color: '#666' },
  previewText: { width: '100%', height: 100, borderWidth: 1, borderColor: '#ccc', padding: 10, borderRadius: 5, marginBottom: 20, backgroundColor: '#f9f9f9' },
  buttonContainer: { width: '100%', marginBottom: 10 }
});