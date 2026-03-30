// src/screens/SplashScreen.tsx
import React, { useEffect } from 'react';
import { View, Text, Animated, StyleSheet, Platform } from 'react-native';

const logo = require('../../assets/icon/Selectedphoto.png');

export const SplashScreen = ({ navigation }: { navigation: any }) => {
  const fade   = new Animated.Value(0);
  const scale  = new Animated.Value(0.85);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade,  { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 5,   useNativeDriver: true }),
    ]).start();
    const t = setTimeout(() => navigation.replace('LangSelect'), 2800);
    return () => clearTimeout(t);
  }, []);

  return (
    <View style={s.container}>
      <Animated.Image
        source={logo}
        style={[s.icon, { opacity: fade, transform: [{ scale }] }]}
      />
      <View style={s.footer}>
        <Text style={s.footerTxt}>Polasara Constituency</Text>
        {/* <Text style={s.footerTxt}>Powered by National Informatics Centre</Text> */}
        <Text style={s.version}>v1.0.0</Text>
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F4ED',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  icon: {
    width: 280,
    height: 280,
    resizeMode: 'contain',
  },
  footer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 28,
    alignItems: 'center',
    gap: 4,
  },
  footerTxt: {
    fontSize: 11,
    color: '#2F2F2F',
    opacity: 0.6,
    textAlign: 'center',
  },
  version: {
    fontSize: 10,
    color: '#2F2F2F',
    opacity: 0.4,
    marginTop: 4,
  },
});

export default SplashScreen;
