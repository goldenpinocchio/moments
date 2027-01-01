import { GlowButton } from './GlowButton';
import { palette } from './Atmosphere';
import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Image, type LayoutChangeEvent } from 'react-native';
import { Check, LockKeyhole, PawPrint, Images } from 'lucide-react-native';
import {
  companions,
  type CompanionId,
} from '../../assets/companions/catalog';
import { rules } from '../domain/companions';
import { banners, bios, canUse, type Banner } from '../domain/banners';
import { scenery } from './scenery';
import { Panorama } from './Panorama';
const row = { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' } as const;
const green = '#53872d';
export function Gallery({
  onLayout,
  paused,
  width,
  selected,
  owned,
  equipped,
  still,
  ink,
  card,
  soft,
  onEquip,
  onPreview,
  scrollTop,
}: {
  onLayout: (event: LayoutChangeEvent) => void;
  paused: boolean;
  width: number;
  selected: CompanionId;
  owned: CompanionId[];
  equipped: Banner;
  still: boolean;
  ink: string;
  card: string;
  soft: string;
  onPreview: (banner?: Banner) => void;
  onEquip: (id: CompanionId, banner: Banner) => void;
  scrollTop: () => void;
}) {
  const [mode, setMode] = useState('Companions');

  const [draftBanner, setBanner] = useState<Banner>();
  const [draftFriend, setFriend] = useState<CompanionId>();
  const [locked, setLocked] = useState<Banner>();
  const gallery = mode === 'Banners';
  const scene = (gallery && locked) || draftBanner || equipped;
  useEffect(() => {
    onPreview(scene);
    return () => onPreview(undefined);
  }, [scene, onPreview]);
  const friend = (!gallery && locked ? locked.cast[0] : draftFriend) ?? selected;
  const available = canUse(scene, owned) && owned.includes(friend);
  const active = equipped.id === scene.id && selected === friend;
  const focus = locked ?? (gallery ? draftBanner : banners.find(b => b.id === draftFriend));
  const required = (b: Banner) => b.cast.map((c) => companions[c].name).join(' + ');
  const label = (text: string, size = 15, bold = true, color = ink) => (
    <Text
      style={{
        fontFamily: bold ? 'Nunito_900Black' : 'Nunito_700Bold',
        fontSize: size,
        color,
        textAlign: 'center',
        lineHeight: Math.ceil(1.21 * size),
      }}
    >
      {text}
    </Text>
  );
  const choose = (b: Banner) => {
    if (!canUse(b, owned)) setLocked(b);
    else {
      setLocked(undefined);
      if (gallery) setBanner(b);
      else setFriend(b.cast[0]);
    }
    scrollTop();
  };

  const groups = gallery ? ['Your Banners', 'Locked Banners'] : ['Your Companions', 'Locked Companions'];
  const order = Object.keys(rules);
  const list = gallery ? banners : banners.filter(b => b.cast.length === 1)
    .sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
  const secrets = list.filter(b => !canUse(b, owned) && b.cast.some(id => String(rules[id][2]) === 'code' && !owned.includes(id)));
  const slots = secrets.length;
  function tile(b: Banner) {
    const ready = canUse(b, owned),
      chosen = b.id === (gallery ? equipped.id : selected),
      c = b.cast[0];
    const n = Math.floor((width - 10) / 2);
    return (
      <Pressable
        key={b.id}
        accessibilityRole="button"
        accessibilityLabel={gallery ? b.name : companions[c].name}
        onPress={() => choose(b)}
        style={{
          width: n,
          borderRadius: 20,
          borderWidth: 2,
          borderColor: chosen ? '#74ad41' : focus === b ? '#c096ce' : card,
          backgroundColor: gallery ? card : card.slice(0, 7) + '94',
          overflow: 'hidden',
          shadowColor: '#73394a',
          shadowOpacity: gallery ? 0.1 : 0,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 3 },
        }}
      >
        <View style={{ alignItems: 'center', overflow: 'hidden' }}>
          {gallery ? (
            <Image source={scenery[b.id]} resizeMode="cover" style={{ width: '100%', height: n * 0.49 }} />
          ) : (
            <Image
              source={companions[c].expressions.happy}
              resizeMode="contain"
              style={{ width: n * 0.64, height: n * 0.58, marginTop: 6 }}
            />
          )}
          {(chosen || !ready) && (
            <View
              style={{
                position: 'absolute',
                top: 5,
                right: 5,
                backgroundColor: chosen ? green : '#fffbf1ee',
                borderRadius: 20,
                padding: 5,
              }}
            >
              {chosen ? <Check color="white" size={15} /> : <LockKeyhole color="#50223b" size={14} />}
            </View>
          )}
        </View>
        <View style={{ padding: 7, gap: 3 }}>
          {label(gallery ? b.name : companions[c].name, 17)}
          {label(
            gallery
              ? chosen
                ? 'Equipped'
                : ready
                  ? required(b)
                  : 'Requires ' + required(b)
              : chosen
                ? 'Equipped · ' + bios[c]
                : ready
                  ? bios[c]
                  : rules[c][1],
            13,
            false,
          )}
        </View>
      </Pressable>
    );
  }
  return (
    <>
      <View style={{marginBottom: 7}}>
        {label(gallery ? 'Companion Banners' : 'My Companions', width < 330 ? 26 : 30)}
      </View>
      <View onLayout={onLayout} style={{ borderRadius: 22, backgroundColor: card, overflow: 'hidden' }}>
        <Panorama banner={scene} visitor={friend} width={width} still={still} playArea={width / 3} paused={paused} />
        <View style={{ padding: 10, gap: 7 }}>
          {label(companions[friend].name + ' · ' + scene.name, 17)}
          {active ? (
            label('Equipped', 14, false)
          ) : available ? (
            <GlowButton
              label="Save"
              height={42}
              accent={palette(scene).accent}
              deep={palette(scene).deep}
              still={still}
              onPress={() => onEquip(friend, scene)}
            >
              {label('Save', 16, true, 'white')}
            </GlowButton>
          ) : (
            label(gallery ? 'Requires ' + required(scene) : rules[friend][1], 14, false)
          )}
        </View>
      </View>
      <View style={{ ...row, gap: 3, marginTop: 7 }}>
        {['Companions', 'Banners'].map((m) => (
          <Pressable
            key={m}
            accessibilityRole="button"
            accessibilityLabel={m}
            accessibilityState={{ selected: mode === m }}
            onPress={() => {
              setMode(m);

              setLocked(undefined);
            }}
            style={{
              flex: 1,
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 6,
              backgroundColor: mode === m ? soft : card,
              borderRadius: 19,
              paddingVertical: 12,
            }}
          >
            {m === 'Banners' ? <Images color={ink} size={17} /> : <PawPrint color={ink} size={17} />}
            {label(m, width < 345 ? 13 : 15)}
          </Pressable>
        ))}
      </View>
      {groups.map((g, index) => {
        const items = list.filter((b) => !secrets.includes(b) && canUse(b, owned) === (index === 0));
        return (
          <View key={g} style={{ gap: 9, marginTop: 7 }}>
            <View style={row}>
              {label(g, 19)}
              {index === 0 && label(items.length + '/' + list.length + ' unlocked', 13)}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {items.map((b) => tile(b))}
              {index === 1 && Array.from({ length: slots }, (_, i) => (
                <View key={'secret-' + i} accessible accessibilityLabel={gallery ? 'Mystery Banner' : 'Mystery Companion'}
                  style={{ width: Math.floor((width - 10) / 2), minHeight: 130, borderRadius: 20,
                    backgroundColor: card, opacity: 0.65, borderWidth: 2, borderStyle: 'dashed',
                    borderColor: ink + '66', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <LockKeyhole size={25} color={ink} />
                  {label(gallery ? 'Mystery Banner' : 'Mystery Companion', 17)}
                </View>
              ))}
            </View>
            {!items.length && !slots && label(gallery ? 'All banners unlocked!' : 'You’ve met everyone!', 15)}
          </View>
        );
      })}
    </>
  );
}
