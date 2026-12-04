import React, { useCallback, useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import axios from 'axios';
import { Home, Map, Heart, ShoppingBag, User, Clock, MapPin } from 'lucide-react-native';

const Tab = createBottomTabNavigator();

// Configure via EXPO_PUBLIC_API_URL for builds; fall back to the local API.
// Android emulators reach the host machine through 10.0.2.2.
const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android' ? 'http://10.0.2.2:3001' : 'http://localhost:3001');

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80';

interface Offer {
  id: string;
  title: string;
  discountedPrice: number;
  originalPrice: number;
  quantity: number;
  pickupStart: string;
  pickupEnd: string;
  imageUrls: string[];
  business: {
    name: string;
    city?: { name: string } | null;
  };
}

function formatPickup(start: string, end: string) {
  const options: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
  };

  return `${new Date(start).toLocaleTimeString('fr-MA', options)} - ${new Date(end).toLocaleTimeString('fr-MA', options)}`;
}

function DiscoverScreen() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOffers = useCallback(async () => {
    setError(null);

    try {
      const response = await axios.get<Offer[]>(`${API_URL}/offers`);
      setOffers(response.data);
    } catch {
      setError('Impossible de charger les offres. Vérifiez votre connexion.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOffers();
  }, [fetchOffers]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOffers();
  };

  return (
    <ScrollView
      style={styles.scrollContainer}
      contentContainerStyle={styles.contentContainer}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Découvrir</Text>
        <Text style={styles.subtitle}>Paniers surprise près de chez vous</Text>
      </View>

      {loading && (
        <View style={styles.stateContainer}>
          <ActivityIndicator color="#16a34a" size="large" />
        </View>
      )}

      {!loading && error && (
        <View style={styles.stateContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchOffers}>
            <Text style={styles.retryButtonText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      )}

      {!loading && !error && offers.length === 0 && (
        <View style={styles.stateContainer}>
          <Text style={styles.subtitle}>
            Aucune offre disponible pour le moment.
          </Text>
        </View>
      )}

      {offers.map((offer) => {
        const discount = Math.round(
          (1 - offer.discountedPrice / offer.originalPrice) * 100,
        );

        return (
          <TouchableOpacity key={offer.id} style={styles.card}>
            <Image
              source={{ uri: offer.imageUrls?.[0] || FALLBACK_IMAGE }}
              style={styles.cardImage}
            />
            {discount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>-{discount}%</Text>
              </View>
            )}
            <View style={styles.cardContent}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>{offer.title}</Text>
                <Text style={styles.cardPrice}>
                  {offer.discountedPrice} MAD
                </Text>
              </View>
              <Text style={styles.businessName}>{offer.business.name}</Text>

              <View style={styles.cardFooter}>
                <View style={styles.infoRow}>
                  <Clock size={14} color="#64748b" />
                  <Text style={styles.infoText}>
                    {formatPickup(offer.pickupStart, offer.pickupEnd)}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <MapPin size={14} color="#64748b" />
                  <Text style={styles.infoText}>
                    {offer.business.city?.name ?? 'Maroc'}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoText}>
                    {offer.quantity > 0
                      ? `${offer.quantity} restants`
                      : 'Épuisé'}
                  </Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

function MapScreen() {
  return (
    <View style={styles.container}>
      <Map color="#16a34a" size={48} />
      <Text style={styles.title}>Carte</Text>
      <Text style={styles.subtitle}>Bientôt disponible</Text>
    </View>
  );
}

function FavoritesScreen() {
  return (
    <View style={styles.container}>
      <Heart color="#ef4444" size={48} />
      <Text style={styles.title}>Favoris</Text>
      <Text style={styles.subtitle}>Vos paniers préférés ici</Text>
    </View>
  );
}

function OrdersScreen() {
  return (
    <View style={styles.container}>
      <ShoppingBag color="#16a34a" size={48} />
      <Text style={styles.title}>Mes Commandes</Text>
      <Text style={styles.subtitle}>
        Connectez-vous sur le site web pour réserver et suivre vos paniers.
      </Text>
    </View>
  );
}

function ProfileScreen() {
  return (
    <View style={styles.container}>
      <User color="#64748b" size={48} />
      <Text style={styles.title}>Mon Profil</Text>
      <Text style={[styles.subtitle, { textAlign: 'center', marginTop: 8 }]}>
        La connexion mobile arrive bientôt. Utilisez baraka.ma pour gérer votre
        compte.
      </Text>
    </View>
  );
}

export default function App() {
  const NavContainer = NavigationContainer as any;
  const TabNavigator = Tab.Navigator as any;

  return (
    <NavContainer>
      <StatusBar style="dark" />
      <TabNavigator
        screenOptions={{
          tabBarActiveTintColor: '#16a34a',
          tabBarInactiveTintColor: '#94a3b8',
          tabBarStyle: {
            paddingBottom: 8,
            paddingTop: 8,
            height: 65,
            borderTopWidth: 1,
            borderTopColor: '#f1f5f9',
          },
          headerShown: false,
        }}
      >
        <Tab.Screen
          name="Discover"
          component={DiscoverScreen}
          options={{
            tabBarLabel: 'Découvrir',
            tabBarIcon: ({ color, size }: any) => (
              <Home color={color} size={size} />
            ),
          }}
        />
        <Tab.Screen
          name="Map"
          component={MapScreen}
          options={{
            tabBarLabel: 'Carte',
            tabBarIcon: ({ color, size }: any) => (
              <Map color={color} size={size} />
            ),
          }}
        />
        <Tab.Screen
          name="Favorites"
          component={FavoritesScreen}
          options={{
            tabBarLabel: 'Favoris',
            tabBarIcon: ({ color, size }: any) => (
              <Heart color={color} size={size} />
            ),
          }}
        />
        <Tab.Screen
          name="Orders"
          component={OrdersScreen}
          options={{
            tabBarLabel: 'Commandes',
            tabBarIcon: ({ color, size }: any) => (
              <ShoppingBag color={color} size={size} />
            ),
          }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{
            tabBarLabel: 'Profil',
            tabBarIcon: ({ color, size }: any) => (
              <User color={color} size={size} />
            ),
          }}
        />
      </TabNavigator>
    </NavContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  scrollContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  contentContainer: {
    padding: 20,
    paddingTop: 60,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
  },
  stateContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#16a34a',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    elevation: 2,
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    height: 180,
  },
  badge: {
    position: 'absolute',
    top: 15,
    right: 15,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    color: '#16a34a',
    fontWeight: 'bold',
    fontSize: 12,
  },
  cardContent: {
    padding: 15,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    flex: 1,
  },
  cardPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#16a34a',
  },
  businessName: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
});
