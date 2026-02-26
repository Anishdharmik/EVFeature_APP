import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Button, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

// YOUR GOOGLE SCRIPT URL
const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbxTxXOrG6-qNDYhCC1R8egnYx7wlvSD21d-lZOKrtH8zExBoEJW5SNBS8sIcBu7r0l6/exec";

export default function SelectionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // Extract passed params
  const initialText = Array.isArray(params.text) ? params.text[0] : (params.text || '');
  const initialUsername = Array.isArray(params.username) ? params.username[0] : (params.username || '');

  // State for Form Data
  const [summary, setSummary] = useState(initialText);
  // Auto-fill Reporter Name
  const [reporter, setReporter] = useState(initialUsername);

  const [selectedFeature, setSelectedFeature] = useState('');
  const [selectedScenario, setSelectedScenario] = useState<any>(null);

  // State for Data from Sheet
  const [loading, setLoading] = useState(true);
  const [sheetData, setSheetData] = useState<any[]>([]);
  const [uniqueFeatures, setUniqueFeatures] = useState<string[]>([]);

  // State for Modals
  const [showFeatureModal, setShowFeatureModal] = useState(false);
  const [showScenarioModal, setShowScenarioModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // 1. Fetch Data on Load
  useEffect(() => {
    fetch(WEB_APP_URL)
      .then(response => response.json())
      .then(data => {
        setSheetData(data);
        const features = [...new Set(data.map((item: any) => item.feature))];
        setUniqueFeatures(features as string[]);
        setLoading(false);
      })
      .catch(error => {
        alert("Failed to load data from Sheet");
        setLoading(false);
      });
  }, []);

  // Filter scenarios based on selected feature
  const filteredScenarios = sheetData.filter(item => item.feature === selectedFeature);

  // 2. Handle Save
  const handleSavePress = () => {
    if (!selectedFeature || !selectedScenario || !reporter) {
      alert("Please select a Feature, Scenario, and enter your Name.");
      return;
    }
    setShowConfirmModal(true);
  };

  // 3. Send Data to Google Sheet
  const confirmUpload = () => {
    if (!selectedScenario) return;

    setShowConfirmModal(false);
    setLoading(true);

    const payload = {
      action: 'update',
      feature: selectedFeature,
      scenarioNumber: selectedScenario.scenarioNumber,
      summary: summary,
      reporter: reporter
    };

    fetch(WEB_APP_URL, {
      method: 'POST',
      body: JSON.stringify(payload)
    })
      .then(response => response.json())
      .then(result => {
        setLoading(false);
        if (result.status === 'success') {
          alert("Sheet updated successfully!");

          // --- CHANGED HERE ---
          // Go back to HOME (Recording) instead of Login
          // Pass the username back so they stay logged in
          router.push({
            pathname: '/home',
            params: { username: reporter }
          });

        } else {
          alert("Update failed: " + result.message);
        }
      })
      .catch(error => {
        setLoading(false);
        alert("Network request failed");
      });
  };

  return (
    <View style={styles.container}>
      {loading && <ActivityIndicator size="large" color="#0000ff" style={styles.loader} />}

      <Text style={styles.label}>1. Select Feature</Text>
      <TouchableOpacity style={styles.dropdown} onPress={() => setShowFeatureModal(true)}>
        <Text>{selectedFeature || "Tap to select Feature..."}</Text>
      </TouchableOpacity>

      <Text style={styles.label}>2. Select Scenario</Text>
      <TouchableOpacity
        style={[styles.dropdown, !selectedFeature && styles.disabled]}
        onPress={() => selectedFeature && setShowScenarioModal(true)}
      >
        <Text numberOfLines={1}>
          {selectedScenario ? `[#${selectedScenario.scenarioNumber}] ${selectedScenario.scenario}` : "Tap to select Scenario..."}
        </Text>
      </TouchableOpacity>

      <Text style={styles.label}>3. Edit Summary</Text>
      <TextInput
        style={[styles.input, { height: 80 }]}
        multiline
        value={summary}
        onChangeText={setSummary}
      />

      <Text style={styles.label}>4. Reporter Name</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter your name"
        value={reporter}
        onChangeText={setReporter}
      />

      <Button title="Save Data" onPress={handleSavePress} />

      {/* --- FEATURE SELECTION MODAL --- */}
      <Modal visible={showFeatureModal} animationType="slide">
        <View style={styles.modalContainer}>
          <Text style={styles.modalTitle}>Choose a Feature</Text>
          <ScrollView>
            {uniqueFeatures.map((feat, index) => (
              <TouchableOpacity key={index} style={styles.modalItem} onPress={() => {
                setSelectedFeature(feat);
                setSelectedScenario(null);
                setShowFeatureModal(false);
              }}>
                <Text>{feat}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Button title="Close" onPress={() => setShowFeatureModal(false)} />
        </View>
      </Modal>

      {/* --- SCENARIO SELECTION MODAL --- */}
      <Modal visible={showScenarioModal} animationType="slide">
        <View style={styles.modalContainer}>
          <Text style={styles.modalTitle}>Choose a Scenario</Text>
          <ScrollView>
            {filteredScenarios.map((item, index) => (
              <TouchableOpacity key={index} style={styles.modalItem} onPress={() => {
                setSelectedScenario(item);
                setShowScenarioModal(false);
              }}>
                <Text style={{ fontWeight: 'bold' }}>#{item?.scenarioNumber}</Text>
                <Text>{item?.scenario}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Button title="Close" onPress={() => setShowScenarioModal(false)} />
        </View>
      </Modal>

      {/* --- CONFIRMATION POPUP --- */}
      <Modal visible={showConfirmModal} transparent={true} animationType="fade">
        <View style={styles.popupOverlay}>
          <View style={styles.popup}>
            <Text style={styles.popupTitle}>Confirm Update</Text>
            {selectedScenario && (
              <>
                <Text>Feature: {selectedFeature}</Text>
                <Text>Scenario #: {selectedScenario.scenarioNumber}</Text>
                <Text style={{ fontWeight: 'bold' }}>Reporter: {reporter}</Text>
                <Text>Summary: {summary}</Text>
              </>
            )}
            <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 20 }}>
              <Button title="Cancel" onPress={() => setShowConfirmModal(false)} color="red" />
              <Button title="OK" onPress={confirmUpload} />
            </View>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  label: { fontWeight: 'bold', marginTop: 15, marginBottom: 5 },
  input: { borderWidth: 1, borderColor: '#ccc', padding: 10, borderRadius: 5, backgroundColor: '#f9f9f9' },
  dropdown: { borderWidth: 1, borderColor: '#888', padding: 15, borderRadius: 5, backgroundColor: '#eee' },
  disabled: { opacity: 0.5 },
  loader: { position: 'absolute', top: 50, right: 20 },
  modalContainer: { flex: 1, padding: 30, paddingTop: 60 },
  modalTitle: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  modalItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
  popupOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  popup: { width: '80%', backgroundColor: 'white', padding: 20, borderRadius: 10, elevation: 5 },
  popupTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' }
});