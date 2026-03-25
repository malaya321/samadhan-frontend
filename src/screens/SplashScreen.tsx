// src/screens/SplashScreen.tsx
import React, { useEffect } from 'react';
import { View, Text, Animated, StyleSheet, Platform } from 'react-native';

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
      {/* Indian flag tricolor bar */}
      <View style={s.tribar}>
        <View style={[s.stripe, { backgroundColor: '#FF9933' }]}/>
        <View style={[s.stripe, { backgroundColor: '#FFFFFF' }]}/>
        <View style={[s.stripe, { backgroundColor: '#138808' }]}/>
      </View>

      {/* Ashoka Chakra watermark */}
      <Text style={s.chakra}>☸</Text>

      <Animated.View style={{ opacity: fade, transform: [{ scale }], alignItems: 'center' }}>
        <Text style={s.title}>ସମାଧାନ</Text>
        <Text style={s.titleEn}>SAMADHAN</Text>
        <View style={s.divider}/>
        <Text style={s.sub}>Constituency Grievance Redressal</Text>
        <Text style={s.dept}>FARD Department · Govt of Odisha</Text>
      </Animated.View>

      <View style={s.footer}>
        <Text style={s.footerTxt}>Powered by National Informatics Centre</Text>
        <Text style={s.version}>v1.0.0</Text>
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex:1, backgroundColor:'#000080', alignItems:'center',
               justifyContent:'center', paddingHorizontal:28 },
  tribar:    { position:'absolute', top:0, left:0, right:0, height:6, flexDirection:'row' },
  stripe:    { flex:1 },
  chakra:    { position:'absolute', fontSize:180, color:'rgba(255,255,255,0.04)', top:'30%' },
  title:     { fontSize:42, fontWeight:'900', color:'#FF9933', letterSpacing:2 },
  titleEn:   { fontSize:28, fontWeight:'800', color:'#FFFFFF', letterSpacing:6, marginTop:4 },
  divider:   { width:60, height:2, backgroundColor:'#FF9933', marginVertical:16 },
  sub:       { fontSize:15, color:'rgba(255,255,255,0.85)', textAlign:'center' },
  dept:      { fontSize:12, color:'rgba(255,255,255,0.55)', marginTop:6 },
  footer:    { position:'absolute', bottom:Platform.OS==='ios'?40:28, alignItems:'center' },
  footerTxt: { fontSize:10, color:'rgba(255,255,255,0.3)' },
  version:   { fontSize:10, color:'rgba(255,255,255,0.2)', marginTop:2 },
});

export default SplashScreen;
