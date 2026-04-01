// src/screens/SplashScreen.tsx (Premium Version)
import React, { useEffect, useRef } from 'react';
import {
  View,
  Animated,
  StyleSheet,
  Dimensions,
  ImageBackground,
  StatusBar,
  Easing,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

const ministerImage = require('../../assets/icon/ministerimage.png');
const secondaryLogo = require('../../assets/icon/Selectedphoto.png');
const { width, height } = Dimensions.get('window');
const LOGO_SIZE = Math.min(width * 0.28, 140);
const RING_SIZE = LOGO_SIZE * 1.6;

export const SplashScreen = ({ navigation }: { navigation: any }) => {
  const fadeIn = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.2)).current;
  const logoRotate = useRef(new Animated.Value(0)).current;
  const ringScale = useRef(new Animated.Value(0)).current;
  const ringOpacity = useRef(new Animated.Value(0)).current;
  const shineRotate = useRef(new Animated.Value(0)).current;
  const particleScale = useRef(new Array(12).fill(0).map(() => new Animated.Value(0))).current;

  useEffect(() => {
    StatusBar.setHidden(true);

    Animated.parallel([
      Animated.timing(fadeIn, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(ringScale, {
        toValue: 1,
        friction: 4,
        tension: 30,
        useNativeDriver: true,
      }),
      Animated.timing(ringOpacity, {
        toValue: 0.6,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    setTimeout(() => {
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 50,
          useNativeDriver: true,
        }),
        Animated.timing(logoRotate, {
          toValue: 1,
          duration: 700,
          easing: Easing.out(Easing.back(1.2)),
          useNativeDriver: true,
        }),
      ]).start();

      particleScale.forEach((particle, index) => {
        Animated.sequence([
          Animated.delay(index * 60),
          Animated.spring(particle, {
            toValue: 1,
            friction: 3,
            tension: 40,
            useNativeDriver: true,
          }),
        ]).start();
      });
    }, 200);

    Animated.loop(
      Animated.timing(shineRotate, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    const timer = setTimeout(() => {
      StatusBar.setHidden(false);
      navigation.replace('LangSelect');
    }, 3000);

    return () => {
      clearTimeout(timer);
      StatusBar.setHidden(false);
    };
  }, []);

  const logoRotateInterpolate = logoRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['-120deg', '0deg'],
  });

  const shineRotateInterpolate = shineRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const getParticleStyle = (index: number) => {
    const angle = (index * 30 * Math.PI) / 180;
    const distance = 100;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    
    return {
      transform: [
        { translateX: particleScale[index].interpolate({
          inputRange: [0, 1],
          outputRange: [0, x],
        }) },
        { translateY: particleScale[index].interpolate({
          inputRange: [0, 1],
          outputRange: [0, y],
        }) },
        { scale: particleScale[index] },
      ],
      opacity: particleScale[index],
    };
  };

  return (
    <View style={styles.container}>
      <ImageBackground
        source={ministerImage}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        <LinearGradient
          colors={['rgba(0,0,0,0.2)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.2)']}
          style={styles.gradientOverlay}
        />

        <View style={styles.contentContainer}>
          <Animated.View
            style={[
              styles.ringOuter,
              {
                transform: [{ scale: ringScale }],
                opacity: ringOpacity,
              },
            ]}
          />

          <Animated.View
            style={[
              styles.ringInner,
              {
                transform: [{ scale: ringScale }],
                opacity: ringOpacity,
              },
            ]}
          />

          <View style={styles.logoContainer}>
            <Animated.View
              style={[
                styles.shineOverlay,
                {
                  transform: [{ rotate: shineRotateInterpolate }],
                },
              ]}
            >
              <LinearGradient
                colors={['transparent', 'rgba(255,215,0,0.3)', 'transparent']}
                style={styles.shineGradient}
              />
            </Animated.View>

            <Animated.View
              style={[
                styles.logoWrapper,
                {
                  transform: [
                    { scale: logoScale },
                    { rotate: logoRotateInterpolate },
                  ],
                },
              ]}
            >
              <View style={styles.logoGlow}>
                <View style={styles.logoBackground}>
                  <Animated.Image
                    source={secondaryLogo}
                    style={styles.logoImage}
                    resizeMode="contain"
                  />
                </View>
              </View>
            </Animated.View>
          </View>

          {particleScale.map((_, index) => (
            <Animated.View
              key={`particle-${index}`}
              style={[
                styles.particle,
                getParticleStyle(index),
              ]}
            />
          ))}
        </View>
      </ImageBackground>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  gradientOverlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  contentContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringOuter: {
    position: 'absolute',
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: 1.5,
    borderColor: 'rgba(255,215,0,0.5)',
  },
  ringInner: {
    position: 'absolute',
    width: RING_SIZE - 40,
    height: RING_SIZE - 40,
    borderRadius: (RING_SIZE - 40) / 2,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.3)',
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  logoWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoGlow: {
    shadowColor: '#FFD700',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 15,
  },
  logoBackground: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: LOGO_SIZE / 2,
    padding: 12,
  },
  logoImage: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
  },
  shineOverlay: {
    position: 'absolute',
    width: LOGO_SIZE + 60,
    height: LOGO_SIZE + 60,
    borderRadius: (LOGO_SIZE + 60) / 2,
    overflow: 'hidden',
  },
  shineGradient: {
    width: '200%',
    height: '100%',
    marginLeft: '-50%',
  },
  particle: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFD700',
    opacity: 0.5,
  },
});

export default SplashScreen;