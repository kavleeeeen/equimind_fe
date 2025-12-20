import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../lib/api';

interface HorseStats {
  horse_name: string;
  horse_id: string;
  total_sessions: number;
  completed_sessions: number;
  has_enough_data: boolean;
  message?: string;
  ride_type_breakdown: { [key: string]: number };
  averages: {
    anxiety: number | null;
    confidence: number | null;
    horse_energy: number | null;
    horse_focus: number | null;
  };
  trends: {
    anxiety?: string;
    confidence?: string;
  };
  recent_sessions: Array<{
    id: string;
    date: string;
    ride_type: string;
    anxiety_level: number;
    confidence_level: number;
    horse_energy_level: number;
    horse_focus_level: number;
    completed: boolean;
  }>;
}

export default function HorseProgress() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const horseId = params.horseId as string;
  const horseName = params.horseName as string;

  const [stats, setStats] = useState<HorseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (horseId) {
      loadStats();
    }
  }, [horseId]);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/horses/${horseId}/stats`);
      setStats(response.data);
    } catch (err: any) {
      console.error('Error loading horse stats:', err);
      setError(err.response?.data?.detail || 'Failed to load statistics');
    } finally {
      setLoading(false);
    }
  };

  const getTrendIcon = (trend: string | undefined) => {
    switch (trend) {
      case 'improving':
        return { name: 'trending-up', color: '#10b981' };
      case 'declining':
      case 'increasing':
        return { name: 'trending-down', color: '#ef4444' };
      default:
        return { name: 'remove', color: '#64748b' };
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1e293b" />
          </TouchableOpacity>
          <Text style={styles.title}>Progress</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#14b8a6" />
          <Text style={styles.loadingText}>Loading statistics...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1e293b" />
          </TouchableOpacity>
          <Text style={styles.title}>Progress</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={48} color="#ef4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadStats}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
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
        <Text style={styles.title}>{stats?.horse_name || horseName}'s Progress</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView}>
        {/* Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryIcon}>
            <Ionicons name="analytics" size={32} color="#14b8a6" />
          </View>
          <Text style={styles.summaryTitle}>Session Summary</Text>
          <View style={styles.summaryStats}>
            <View style={styles.summaryStatItem}>
              <Text style={styles.summaryStatNumber}>{stats?.total_sessions || 0}</Text>
              <Text style={styles.summaryStatLabel}>Total Sessions</Text>
            </View>
            <View style={styles.summaryStatDivider} />
            <View style={styles.summaryStatItem}>
              <Text style={styles.summaryStatNumber}>{stats?.completed_sessions || 0}</Text>
              <Text style={styles.summaryStatLabel}>Completed</Text>
            </View>
          </View>
        </View>

        {!stats?.has_enough_data ? (
          <View style={styles.noDataCard}>
            <Ionicons name="information-circle-outline" size={32} color="#64748b" />
            <Text style={styles.noDataTitle}>Need More Data</Text>
            <Text style={styles.noDataText}>
              {stats?.message || 'Complete at least 2 sessions to see trends and statistics.'}
            </Text>
            <TouchableOpacity 
              style={styles.startSessionButton}
              onPress={() => router.push('/pre-ride')}
            >
              <Ionicons name="play-circle" size={20} color="#ffffff" />
              <Text style={styles.startSessionText}>Start a Session</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Averages Card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Average Metrics</Text>
              <View style={styles.metricsGrid}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>Your Anxiety</Text>
                  <Text style={styles.metricValue}>
                    {stats?.averages.anxiety?.toFixed(1) || '-'}/10
                  </Text>
                  {stats?.trends.anxiety && (
                    <View style={styles.trendBadge}>
                      <Ionicons 
                        name={getTrendIcon(stats.trends.anxiety).name as any} 
                        size={14} 
                        color={getTrendIcon(stats.trends.anxiety).color} 
                      />
                      <Text style={[
                        styles.trendText,
                        { color: getTrendIcon(stats.trends.anxiety).color }
                      ]}>
                        {stats.trends.anxiety}
                      </Text>
                    </View>
                  )}
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>Your Confidence</Text>
                  <Text style={styles.metricValue}>
                    {stats?.averages.confidence?.toFixed(1) || '-'}/10
                  </Text>
                  {stats?.trends.confidence && (
                    <View style={styles.trendBadge}>
                      <Ionicons 
                        name={getTrendIcon(stats.trends.confidence).name as any} 
                        size={14} 
                        color={getTrendIcon(stats.trends.confidence).color} 
                      />
                      <Text style={[
                        styles.trendText,
                        { color: getTrendIcon(stats.trends.confidence).color }
                      ]}>
                        {stats.trends.confidence}
                      </Text>
                    </View>
                  )}
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>Horse Energy</Text>
                  <Text style={styles.metricValue}>
                    {stats?.averages.horse_energy?.toFixed(1) || '-'}/10
                  </Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>Horse Focus</Text>
                  <Text style={styles.metricValue}>
                    {stats?.averages.horse_focus?.toFixed(1) || '-'}/10
                  </Text>
                </View>
              </View>
            </View>

            {/* Ride Type Breakdown */}
            {stats?.ride_type_breakdown && Object.keys(stats.ride_type_breakdown).length > 0 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Ride Types</Text>
                <View style={styles.rideTypeList}>
                  {Object.entries(stats.ride_type_breakdown).map(([type, count]) => (
                    <View key={type} style={styles.rideTypeItem}>
                      <View style={styles.rideTypeIcon}>
                        <Ionicons 
                          name={type === 'training' ? 'school' : 
                                type === 'competition' ? 'trophy' : 
                                type === 'trail' ? 'trail-sign' : 'book'} 
                          size={20} 
                          color="#14b8a6" 
                        />
                      </View>
                      <Text style={styles.rideTypeName}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </Text>
                      <Text style={styles.rideTypeCount}>{count} sessions</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Recent Sessions */}
            {stats?.recent_sessions && stats.recent_sessions.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Recent Sessions</Text>
                <View style={styles.sessionsList}>
                  {stats.recent_sessions.map((session, index) => (
                    <View key={session.id || index} style={styles.sessionItem}>
                      <View style={styles.sessionDate}>
                        <Text style={styles.sessionDateText}>
                          {session.date ? formatDate(session.date) : 'N/A'}
                        </Text>
                        <Text style={styles.sessionType}>
                          {session.ride_type?.charAt(0).toUpperCase() + session.ride_type?.slice(1)}
                        </Text>
                      </View>
                      <View style={styles.sessionMetrics}>
                        <View style={styles.sessionMetric}>
                          <Text style={styles.sessionMetricLabel}>Anx</Text>
                          <Text style={styles.sessionMetricValue}>{session.anxiety_level || '-'}</Text>
                        </View>
                        <View style={styles.sessionMetric}>
                          <Text style={styles.sessionMetricLabel}>Conf</Text>
                          <Text style={styles.sessionMetricValue}>{session.confidence_level || '-'}</Text>
                        </View>
                        <View style={styles.sessionMetric}>
                          <Text style={styles.sessionMetricLabel}>H.Eng</Text>
                          <Text style={styles.sessionMetricValue}>{session.horse_energy_level || '-'}</Text>
                        </View>
                      </View>
                      {session.completed && (
                        <Ionicons name="checkmark-circle" size={18} color="#10b981" />
                      )}
                    </View>
                  ))}
                </View>
              </View>
            )}
          </>
        )}
      </ScrollView>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#14b8a6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  summaryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#375B50',
  },
  summaryIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#f0fdfa',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 16,
  },
  summaryStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryStatItem: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  summaryStatNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#14b8a6',
  },
  summaryStatLabel: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },
  summaryStatDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#e2e8f0',
  },
  noDataCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#375B50',
  },
  noDataTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 12,
    marginBottom: 8,
  },
  noDataText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  startSessionButton: {
    flexDirection: 'row',
    backgroundColor: '#14b8a6',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    gap: 8,
  },
  startSessionText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 15,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#375B50',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 16,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricItem: {
    width: '47%',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
  },
  metricLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 4,
  },
  trendText: {
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  rideTypeList: {
    gap: 10,
  },
  rideTypeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 10,
  },
  rideTypeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f0fdfa',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rideTypeName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: '#1e293b',
  },
  rideTypeCount: {
    fontSize: 13,
    color: '#64748b',
  },
  sessionsList: {
    gap: 8,
  },
  sessionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 10,
  },
  sessionDate: {
    flex: 1,
  },
  sessionDateText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  sessionType: {
    fontSize: 12,
    color: '#64748b',
  },
  sessionMetrics: {
    flexDirection: 'row',
    gap: 12,
    marginRight: 12,
  },
  sessionMetric: {
    alignItems: 'center',
  },
  sessionMetricLabel: {
    fontSize: 10,
    color: '#64748b',
  },
  sessionMetricValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
});
