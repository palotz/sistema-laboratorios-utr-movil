import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer, NavigatorScreenParams } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { Computer } from '../types';
import { COLORS } from '../utils/theme';
import { AnimatedTabBar } from '../components/AnimatedTabBar';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import LabsGridScreen from '../screens/LabsGridScreen';
import AssignPcScreen from '../screens/AssignPcScreen';
import ActiveSessionScreen from '../screens/ActiveSessionScreen';
import {
  AdminComputersScreen,
  AdminEquipmentScreen,
  AdminMonitorScreen,
} from '../screens/AdminHubScreen';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  Laboratorios: undefined;
  MiSesion: undefined;
  AdminComputers: undefined;
  AdminEquipment: undefined;
  AdminMonitor: undefined;
};

export type AppStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  AssignPc: { computer: Computer };
};

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  const { user } = useAuth();

  return (
    <Tab.Navigator
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ color, size }) => {
          const iconName =
            route.name === 'Laboratorios'
              ? 'grid-outline'
              : route.name === 'MiSesion'
                ? 'time-outline'
                : route.name === 'AdminComputers'
                  ? 'desktop-outline'
                  : route.name === 'AdminEquipment'
                    ? 'construct-outline'
                    : 'speedometer-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      {user?.rol === 'ADMIN' ? (
        <Tab.Screen
          name="AdminComputers"
          component={AdminComputersScreen}
          options={{ title: 'PCs' }}
        />
      ) : (
        <Tab.Screen
          name="Laboratorios"
          component={LabsGridScreen}
          options={{ title: 'Laboratorios' }}
        />
      )}
      {user?.rol === 'ADMIN' ? (
        <Tab.Screen
          name="AdminEquipment"
          component={AdminEquipmentScreen}
          options={{ title: 'Periféricos' }}
        />
      ) : (
        <Tab.Screen
          name="MiSesion"
          component={ActiveSessionScreen}
          options={{ title: 'Mi Sesión' }}
        />
      )}
      {user?.rol === 'ADMIN' ? (
        <Tab.Screen
          name="AdminMonitor"
          component={AdminMonitorScreen}
          options={{ title: 'Monitor' }}
        />
      ) : null}
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { token, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.navy} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {token ? (
        <AppStack.Navigator screenOptions={{ headerShown: false }}>
          <AppStack.Screen name="MainTabs" component={MainTabs} />
          <AppStack.Screen
            name="AssignPc"
            component={AssignPcScreen}
            options={{
              presentation: 'transparentModal',
              animation: 'slide_from_bottom',
            }}
          />
        </AppStack.Navigator>
      ) : (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
});
