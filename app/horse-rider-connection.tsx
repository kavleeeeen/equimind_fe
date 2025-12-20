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
  Image,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../lib/api';

interface RiderProfile {
  riding_level?: string;
  years_riding?: string;
  discipline?: string;
  riding_goals?: string;
  connection_challenges?: string;
  connection_strengths?: string;
}

interface Horse {
  id: string;
  name: string;
  age?: string;
  time_together?: string;
  personality?: string;
  notes?: string;
  is_primary: boolean;
}

const MAX_HORSES = 5;

export default function HorseRiderConnection() {
  const router = useRouter();
  
  // Rider profile state
  const [ridingLevel, setRidingLevel] = useState('');
  const [yearsRiding, setYearsRiding] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [ridingGoals, setRidingGoals] = useState('');
  const [connectionChallenges, setConnectionChallenges] = useState('');
  const [connectionStrengths, setConnectionStrengths] = useState('');
  
  // Horses state
  const [horses, setHorses] = useState<Horse[]>([]);
  const [selectedHorse, setSelectedHorse] = useState<Horse | null>(null);
  
  // Horse form state (for add/edit modal)
  const [horseName, setHorseName] = useState('');
  const [horseAge, setHorseAge] = useState('');
  const [timeWithHorse, setTimeWithHorse] = useState('');
  const [horsePersonality, setHorsePersonality] = useState('');
  const [horseNotes, setHorseNotes] = useState('');
  
  // UI state
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showHorseModal, setShowHorseModal] = useState(false);
  const [editingHorse, setEditingHorse] = useState<Horse | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      
      // Load rider profile and horses in parallel
      const [profileRes, horsesRes] = await Promise.all([
        api.get('/rider-profile'),
        api.get('/horses')
      ]);
      
      const profile: RiderProfile | null = profileRes.data;
      if (profile) {
        setRidingLevel(profile.riding_level || '');
        setYearsRiding(profile.years_riding || '');
        setDiscipline(profile.discipline || '');
        setRidingGoals(profile.riding_goals || '');
        setConnectionChallenges(profile.connection_challenges || '');
        setConnectionStrengths(profile.connection_strengths || '');
      }
      
      const horseList: Horse[] = horsesRes.data || [];
      setHorses(horseList);
      
      // Select primary horse by default
      const primaryHorse = horseList.find(h => h.is_primary);
      if (primaryHorse) {
        setSelectedHorse(primaryHorse);
      }
    } catch (error: any) {
      console.log('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!ridingLevel) {
      Alert.alert('Required Field', 'Please fill in your riding level');
      return;
    }

    try {
      setIsSaving(true);
      
      const profileData: RiderProfile = {
        riding_level: ridingLevel || undefined,
        years_riding: yearsRiding || undefined,
        discipline: discipline || undefined,
        riding_goals: ridingGoals || undefined,
        connection_challenges: connectionChallenges || undefined,
        connection_strengths: connectionStrengths || undefined,
      };

      await api.post('/rider-profile', profileData);
      
      Alert.alert('Success', 'Your rider profile has been saved!');
    } catch (error: any) {
      console.error('Error saving profile:', error);
      Alert.alert('Error', error.response?.data?.detail || 'Failed to save profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const openAddHorseModal = () => {
    if (horses.length >= MAX_HORSES) {
      Alert.alert('Limit Reached', `You can only add up to ${MAX_HORSES} horses.`);
      return;
    }
    setEditingHorse(null);
    setHorseName('');
    setHorseAge('');
    setTimeWithHorse('');
    setHorsePersonality('');
    setHorseNotes('');
    setShowHorseModal(true);
  };

  const openEditHorseModal = (horse: Horse) => {
    setEditingHorse(horse);
    setHorseName(horse.name);
    setHorseAge(horse.age || '');
    setTimeWithHorse(horse.time_together || '');
    setHorsePersonality(horse.personality || '');
    setHorseNotes(horse.notes || '');
    setShowHorseModal(true);
  };

  const handleSaveHorse = async () => {
    if (!horseName.trim()) {
      Alert.alert('Required Field', "Please enter your horse's name");
      return;
    }

    try {
      setIsSaving(true);
      
      const horseData = {
        name: horseName.trim(),
        age: horseAge || undefined,
        time_together: timeWithHorse || undefined,
        personality: horsePersonality || undefined,
        notes: horseNotes || undefined,
      };

      if (editingHorse) {
        // Update existing horse
        await api.patch(`/horses/${editingHorse.id}`, horseData);
        Alert.alert('Success', `${horseName} has been updated!`);
      } else {
        // Create new horse
        await api.post('/horses', horseData);
        Alert.alert('Success', `${horseName} has been added!`);
      }
      
      setShowHorseModal(false);
      await loadData(); // Refresh the list
    } catch (error: any) {
      console.error('Error saving horse:', error);
      Alert.alert('Error', error.response?.data?.detail || 'Failed to save horse.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteHorse = (horse: Horse) => {
    Alert.alert(
      'Delete Horse',
      `Are you sure you want to remove ${horse.name} from your horses?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/horses/${horse.id}`);
              await loadData();
              if (selectedHorse?.id === horse.id) {
                setSelectedHorse(null);
              }
            } catch (error: any) {
              Alert.alert('Error', 'Failed to delete horse.');
            }
          },
        },
      ]
    );
  };

  const handleSetPrimary = async (horse: Horse) => {
    try {
      await api.post(`/horses/${horse.id}/set-primary`);
      await loadData();
      Alert.alert('Success', `${horse.name} is now your primary horse!`);
    } catch (error: any) {
      Alert.alert('Error', 'Failed to set primary horse.');
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1e293b" />
          </TouchableOpacity>
          <Text style={styles.title}>Horse-Rider Connection</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#14b8a6" />
          <Text style={styles.loadingText}>Loading your profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.title}>Horse-Rider Connection</Text>
        <View style={styles.placeholder} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView 
          style={styles.scrollView}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.introCard}>
            <Image 
              source={{ uri: 'https://customer-assets.emergentagent.com/job_mental-equestrian/artifacts/337ywfin_black horse head.png' }}
              style={styles.horseIcon}
              resizeMode="contain"
            />
            <Text style={styles.introTitle}>Build Your Partnership Profile</Text>
            <Text style={styles.introText}>
              Understanding your riding background and your horse's personality helps create a stronger bond.
            </Text>
          </View>

          {/* ========== ABOUT YOUR RIDING ========== */}
          <Text style={styles.sectionHeader}>About Your Riding</Text>

          <View style={styles.questionCard}>
            <Text style={styles.questionLabel}>Your Riding Level *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Beginner, Intermediate, Advanced"
              placeholderTextColor="#94a3b8"
              value={ridingLevel}
              onChangeText={setRidingLevel}
            />
          </View>

          <View style={styles.questionCard}>
            <Text style={styles.questionLabel}>Years of Riding Experience</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., 5 years"
              placeholderTextColor="#94a3b8"
              value={yearsRiding}
              onChangeText={setYearsRiding}
            />
          </View>

          <View style={styles.questionCard}>
            <Text style={styles.questionLabel}>Primary Discipline</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Dressage, Jumping, Trail, Western"
              placeholderTextColor="#94a3b8"
              value={discipline}
              onChangeText={setDiscipline}
            />
          </View>

          <View style={styles.questionCard}>
            <Text style={styles.questionLabel}>Your Riding Goals</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="What do you hope to achieve with your riding?"
              placeholderTextColor="#94a3b8"
              value={ridingGoals}
              onChangeText={setRidingGoals}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* ========== MY HORSES SECTION ========== */}
          <Text style={styles.sectionHeader}>About Your Horse</Text>
          
          <View style={styles.myHorsesCard}>
            <View style={styles.myHorsesHeader}>
              <Text style={styles.myHorsesTitle}>🐴 My Horses</Text>
              <Text style={styles.horseCount}>{horses.length}/{MAX_HORSES}</Text>
            </View>
            
            {horses.length === 0 ? (
              <Text style={styles.noHorsesText}>
                No horses added yet. Add your first horse below!
              </Text>
            ) : (
              <View style={styles.horsesList}>
                {horses.map((horse) => (
                  <View key={horse.id} style={styles.horseItem}>
                    <TouchableOpacity 
                      style={[
                        styles.horseInfo,
                        selectedHorse?.id === horse.id && styles.horseInfoSelected
                      ]}
                      onPress={() => setSelectedHorse(horse)}
                    >
                      <View style={styles.horseNameRow}>
                        {horse.is_primary && (
                          <Ionicons name="star" size={16} color="#f59e0b" style={styles.starIcon} />
                        )}
                        <Text style={styles.horseNameText}>{horse.name}</Text>
                      </View>
                      {horse.age && <Text style={styles.horseDetail}>Age: {horse.age}</Text>}
                    </TouchableOpacity>
                    
                    <View style={styles.horseActions}>
                      <TouchableOpacity 
                        onPress={() => router.push({
                          pathname: '/horse-progress',
                          params: { horseId: horse.id, horseName: horse.name }
                        })}
                        style={styles.actionButton}
                      >
                        <Ionicons name="stats-chart" size={20} color="#6366f1" />
                      </TouchableOpacity>
                      {!horse.is_primary && (
                        <TouchableOpacity 
                          onPress={() => handleSetPrimary(horse)}
                          style={styles.actionButton}
                        >
                          <Ionicons name="star-outline" size={20} color="#f59e0b" />
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity 
                        onPress={() => openEditHorseModal(horse)}
                        style={styles.actionButton}
                      >
                        <Ionicons name="pencil" size={20} color="#14b8a6" />
                      </TouchableOpacity>
                      <TouchableOpacity 
                        onPress={() => handleDeleteHorse(horse)}
                        style={styles.actionButton}
                      >
                        <Ionicons name="trash-outline" size={20} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
            
            <TouchableOpacity 
              style={[
                styles.addHorseButton,
                horses.length >= MAX_HORSES && styles.addHorseButtonDisabled
              ]}
              onPress={openAddHorseModal}
              disabled={horses.length >= MAX_HORSES}
            >
              <Ionicons name="add-circle" size={24} color={horses.length >= MAX_HORSES ? "#94a3b8" : "#14b8a6"} />
              <Text style={[
                styles.addHorseText,
                horses.length >= MAX_HORSES && styles.addHorseTextDisabled
              ]}>
                Add a Horse
              </Text>
            </TouchableOpacity>
          </View>

          {/* ========== YOUR PARTNERSHIP ========== */}
          <Text style={styles.sectionHeader}>Your Partnership</Text>

          <View style={styles.questionCard}>
            <Text style={styles.questionLabel}>Connection Challenges</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="What challenges do you face in your partnership?"
              placeholderTextColor="#94a3b8"
              value={connectionChallenges}
              onChangeText={setConnectionChallenges}
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.questionCard}>
            <Text style={styles.questionLabel}>Connection Strengths</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="What are the strengths of your partnership?"
              placeholderTextColor="#94a3b8"
              value={connectionStrengths}
              onChangeText={setConnectionStrengths}
              multiline
              numberOfLines={3}
            />
          </View>

          <TouchableOpacity 
            style={[styles.saveButton, isSaving && styles.saveButtonDisabled]} 
            onPress={handleSaveProfile}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Ionicons name="checkmark-circle" size={24} color="#ffffff" />
            )}
            <Text style={styles.saveButtonText}>
              {isSaving ? 'Saving...' : 'Save Rider Profile'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ========== ADD/EDIT HORSE MODAL ========== */}
      <Modal
        visible={showHorseModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowHorseModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowHorseModal(false)}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {editingHorse ? 'Edit Horse' : 'Add Horse'}
            </Text>
            <TouchableOpacity onPress={handleSaveHorse} disabled={isSaving}>
              <Text style={[styles.modalSave, isSaving && styles.modalSaveDisabled]}>
                {isSaving ? 'Saving...' : 'Save'}
              </Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView 
            style={styles.modalContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Horse's Name *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter horse's name"
                placeholderTextColor="#94a3b8"
                value={horseName}
                onChangeText={setHorseName}
                autoFocus
              />
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Horse's Age</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g., 8 years old"
                placeholderTextColor="#94a3b8"
                value={horseAge}
                onChangeText={setHorseAge}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Time Together</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="How long have you been riding this horse?"
                placeholderTextColor="#94a3b8"
                value={timeWithHorse}
                onChangeText={setTimeWithHorse}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Horse's Personality</Text>
              <TextInput
                style={[styles.modalInput, styles.modalTextArea]}
                placeholder="Describe your horse's temperament and personality"
                placeholderTextColor="#94a3b8"
                value={horsePersonality}
                onChangeText={setHorsePersonality}
                multiline
                numberOfLines={4}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Additional Notes</Text>
              <TextInput
                style={[styles.modalInput, styles.modalTextArea]}
                placeholder="Any other notes about this horse"
                placeholderTextColor="#94a3b8"
                value={horseNotes}
                onChangeText={setHorseNotes}
                multiline
                numberOfLines={3}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
    color: '#000000',
    flex: 1,
    textAlign: 'center',
  },
  placeholder: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#375B50',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: 24,
  },
  introCard: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#375B50',
    alignItems: 'center',
  },
  horseIcon: {
    width: 48,
    height: 48,
    marginBottom: 12,
  },
  introTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000000',
    marginTop: 12,
    marginBottom: 8,
    textAlign: 'center',
  },
  introText: {
    fontSize: 14,
    color: '#000000',
    lineHeight: 22,
    textAlign: 'center',
  },
  sectionHeader: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 16,
    marginTop: 8,
  },
  questionCard: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#375B50',
  },
  questionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#000000',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  
  // My Horses Section
  myHorsesCard: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#14b8a6',
  },
  myHorsesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  myHorsesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000000',
  },
  horseCount: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '600',
  },
  noHorsesText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginVertical: 16,
    fontStyle: 'italic',
  },
  horsesList: {
    marginBottom: 16,
  },
  horseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  horseInfo: {
    flex: 1,
    padding: 12,
  },
  horseInfoSelected: {
    backgroundColor: '#d1fae5',
    borderRadius: 8,
  },
  horseNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  starIcon: {
    marginRight: 6,
  },
  horseNameText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  horseDetail: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
  },
  horseActions: {
    flexDirection: 'row',
    paddingRight: 8,
  },
  actionButton: {
    padding: 8,
  },
  addHorseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: '#14b8a6',
    borderRadius: 8,
    borderStyle: 'dashed',
  },
  addHorseButtonDisabled: {
    borderColor: '#94a3b8',
  },
  addHorseText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#14b8a6',
    marginLeft: 8,
  },
  addHorseTextDisabled: {
    color: '#94a3b8',
  },
  
  // Save Button
  saveButton: {
    flexDirection: 'row',
    backgroundColor: '#14b8a6',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    marginBottom: 32,
  },
  saveButtonDisabled: {
    backgroundColor: '#6ee7d7',
  },
  saveButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginLeft: 12,
  },
  
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#A7D2BB',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#375B50',
    backgroundColor: '#ffffff',
  },
  modalCancel: {
    fontSize: 16,
    color: '#64748b',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000000',
  },
  modalSave: {
    fontSize: 16,
    fontWeight: '600',
    color: '#14b8a6',
  },
  modalSaveDisabled: {
    color: '#94a3b8',
  },
  modalContent: {
    flex: 1,
    padding: 24,
  },
  modalField: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#375B50',
  },
  modalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 12,
  },
  modalInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#000000',
  },
  modalTextArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
});
