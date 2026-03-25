// ============================================================
// src/navigation/AppNavigator.tsx
// Full navigation: Auth Stack → Main Tabs → Modals
// ============================================================
import React from 'react';
import { NavigationContainer }         from '@react-navigation/native';
import { createNativeStackNavigator }  from '@react-navigation/native-stack';
import { createBottomTabNavigator }    from '@react-navigation/bottom-tabs';
import { Text, View, Platform }        from 'react-native';
import Ionicons                        from 'react-native-vector-icons/Ionicons';
import { useAuthStore }                from '../store/authStore';
import { useStaffStore }               from '../store/staffStore';
import { useTheme }                    from '../contexts/ThemeContext';
import { useI18n }                     from '../i18n';

// ── Screen imports ────────────────────────────────────────
import { SplashScreen }         from '../screens/SplashScreen';
import { LangSelectScreen }     from '../screens/LangSelectScreen';
import { OtpLoginScreen }       from '../screens/OtpLoginScreen';
import { RegisterScreen }       from '../screens/RegisterScreen';
import { HomeScreen }           from '../screens/HomeScreen';
import { SubmitScreen }         from '../screens/SubmitScreen';
import { MyCasesScreen }        from '../screens/MyCasesScreen';
import { ComplaintDetailScreen }from '../screens/ComplaintDetailScreen';
import { ServicesScreen }       from '../screens/ServicesScreen';
import { ServiceApplyScreen }   from '../screens/ServiceApplyScreen';
import { ProfileScreen }        from '../screens/ProfileScreen';
import { QRScanScreen }         from '../screens/QRScanScreen';
import { NotificationsScreen }  from '../screens/NotificationsScreen';
import { PublicUpdatesScreen }  from '../screens/PublicUpdatesScreen';
import { EmergencyScreen }      from '../screens/EmergencyScreen';
import { StaffLoginScreen }     from '../screens/StaffLoginScreen';
import { StaffDeskScreen }      from '../screens/StaffDeskScreen';

const Stack = createNativeStackNavigator();
const Tab   = createBottomTabNavigator();
type IoniconName = keyof typeof Ionicons.glyphMap;

// ── Bottom Tab Icon ───────────────────────────────────────
const TabIcon = ({
  icon,
  activeIcon,
  label,
  focused,
  color,
}: {
  icon: IoniconName;
  activeIcon?: IoniconName;
  label: string;
  focused: boolean;
  color: string;
}) => (
  <View style={{ alignItems: 'center', paddingTop: 4 }}>
    <Ionicons
      name={focused && activeIcon ? activeIcon : icon}
      size={24}
      color={color}
    />
    <Text style={{ fontSize: 10, color, fontWeight: focused ? '700' : '400', marginTop: 2 }}>
      {label}
    </Text>
  </View>
);

// ── Main Tabs ─────────────────────────────────────────────
function MainTabs() {
  const { theme } = useTheme();
  const { t }     = useI18n();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown:    false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor:     theme.surface,
          borderTopColor:      theme.border,
          borderTopWidth:      1,
          height:              Platform.OS === 'ios' ? 80 : 65,
          paddingBottom:       Platform.OS === 'ios' ? 20 : 8,
          elevation:           8,
          shadowColor:         '#000',
          shadowOffset:        { width: 0, height: -2 },
          shadowOpacity:       0.08,
          shadowRadius:        6,
        },
        tabBarActiveTintColor:   theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarIcon: ({ focused, color }) =>
          <TabIcon icon="home-outline" activeIcon="home" label={t.nav.home} focused={focused} color={color}/> }}
      />
      <Tab.Screen
        name="Submit"
        component={SubmitScreen}
        options={{ tabBarIcon: ({ focused, color }) =>
          <TabIcon icon="create-outline" activeIcon="create" label={t.nav.submit} focused={focused} color={color}/> }}
      />
      <Tab.Screen
        name="MyCases"
        component={MyCasesScreen}
        options={{ tabBarIcon: ({ focused, color }) =>
          <TabIcon icon="clipboard-outline" activeIcon="clipboard" label={t.nav.myCases} focused={focused} color={color}/> }}
      />
      <Tab.Screen
        name="Services"
        component={ServicesScreen}
        options={{ tabBarIcon: ({ focused, color }) =>
          <TabIcon icon="build-outline" activeIcon="build" label={t.nav.services} focused={focused} color={color}/> }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarIcon: ({ focused, color }) =>
          <TabIcon icon="person-outline" activeIcon="person" label={t.nav.profile} focused={focused} color={color}/> }}
      />
    </Tab.Navigator>
  );
}

// ── Auth Stack (unauthenticated) ──────────────────────────
function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Splash"     component={SplashScreen}    />
      <Stack.Screen name="LangSelect" component={LangSelectScreen} />
      <Stack.Screen name="Login"      component={OtpLoginScreen}  />
      <Stack.Screen name="Register"   component={RegisterScreen}  />
      <Stack.Screen name="StaffLogin" component={StaffLoginScreen} />
    </Stack.Navigator>
  );
}

// ── App Stack (authenticated) ─────────────────────────────
function AppStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs"        component={MainTabs}             />
      <Stack.Screen name="ComplaintDetail" component={ComplaintDetailScreen}/>
      <Stack.Screen name="ServiceApply"    component={ServiceApplyScreen}   />
      <Stack.Screen name="QRScan"          component={QRScanScreen}         />
      <Stack.Screen name="Notifications"   component={NotificationsScreen}  />
      <Stack.Screen name="PublicUpdates"   component={PublicUpdatesScreen}  />
      <Stack.Screen name="Emergency"       component={EmergencyScreen}      />
    </Stack.Navigator>
  );
}

function StaffStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="StaffDesk" component={StaffDeskScreen} />
    </Stack.Navigator>
  );
}

// ── Root Navigator ────────────────────────────────────────
export const AppNavigator: React.FC = () => {
  const { isLoggedIn } = useAuthStore();
  const { isLoggedIn: isStaffLoggedIn } = useStaffStore();
  return (
    <NavigationContainer>
      {isStaffLoggedIn ? <StaffStack/> : isLoggedIn ? <AppStack/> : <AuthStack/>}
    </NavigationContainer>
  );
};

export default AppNavigator;
