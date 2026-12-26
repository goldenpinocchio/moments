import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Snowflake, Sparkle } from 'lucide-react-native';
import Animated, { FadeInDown, FadeOutUp, ZoomIn } from 'react-native-reanimated';

type Props = { deferred: boolean; grants: number; inventory: number; top: number; dark: boolean; still: boolean };

export function FreezeNotice({ deferred, grants, inventory, top, dark, still }: Props) {
  // The first snapshot on each account is a baseline, never a new award.
  const previous = useRef(grants);
  const [award, setAward] = useState(0);
  useEffect(() => {
    if (deferred) return;
    const gained = grants - previous.current;
    previous.current = grants;
    if (gained > 0) setAward(gained);
  }, [grants, deferred]);
  useEffect(() => {
    if (!award) return;
    const timeout = setTimeout(() => setAward(0), 2600);
    return () => clearTimeout(timeout);
  }, [award, grants]);

  if (!award) return null;
  const color = dark ? '#e3f8ff' : '#124779';
  return (
    <Animated.View key={grants} pointerEvents="none" entering={still ? undefined : FadeInDown.duration(260)}
      exiting={still ? undefined : FadeOutUp.duration(260)}
      style={{position:'absolute', top, alignSelf:'center', maxWidth:'96%', elevation:8,
        shadowColor:'#114c88', shadowOpacity:.23, shadowRadius:10, shadowOffset:{width:0,height:4}}}>
      <LinearGradient colors={dark ? ['#244b82','#15385a'] : ['#f7fdff','#cfedff']}
        style={{borderRadius:32, borderWidth:2, borderColor:'#ffffffbb', paddingVertical:8,
          paddingHorizontal:14, flexDirection:'row', alignItems:'center', gap:9}}>
        <Animated.View entering={still ? undefined : ZoomIn.springify().damping(13)}>
          <Snowflake color={dark ? '#83dcff' : '#1386cb'} size={32}/>
          <View style={{position:'absolute', right:-4, top:-2}}>
            <Sparkle size={12} color="#ffae32" fill="#ffe478"/>
          </View>
        </Animated.View>
        <Text accessibilityLiveRegion="polite" style={{color, fontFamily:'Nunito_900Black', fontSize:16, flexShrink:1}}>
          {award === 1 ? 'Streak freeze earned!' : award + ' streak freezes earned!'}
        </Text>
        <Text style={{color, fontFamily:'Nunito_900Black', fontSize:16}}>{inventory}/3</Text>
      </LinearGradient>
    </Animated.View>
  );
}
