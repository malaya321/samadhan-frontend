// src/screens/LangSelectScreen.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useI18n } from '../i18n';

export const LangSelectScreen = ({ navigation }: { navigation: any }) => {
  const { setLang } = useI18n();
  const [selected, setSelected] = useState<'en'|'or'>('en');

  const handleContinue = async () => {
    await setLang(selected);
    navigation.replace('Login');
  };

  return (
    <View style={ls.container}>
      <View style={ls.tribar}>
        <View style={[ls.stripe, { backgroundColor:'#FF9933' }]}/>
        <View style={[ls.stripe, { backgroundColor:'#FFFFFF' }]}/>
        <View style={[ls.stripe, { backgroundColor:'#138808' }]}/>
      </View>

      <View style={ls.card}>
        <View style={ls.headingRow}>
          <Ionicons name="language" size={24} color="#000080" style={{ marginRight: 8 }} />
          <Text style={ls.heading}>Select Language</Text>
        </View>
        <Text style={ls.headingOr}>ଭାଷା ବାଛନ୍ତୁ</Text>

        {(['en', 'or'] as const).map(l => (
          <TouchableOpacity key={l} style={[ls.langBtn, selected===l && ls.langBtnActive]}
            onPress={() => setSelected(l)}>
            <Ionicons
              name={l === 'en' ? 'flag-outline' : 'flag'}
              size={28}
              color={l === 'en' ? '#000080' : '#138808'}
              style={{ marginRight: 6 }}
            />
            <View>
              <Text style={[ls.langName, selected===l && ls.langNameActive]}>
                {l === 'en' ? 'English' : 'ଓଡ଼ିଆ'}
              </Text>
              <Text style={ls.langSub}>
                {l === 'en' ? 'Continue in English' : 'ଓଡ଼ିଆ ରେ ଜାରି ରଖନ୍ତୁ'}
              </Text>
            </View>
            {selected === l && (
              <Ionicons name="checkmark-circle" size={24} color="#FF9933" style={{ marginLeft: 'auto' }} />
            )}
          </TouchableOpacity>
        ))}

        <TouchableOpacity style={ls.continueBtn} onPress={handleContinue}>
          <View style={ls.continueContent}>
            <Text style={ls.continueTxt}>
              {selected === 'en' ? 'Continue' : 'ଜାରି ରଖନ୍ତୁ'}
            </Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </View>
        </TouchableOpacity>

        <Text style={ls.note}>
          <Ionicons name="information-circle-outline" size={14} color="#888" />
          {'  '}
          {selected === 'en'
            ? 'You can change language anytime from Profile'
            : 'ଆପଣ ଯେ କୌଣସି ସମୟ Profile ରୁ ଭାଷା ବଦଲାଇ ପାରିବେ'}
        </Text>
      </View>
    </View>
  );
};

const ls = StyleSheet.create({
  container:     { flex:1, backgroundColor:'#000080', justifyContent:'center', padding:24 },
  tribar:        { position:'absolute', top:0, left:0, right:0, height:6, flexDirection:'row' },
  stripe:        { flex:1 },
  card:          { backgroundColor:'#fff', borderRadius:20, padding:28 },
  headingRow:    { flexDirection:'row', alignItems:'center', justifyContent:'center' },
  heading:       { fontSize:22, fontWeight:'800', color:'#000080', textAlign:'center' },
  headingOr:     { fontSize:18, color:'#666', textAlign:'center', marginTop:4, marginBottom:20 },
  langBtn:       { flexDirection:'row', alignItems:'center', padding:16, borderRadius:12,
                   borderWidth:2, borderColor:'#E8E8E8', marginBottom:12, gap:12 },
  langBtnActive: { borderColor:'#FF9933', backgroundColor:'#FFF3E0' },
  langFlag:      { fontSize:28 },
  langName:      { fontSize:16, fontWeight:'700', color:'#222' },
  langNameActive:{ color:'#FF9933' },
  langSub:       { fontSize:12, color:'#666', marginTop:2 },
  check:         { marginLeft:'auto', fontSize:20, color:'#FF9933', fontWeight:'900' },
  continueBtn:   { backgroundColor:'#FF9933', borderRadius:12, padding:16, marginTop:8 },
  continueContent:{ flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8 },
  continueTxt:   { color:'#fff', fontSize:16, fontWeight:'800' },
  note:          { fontSize:11, color:'#888', textAlign:'center', marginTop:12, lineHeight:16 },
});

export default LangSelectScreen;
