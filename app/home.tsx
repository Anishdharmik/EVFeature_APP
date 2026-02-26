import React, { useEffect, useState, useRef } from 'react';
import { TouchableOpacity } from 'react-native';
import {
  View,
  Text,
  Button,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  NativeModules,
  NativeEventEmitter,
  PermissionsAndroid,
  Platform,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';

const { OfflineSpeech } = NativeModules;
const speechEmitter = new NativeEventEmitter(OfflineSpeech);

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const username = Array.isArray(params.username)
    ? params.username[0]
    : params.username || 'Anonymous';

  const [text, setText] = useState('');
  const [isRecording, setIsRecording] = useState(false);

  // Holds permanently committed transcript
  const finalTextRef = useRef<string>('');

  // =============================
  // Speech Event Listeners
  // =============================
  useEffect(() => {
    const resultSub = speechEmitter.addListener(
      'onSpeechResult',
      (data: string) => {
        if (!data?.trim()) return;

        finalTextRef.current =
          finalTextRef.current +
          (finalTextRef.current ? ' ' : '') +
          data.trim();

        setText(finalTextRef.current);
      }
    );

    return () => {
      resultSub.remove();
    };
  }, []);

  // =============================
  // Permission Request
  // =============================
  const requestMicPermission = async () => {
    if (Platform.OS !== 'android') return true;

    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
    );

    if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
      Alert.alert('Microphone permission is required.');
      return false;
    }

    return true;
  };

  // =============================
  // Toggle Recording
  // =============================
  const toggleRecording = async () => {
    const hasPermission = await requestMicPermission();
    if (!hasPermission) return;

    try {
      if (isRecording) {
        OfflineSpeech.stopListening();
        setIsRecording(false);
      } else {
        // Reset transcript for new recording session (optional)
        finalTextRef.current = '';
        setText('');

        OfflineSpeech.startListening('en-US');
        setIsRecording(true);
      }
    } catch (error) {
      console.log('Speech error:', error);
      setIsRecording(false);
    }
  };

  // =============================
  // Navigation
  // =============================
  const handleNext = () => {
    router.push({
      pathname: '/selection',
      params: { text, username },
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Record Summary</Text>

      <Text style={styles.userText}>
        Logged in as: <Text style={styles.bold}>{username}</Text>
      </Text>

      <TouchableOpacity
        style={[
          styles.micContainer,
          isRecording && styles.recordingActive,
        ]}
        onPressIn={async () => {
          const hasPermission = await requestMicPermission();
          if (!hasPermission) return;

          OfflineSpeech.startListening('en-US');
          setIsRecording(true);
        }}
        onPressOut={() => {
          OfflineSpeech.stopListening();
          setIsRecording(false);
        }}
      >
        {isRecording ? (
          <ActivityIndicator size="large" color="red" />
        ) : (
          <Text style={styles.micIcon}>🎤</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.statusText}>
        {isRecording ? 'Listening...' : 'Hold to Record'}
      </Text>

      <TextInput
        style={styles.textInput}
        multiline
        value={text}
        onChangeText={setText}
        placeholder="Speech text will appear here..."
      />

      

      <Button title="Next" onPress={handleNext} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  userText: {
    marginBottom: 10,
  },
  bold: {
    fontWeight: 'bold',
  },
  micContainer: {
    height: 100,
    width: 100,
    borderRadius: 50,
    backgroundColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  recordingActive: {
    backgroundColor: '#ffcccc',
    borderWidth: 2,
    borderColor: 'red',
  },
  micIcon: {
    fontSize: 40,
  },
  statusText: {
    marginBottom: 10,
    color: '#666',
  },
  textInput: {
    width: '100%',
    height: 120,
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    borderRadius: 5,
    marginBottom: 20,
    backgroundColor: '#f9f9f9',
  },
  buttonWrapper: {
    width: '100%',
    marginBottom: 10,
  },
});