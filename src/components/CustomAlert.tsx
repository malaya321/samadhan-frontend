// src/components/CustomAlert.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Animated,
  Dimensions,
  Image,
  ImageStyle,
  ImageSourcePropType,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
const { width, height } = Dimensions.get('window');

export interface HeroImageStyle {
  variant?: 'modern' | 'elegant' | 'minimal' | 'floating' | 'fullwidth' | 'card';
  rounded?: 'none' | 'small' | 'medium' | 'large' | 'xlarge';
  shadow?: 'none' | 'light' | 'medium' | 'heavy';
  animation?: 'none' | 'fade' | 'scale' | 'slide';
  overlay?: {
    enabled: boolean;
    color?: string;
    intensity?: number;
    pattern?: 'gradient' | 'solid' | 'dots';
  };
  frame?: {
    enabled: boolean;
    color?: string;
    width?: number;
    style?: 'solid' | 'dashed' | 'glow';
  };
  background?: {
    enabled: boolean;
    color?: string;
    blur?: boolean;
  };
}

export interface CustomAlertProps {
  visible: boolean;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
  illustration?: any;
  illustrationSize?: 'circle' | 'hero';
  illustrationStyle?: ImageStyle;
  heroStyle?: HeroImageStyle;
  onConfirm?: () => void;
  onClose: () => void;
}

