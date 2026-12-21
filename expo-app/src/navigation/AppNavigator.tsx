import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Bookmark, Clock, Compass, LayoutGrid, Settings } from 'lucide-react-native';
import { WelcomeScreen } from '../screens/WelcomeScreen';
import { CategoriesScreen } from '../screens/CategoriesScreen';
import { DiscoverScreen } from '../screens/DiscoverScreen';
import { SavedScreen } from '../screens/SavedScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { AnimalDiscoveryScreen } from '../screens/AnimalDiscoveryScreen';
import { useApp } from '../context/AppContext';
import { MainTabParamList, RootStackParamList } from '../types/animal';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const CustomTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  return (
    <View style={styles.tabBar}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const { options } = descriptors[route.key];
        const label = (options.title || route.name) as string;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const iconColor = isFocused ? '#FFFFFF' : '#0B1941';

        const renderIcon = () => {
          switch (route.name) {
            case 'Categories':
              return <LayoutGrid size={22} color={iconColor} strokeWidth={2.2} />;
            case 'Discover':
              return <Compass size={22} color={iconColor} strokeWidth={2.2} />;
            case 'Saved':
              return <Bookmark size={22} color={iconColor} strokeWidth={2.2} />;
            case 'Settings':
              return <Settings size={22} color={iconColor} strokeWidth={2.2} />;
            default:
              return null;
          }
        };

        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            onPress={onPress}
            style={[styles.tabItem, isFocused && styles.tabItemActive]}
            activeOpacity={0.85}
          >
            {renderIcon()}
            <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const MainTabs: React.FC = () => (
  <Tab.Navigator
    tabBar={(props) => <CustomTabBar {...props} />}
    screenOptions={{ headerShown: false }}
  >
    <Tab.Screen name="Categories" component={CategoriesScreen} />
    <Tab.Screen name="Discover" component={DiscoverScreen} />
    <Tab.Screen name="Saved" component={SavedScreen} />
    <Tab.Screen name="Settings" component={SettingsScreen} />
  </Tab.Navigator>
);

export const AppNavigator: React.FC = () => {
  const { isScreenTimeLimitReached, resetUsedScreenTime } = useApp();

  return (
    <View style={{ flex: 1 }}>
      <NavigationContainer>
        <Stack.Navigator initialRouteName="Welcome" screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="MainTabs" component={MainTabs} />
          <Stack.Screen name="AnimalDiscovery" component={AnimalDiscoveryScreen} />
        </Stack.Navigator>
      </NavigationContainer>

      {isScreenTimeLimitReached && (
        <View style={styles.limitOverlay}>
          <View style={styles.limitDialog}>
            <View style={styles.limitIconCircle}>
              <Clock size={26} color="#0B1941" />
            </View>
            <Text style={styles.limitTitle}>Time for a break!</Text>
            <Text style={styles.limitText}>
              You’ve reached today’s daily exploration limit set in Settings → Screen time.
            </Text>
            <TouchableOpacity onPress={resetUsedScreenTime} style={styles.limitBtn}>
              <Text style={styles.limitBtnText}>Extend Today’s Time</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 8,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 24,
    gap: 2,
  },
  tabItemActive: {
    backgroundColor: '#FF6B00',
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0B1941',
  },
  tabLabelActive: {
    color: '#FFFFFF',
  },
  limitOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(11, 25, 65, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  limitDialog: {
    backgroundColor: '#FFFDF5',
    borderRadius: 26,
    padding: 24,
    alignItems: 'center',
    width: '100%',
    gap: 10,
  },
  limitIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFE89E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  limitTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0B1941',
  },
  limitText: {
    fontSize: 14,
    color: '#3D4B6E',
    textAlign: 'center',
  },
  limitBtn: {
    marginTop: 6,
    width: '100%',
    backgroundColor: '#FF6B00',
    borderRadius: 18,
    paddingVertical: 13,
    alignItems: 'center',
  },
  limitBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
});
