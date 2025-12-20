import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../lib/api';

interface Horse {
  id: string;
  name: string;
  is_primary: boolean;
}

export default function PreRide() {
  const router = useRouter();
  const [rideType, setRideType] = useState('training');
  const [riderName, setRiderName] = useState('');
  const [anxietyLevel, setAnxietyLevel] = useState(5);
  const [confidenceLevel, setConfidenceLevel] = useState(5);
  const [notes, setNotes] = useState('');
  // Horse selection
  const [horses, setHorses] = useState<Horse[]>([]);
  const [selectedHorseId, setSelectedHorseId] = useState<string | null>(null);
  const [loadingHorses, setLoadingHorses] = useState(true);
  // Horse information
  const [horseEnergyLevel, setHorseEnergyLevel] = useState(5);
  const [horseFocusLevel, setHorseFocusLevel] = useState(5);
  const [horseResponsiveness, setHorseResponsiveness] = useState(5);
  const [horseName, setHorseName] = useState('');
  const [horseNotes, setHorseNotes] = useState('');
  const [riderEnergyLevel, setRiderEnergyLevel] = useState(5);
  const [loading, setLoading] = useState(false);

  // Load user's horses on mount
  useEffect(() => {
    loadHorses();
  }, []);

  const loadHorses = async () => {
    try {
      setLoadingHorses(true);
      const response = await api.get('/horses');
      const horseList: Horse[] = response.data || [];
      setHorses(horseList);
      
      // Auto-select primary horse
      const primaryHorse = horseList.find(h => h.is_primary);
      if (primaryHorse) {
        setSelectedHorseId(primaryHorse.id);
        setHorseName(primaryHorse.name);
      }
    } catch (error) {
      console.log('Error loading horses:', error);
    } finally {
      setLoadingHorses(false);
    }
  };

  const handleHorseSelect = (horse: Horse) => {
    setSelectedHorseId(horse.id);
    setHorseName(horse.name);
  };

  const rideTypes = [
    { id: 'training', label: 'Training', icon: 'school' },
    { id: 'competition', label: 'Competition', icon: 'trophy' },
    { id: 'trail', label: 'Trail', icon: 'trail-sign' },
    { id: 'lesson', label: 'Lesson', icon: 'book' },
  ];

  const handleStartSession = async () => {
    setLoading(true);
    try {
      await api.post('/sessions', {
        session_type: 'pre-ride',
        ride_type: rideType,
        rider_name: riderName || null,
        anxiety_level: anxietyLevel,
        confidence_level: confidenceLevel,
        rider_energy_level: riderEnergyLevel,
        notes: notes || null,
        horse_id: selectedHorseId || null,  // Link to horse profile
        horse_name: horseName || null,
        horse_energy_level: horseEnergyLevel,
        horse_focus_level: horseFocusLevel,
        horse_responsiveness: horseResponsiveness,
        horse_notes: horseNotes || null,
      });
      const horseMsg = horseName ? ` with ${horseName}` : '';
      Alert.alert('Success', `Pre-ride session created${horseMsg}!`, [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create session');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#f1f5f9" />
        </TouchableOpacity>
        <Text style={styles.title}>Pre-Ride Preparation</Text>
        <View style={styles.placeholder} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView style={styles.scrollView}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ride Type</Text>
            <View style={styles.rideTypeGrid}>
              {rideTypes.map((type) => (
                <TouchableOpacity
                  key={type.id}
                  style={[
                    styles.rideTypeButton,
                    rideType === type.id && styles.rideTypeButtonActive,
                  ]}
                  onPress={() => setRideType(type.id)}
                >
                  <Ionicons
                    name={type.icon as any}
                    size={28}
                    color={rideType === type.id ? "#ffffff" : "#000000"}
                  />
                  <Text
                    style={[
                      styles.rideTypeLabel,
                      rideType === type.id && styles.rideTypeLabelActive,
                    ]}
                  >
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.divider} />
          <Text style={styles.sectionHeader}>ABOUT YOUR RIDING</Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Rider's Name (Optional)</Text>
            <TextInput
              style={styles.horseNameInput}
              placeholder="Enter your name..."
              placeholderTextColor="#64748b"
              value={riderName}
              onChangeText={setRiderName}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Anxiety Level: {anxietyLevel}/10</Text>
            <View style={styles.sliderContainer}>
              <View style={styles.scaleButtons}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((level) => (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.scaleButton,
                      anxietyLevel === level && styles.scaleButtonActive,
                    ]}
                    onPress={() => setAnxietyLevel(level)}
                  >
                    <Text
                      style={[
                        styles.scaleButtonText,
                        anxietyLevel === level && styles.scaleButtonTextActive,
                      ]}
                    >
                      {level}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.scaleLabels}>
                <Text style={styles.scaleLabel}>Low</Text>
                <Text style={styles.scaleLabel}>High</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Confidence Level: {confidenceLevel}/10</Text>
            <View style={styles.sliderContainer}>
              <View style={styles.scaleButtons}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((level) => (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.scaleButton,
                      confidenceLevel === level && styles.scaleButtonActive,
                    ]}
                    onPress={() => setConfidenceLevel(level)}
                  >
                    <Text
                      style={[
                        styles.scaleButtonText,
                        confidenceLevel === level && styles.scaleButtonTextActive,
                      ]}
                    >
                      {level}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.scaleLabels}>
                <Text style={styles.scaleLabel}>Low</Text>
                <Text style={styles.scaleLabel}>High</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Energy Level: {riderEnergyLevel}/10</Text>
            <View style={styles.sliderContainer}>
              <View style={styles.scaleButtons}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((level) => (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.scaleButton,
                      riderEnergyLevel === level && styles.scaleButtonActive,
                    ]}
                    onPress={() => setRiderEnergyLevel(level)}
                  >
                    <Text
                      style={[
                        styles.scaleButtonText,
                        riderEnergyLevel === level && styles.scaleButtonTextActive,
                      ]}
                    >
                      {level}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.scaleLabels}>
                <Text style={styles.scaleLabel}>Low</Text>
                <Text style={styles.scaleLabel}>High</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Rider Notes (Optional)</Text>
            <TextInput
              style={styles.notesInput}
              placeholder="Set your intention, goals, or any thoughts..."
              placeholderTextColor="#000000"
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={4}
            />
          </View>

          <View style={styles.divider} />
          <Text style={styles.sectionHeader}>ABOUT YOUR HORSE</Text>

          {/* Horse Selection */}
          {loadingHorses ? (
            <View style={styles.loadingHorses}>
              <ActivityIndicator size="small" color="#14b8a6" />
              <Text style={styles.loadingHorsesText}>Loading your horses...</Text>
            </View>
          ) : horses.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Select Your Horse</Text>
              <View style={styles.horseSelector}>
                {horses.map((horse) => (
                  <TouchableOpacity
                    key={horse.id}
                    style={[
                      styles.horseOption,
                      selectedHorseId === horse.id && styles.horseOptionSelected,
                    ]}
                    onPress={() => handleHorseSelect(horse)}
                  >
                    {horse.is_primary && (
                      <Ionicons name="star" size={14} color="#f59e0b" style={styles.horseStar} />
                    )}
                    <Text style={[
                      styles.horseOptionText,
                      selectedHorseId === horse.id && styles.horseOptionTextSelected,
                    ]}>
                      {horse.name}
                    </Text>
                    {selectedHorseId === horse.id && (
                      <Ionicons name="checkmark-circle" size={20} color="#14b8a6" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity 
                style={styles.manageHorsesLink}
                onPress={() => router.push('/horse-rider-connection')}
              >
                <Text style={styles.manageHorsesText}>Manage Horses</Text>
                <Ionicons name="chevron-forward" size={16} color="#14b8a6" />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.section}>
              <View style={styles.noHorsesCard}>
                <Ionicons name="alert-circle-outline" size={24} color="#64748b" />
                <Text style={styles.noHorsesText}>No horses added yet</Text>
                <TouchableOpacity 
                  style={styles.addHorseLink}
                  onPress={() => router.push('/horse-rider-connection')}
                >
                  <Text style={styles.addHorseLinkText}>Add your horses</Text>
                  <Ionicons name="arrow-forward" size={16} color="#14b8a6" />
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Horse's Name {horses.length > 0 ? '' : '(Optional)'}</Text>
            <TextInput
              style={styles.horseNameInput}
              placeholder="Enter your horse's name..."
              placeholderTextColor="#64748b"
              value={horseName}
              onChangeText={setHorseName}
              editable={horses.length === 0}
            />
            {horses.length > 0 && (
              <Text style={styles.horseNameHint}>Auto-filled from selected horse</Text>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Horse Energy Level: {horseEnergyLevel}/10</Text>
            <View style={styles.sliderContainer}>
              <View style={styles.scaleButtons}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((level) => (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.scaleButton,
                      horseEnergyLevel === level && styles.scaleButtonActive,
                    ]}
                    onPress={() => setHorseEnergyLevel(level)}
                  >
                    <Text
                      style={[
                        styles.scaleButtonText,
                        horseEnergyLevel === level && styles.scaleButtonTextActive,
                      ]}
                    >
                      {level}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.scaleLabels}>
                <Text style={styles.scaleLabel}>Low</Text>
                <Text style={styles.scaleLabel}>High</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Horse Focus Level: {horseFocusLevel}/10</Text>
            <View style={styles.sliderContainer}>
              <View style={styles.scaleButtons}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((level) => (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.scaleButton,
                      horseFocusLevel === level && styles.scaleButtonActive,
                    ]}
                    onPress={() => setHorseFocusLevel(level)}
                  >
                    <Text
                      style={[
                        styles.scaleButtonText,
                        horseFocusLevel === level && styles.scaleButtonTextActive,
                      ]}
                    >
                      {level}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.scaleLabels}>
                <Text style={styles.scaleLabel}>Distracted</Text>
                <Text style={styles.scaleLabel}>Focused</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Horse Responsiveness: {horseResponsiveness}/10</Text>
            <View style={styles.sliderContainer}>
              <View style={styles.scaleButtons}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((level) => (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.scaleButton,
                      horseResponsiveness === level && styles.scaleButtonActive,
                    ]}
                    onPress={() => setHorseResponsiveness(level)}
                  >
                    <Text
                      style={[
                        styles.scaleButtonText,
                        horseResponsiveness === level && styles.scaleButtonTextActive,
                      ]}
                    >
                      {level}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.scaleLabels}>
                <Text style={styles.scaleLabel}>Low</Text>
                <Text style={styles.scaleLabel}>High</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Horse Notes (Optional)</Text>
            <TextInput
              style={styles.notesInput}
              placeholder="How is your horse feeling today? Any observations..."
              placeholderTextColor="#000000"
              value={horseNotes}
              onChangeText={setHorseNotes}
              multiline
              numberOfLines={4}
            />
          </View>

          <TouchableOpacity
            style={[styles.startButton, loading && styles.startButtonDisabled]}
            onPress={handleStartSession}
            disabled={loading}
          >
            <Text style={styles.startButtonText}>
              {loading ? 'Creating Session...' : 'Start Pre-Ride Session'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#A7D2BB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    paddingTop: 8,
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  placeholder: {
    width: 40,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: 24,
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 32,
  },
  sectionHeader: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 24,
    textAlign: 'center',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  rideTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  rideTypeButton: {
    width: '48%',
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    margin: '1%',
    borderWidth: 2,
    borderColor: '#375B50',
  },
  rideTypeButtonActive: {
    borderColor: '#375B50',
    backgroundColor: '#375B50',
  },
  rideTypeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000000',
    marginTop: 8,
  },
  rideTypeLabelActive: {
    color: '#ffffff',
  },
  helperText: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 12,
  },
  contextButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  contextButton: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#3b82f6',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  contextButtonActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#2563eb',
  },
  contextButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#3b82f6',
  },
  contextButtonTextActive: {
    color: '#ffffff',
  },
  sliderContainer: {
    marginTop: 8,
  },
  scaleButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scaleButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#375B50',
  },
  scaleButtonActive: {
    backgroundColor: '#375B50',
    borderColor: '#000000',
  },
  scaleButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#000000',
  },
  scaleButtonTextActive: {
    color: '#ffffff',
  },
  scaleLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  scaleLabel: {
    fontSize: 12,
    color: '#000000',
  },
  horseNameInput: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    color: '#1e293b',
    fontSize: 16,
    fontWeight: '600',
    borderWidth: 1,
    borderColor: '#375B50',
  },
  notesInput: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    color: '#1e293b',
    fontSize: 14,
    minHeight: 120,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: '#375B50',
  },
  startButton: {
    flexDirection: 'row',
    backgroundColor: '#375B50',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    marginBottom: 32,
  },
  startButtonDisabled: {
    opacity: 0.6,
  },
  startButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  // Horse selector styles
  loadingHorses: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 16,
  },
  loadingHorsesText: {
    marginLeft: 12,
    color: '#64748b',
    fontSize: 14,
  },
  horseSelector: {
    gap: 8,
  },
  horseOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#e2e8f0',
  },
  horseOptionSelected: {
    borderColor: '#14b8a6',
    backgroundColor: '#f0fdfa',
  },
  horseStar: {
    marginRight: 6,
  },
  horseOptionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#1e293b',
  },
  horseOptionTextSelected: {
    color: '#0f766e',
    fontWeight: '600',
  },
  manageHorsesLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingVertical: 8,
  },
  manageHorsesText: {
    color: '#14b8a6',
    fontSize: 14,
    fontWeight: '600',
  },
  noHorsesCard: {
    backgroundColor: '#f8fafc',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
  },
  noHorsesText: {
    color: '#64748b',
    fontSize: 14,
    marginTop: 8,
    marginBottom: 12,
  },
  addHorseLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addHorseLinkText: {
    color: '#14b8a6',
    fontSize: 14,
    fontWeight: '600',
  },
  horseNameHint: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 6,
    fontStyle: 'italic',
  },
});