export const CustomAlert: React.FC<CustomAlertProps> = ({
  visible,
  type,
  title,
  message,
  confirmText = 'OK',
  cancelText = 'Cancel',
  showCancel = false,
  illustration,
  illustrationSize = 'circle',
  illustrationStyle,
  heroStyle = {},
  onConfirm,
  onClose,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const imageScaleAnim = useRef(new Animated.Value(0.9)).current;
  const imageFadeAnim = useRef(new Animated.Value(0)).current;

  // Default hero style configuration
  const defaultHeroStyle: Required<HeroImageStyle> = {
    variant: 'modern',
    rounded: 'large',
    shadow: 'medium',
    animation: 'scale',
    overlay: {
      enabled: true,
      color: 'rgba(0,0,0,0.3)',
      intensity: 0.3,
      pattern: 'gradient',
    },
    frame: {
      enabled: false,
      color: '#FFD700',
      width: 3,
      style: 'solid',
    },
    background: {
      enabled: true,
      color: '#f8f9fa',
      blur: false,
    },
  };

  const config = { ...defaultHeroStyle, ...heroStyle };
  const isHero = illustration && illustrationSize === 'hero';

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 6,
          tension: 50,
          useNativeDriver: true,
        }),
        Animated.spring(imageScaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(imageFadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.8);
      imageScaleAnim.setValue(0.9);
      imageFadeAnim.setValue(0);
    }
  }, [visible]);

  const getIconConfig = () => {
    switch (type) {
      case 'success':
        return {
          name: 'checkmark-circle',
          colors: ['#4caf50', '#45a049'],
          iconColor: '#4caf50',
        };
      case 'error':
        return {
          name: 'close-circle',
          colors: ['#ff4757', '#e84142'],
          iconColor: '#ff4757',
        };
      case 'warning':
        return {
          name: 'warning',
          colors: ['#ffa502', '#ff8c00'],
          iconColor: '#ffa502',
        };
      case 'info':
        return {
          name: 'information-circle',
          colors: ['#667eea', '#764ba2'],
          iconColor: '#667eea',
        };
      default:
        return {
          name: 'information-circle',
          colors: ['#667eea', '#764ba2'],
          iconColor: '#667eea',
        };
    }
  };

  const getRoundedValue = () => {
    switch (config.rounded) {
      case 'none': return 0;
      case 'small': return 12;
      case 'medium': return 20;
      case 'large': return 28;
      case 'xlarge': return 40;
      default: return 28;
    }
  };

  const getShadowStyle = () => {
    switch (config.shadow) {
      case 'light':
        return {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 3,
        };
      case 'medium':
        return {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.2,
          shadowRadius: 12,
          elevation: 6,
        };
      case 'heavy':
        return {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.3,
          shadowRadius: 16,
          elevation: 10,
        };
      default:
        return {};
    }
  };

  const getVariantStyle = () => {
    switch (config.variant) {
      case 'modern':
        return {
          container: styles.modernContainer,
          image: styles.modernImage,
          wrapper: styles.modernWrapper,
        };
      case 'elegant':
        return {
          container: styles.elegantContainer,
          image: styles.elegantImage,
          wrapper: styles.elegantWrapper,
        };
      case 'minimal':
        return {
          container: styles.minimalContainer,
          image: styles.minimalImage,
          wrapper: styles.minimalWrapper,
        };
      case 'floating':
        return {
          container: styles.floatingContainer,
          image: styles.floatingImage,
          wrapper: styles.floatingWrapper,
        };
      case 'fullwidth':
        return {
          container: styles.fullwidthContainer,
          image: styles.fullwidthImage,
          wrapper: styles.fullwidthWrapper,
        };
      case 'card':
        return {
          container: styles.cardContainer,
          image: styles.cardImage,
          wrapper: styles.cardWrapper,
        };
      default:
        return {
          container: styles.modernContainer,
          image: styles.modernImage,
          wrapper: styles.modernWrapper,
        };
    }
  };

  const getOverlay = () => {
    if (!config.overlay.enabled) return null;

    switch (config.overlay.pattern) {
      case 'gradient':
        return (
          <LinearGradient
            colors={[
              'rgba(0,0,0,0)',
              `rgba(0,0,0,${config.overlay.intensity || 0.3})`,
            ]}
            style={[styles.gradientOverlay, { borderRadius: getRoundedValue() }]}
            start={{ x: 0.5, y: 0.6 }}
            end={{ x: 0.5, y: 1 }}
          />
        );
      case 'solid':
        return (
          <View
            style={[
              styles.solidOverlay,
              {
                backgroundColor: config.overlay.color || 'rgba(0,0,0,0.3)',
                borderRadius: getRoundedValue(),
              },
            ]}
          />
        );
      case 'dots':
        return (
          <View style={[styles.dotsOverlay, { borderRadius: getRoundedValue() }]}>
            {[...Array(50)].map((_, i) => (
              <View key={i} style={styles.dot} />
            ))}
          </View>
        );
      default:
        return null;
    }
  };

  const getFrame = () => {
    if (!config.frame.enabled) return null;

    const frameStyles = [styles.frame];
    if (config.frame.style === 'glow') {
      frameStyles.push(styles.glowFrame);
    } else if (config.frame.style === 'dashed') {
      frameStyles.push(styles.dashedFrame);
    }

    return (
      <View
        style={[
          ...frameStyles,
          {
            borderColor: config.frame.color,
            borderWidth: config.frame.width,
            borderRadius: getRoundedValue(),
          },
        ]}
      />
    );
  };

  const getBackground = () => {
    if (!config.background.enabled) return null;

    return (
      <View
        style={[
          styles.backgroundSolid,
          {
            backgroundColor: config.background.color,
            borderRadius: getRoundedValue(),
          },
        ]}
      />
    );
  };

  const getImageAnimation = () => {
    if (config.animation === 'scale') {
      return {
        transform: [{ scale: imageScaleAnim }],
        opacity: imageFadeAnim,
      };
    } else if (config.animation === 'fade') {
      return {
        opacity: imageFadeAnim,
      };
    } else if (config.animation === 'slide') {
      return {
        transform: [
          {
            translateY: imageFadeAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [50, 0],
            }),
          },
        ],
        opacity: imageFadeAnim,
      };
    }
    return {};
  };

  const iconConfig = getIconConfig();
  const variantStyle = getVariantStyle();
  const roundedValue = getRoundedValue();
  const heroResizeMode = ['fullwidth', 'card'].includes(config.variant) ? 'cover' : 'contain';

  const handleConfirm = () => {
    onConfirm?.();
    onClose();
  };

  const handleCancel = () => {
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.container,
            isHero && styles.heroContainer,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Gradient Background */}
          <LinearGradient
            colors={['#ffffff', '#fef9e7']}
            style={styles.gradientBg}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />

          {/* Hero Image Section */}
          {illustration && isHero && (
            <Animated.View
              style={[
                styles.heroImageSection,
                variantStyle.container,
                getImageAnimation(),
              ]}
            >
              {getBackground()}
              <View
                style={[
                  styles.heroImageWrapper,
                  variantStyle.wrapper,
                  {
                    borderRadius: roundedValue,
                  },
                  getShadowStyle(),
                ]}
              >
        <Image
          source={illustration}
          style={[
            styles.heroImage,
            variantStyle.image,
            illustrationStyle,
            { borderRadius: roundedValue },
          ]}
          resizeMode={heroResizeMode}
        />
                {getOverlay()}
                {getFrame()}
              </View>

              {/* Decorative Elements */}
              {config.variant === 'elegant' && (
                <View style={styles.elegantDecorations}>
                  <View style={styles.elegantLine} />
                  <View style={styles.elegantDot} />
                  <View style={styles.elegantLine} />
                </View>
              )}
              {config.variant === 'floating' && (
                <View style={styles.floatingDecorations}>
                  <View style={styles.floatingCircle} />
                  <View style={styles.floatingCircle} />
                </View>
              )}
            </Animated.View>
          )}

          {/* Circle Illustration */}
          {illustration && !isHero && (
            <View style={styles.circleIllustrationContainer}>
              <View style={styles.circleIllustrationWrapper}>
                <Image
                  source={illustration}
                  style={[styles.circleIllustration, illustrationStyle]}
                  resizeMode="cover"
                />
                <LinearGradient
                  colors={['rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']}
                  style={styles.circleGlow}
                />
              </View>
              <View style={styles.circleDecoration}>
                <View style={styles.decorationDot} />
                <View style={styles.decorationLine} />
                <View style={styles.decorationDot} />
              </View>
            </View>
          )}

          {/* Icon Section - Only show if no illustration */}
          {!illustration && (
            <View style={styles.iconContainer}>
              <LinearGradient
                colors={iconConfig.colors}
                style={styles.iconGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Ionicons name={iconConfig.name} size={50} color="#fff" />
              </LinearGradient>
            </View>
          )}

          {/* Title */}
          <Text style={[styles.title, isHero && styles.heroTitle]}>{title}</Text>

          {/* Message */}
          <Text style={[styles.message, isHero && styles.heroMessage]}>{message}</Text>

          {/* Buttons */}
          <View style={styles.buttonContainer}>
            {showCancel && (
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={handleCancel}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelButtonText}>{cancelText}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.button, styles.confirmButton]}
              onPress={handleConfirm}
              activeOpacity={0.7}
            >
              <LinearGradient
                colors={
                  type === 'success'
                    ? ['#4caf50', '#45a049']
                    : type === 'error'
                    ? ['#ff4757', '#e84142']
                    : type === 'warning'
                    ? ['#ffa502', '#ff8c00']
                    : ['#667eea', '#764ba2']
                }
                style={styles.confirmGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={styles.confirmButtonText}>{confirmText}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: width * 0.85,
    maxWidth: 340,
    borderRadius: 28,
    overflow: 'hidden',
    position: 'relative',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    paddingTop: 18,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  heroContainer: {
    width: width * 0.92,
    maxWidth: 400,
    borderRadius: 32,
    paddingBottom: 24,
    paddingTop: 24,
    paddingHorizontal: 16,
  },
  gradientBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  
  // Hero Image Sections
  heroImageSection: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginBottom: 24,
    position: 'relative',
    paddingTop: 8,
  },
  heroImageWrapper: {
    overflow: 'hidden',
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  
  // Modern Variant
  modernContainer: {
    marginTop: 8,
  },
  modernWrapper: {
    width: width * 0.85,
    maxWidth: 360,
    height: width * 0.95,
    backgroundColor: '#f8f9fa',
  },
  modernImage: {
    width: '100%',
    height: '100%',
  },
  
  // Elegant Variant
  elegantContainer: {
    marginTop: 16,
    marginBottom: 16,
  },
  elegantWrapper: {
    width: width * 0.75,
    maxWidth: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: '#fff',
    borderWidth: 4,
    borderColor: 'rgba(255,215,0,0.3)',
  },
  elegantImage: {
    width: '100%',
    height: '100%',
    borderRadius: 140,
  },
  
  // Minimal Variant
  minimalContainer: {
    marginTop: 12,
    marginBottom: 20,
  },
  minimalWrapper: {
    width: width * 0.7,
    maxWidth: 260,
    height: 180,
    backgroundColor: 'transparent',
  },
  minimalImage: {
    width: '100%',
    height: '100%',
  },
  
  // Floating Variant
  floatingContainer: {
    marginTop: 20,
    marginBottom: 20,
  },
  floatingWrapper: {
    width: width * 0.75,
    maxWidth: 280,
    height: 220,
    backgroundColor: '#fff',
    transform: [{ translateY: -10 }],
  },
  floatingImage: {
    width: '100%',
    height: '100%',
  },
  
  // Fullwidth Variant
  fullwidthContainer: {
    marginTop: 0,
    marginBottom: 20,
    marginHorizontal: -16,
  },
  fullwidthWrapper: {
    width: '100%',
    height: 220,
    backgroundColor: '#f0f0f0',
  },
  fullwidthImage: {
    width: '100%',
    height: '100%',
  },
  
  // Card Variant
  cardContainer: {
    marginTop: 16,
    marginBottom: 24,
  },
  cardWrapper: {
    width: width * 0.8,
    maxWidth: 320,
    height: 200,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  
  // Overlays
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  solidOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  dotsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    opacity: 0.3,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#fff',
    margin: 4,
  },
  
  // Frames
  frame: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  glowFrame: {
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 8,
  },
  dashedFrame: {
    borderStyle: 'dashed',
  },
  
  // Backgrounds
  backgroundBlur: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  backgroundSolid: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  
  // Decorations
  elegantDecorations: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    gap: 8,
  },
  elegantLine: {
    width: 40,
    height: 2,
    backgroundColor: '#FFD700',
    borderRadius: 1,
  },
  elegantDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFD700',
  },
  floatingDecorations: {
    position: 'absolute',
    top: -20,
    left: -20,
    right: -20,
    bottom: -20,
    zIndex: -1,
  },
  floatingCircle: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,215,0,0.1)',
  },
  
  // Circle Illustration (Non-hero)
  circleIllustrationContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    marginBottom: 16,
    position: 'relative',
  },
  circleIllustrationWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    position: 'relative',
    elevation: 8,
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    borderWidth: 3,
    borderColor: 'rgba(255,215,0,0.5)',
  },
  circleIllustration: {
    width: '100%',
    height: '100%',
  },
  circleGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  circleDecoration: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    gap: 8,
  },
  decorationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFD700',
  },
  decorationLine: {
    width: 30,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#FFD700',
  },
  
  // Icon Container
  iconContainer: {
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 16,
  },
  iconGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  
  // Typography
  title: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 12,
    paddingHorizontal: 20,
    color: '#2c3e50',
  },
  heroTitle: {
    marginTop: 8,
    fontSize: 26,
  },
  message: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 20,
    color: '#7f8c8d',
    lineHeight: 22,
  },
  heroMessage: {
    paddingHorizontal: 20,
    fontSize: 15,
  },
  
  // Buttons
  buttonContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 12,
  },
  button: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
    elevation: 2,
  },
  confirmButton: {
    overflow: 'hidden',
  },
  confirmGradient: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: 12,
  },
});

export default CustomAlert;
