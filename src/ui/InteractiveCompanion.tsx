import React, { useEffect, useRef, useState } from 'react';
import { AppState, Image, Platform, Pressable, StyleSheet, View } from 'react-native';
import A, { cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue,
  withDelay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { Heart, Sparkle, Cloud, Sun, Moon, Star, Droplet, Leaf, Flower, Flower2,
  Flame, Circle, Feather, PawPrint, Snowflake, Hand, Sprout, Gem } from 'lucide-react-native';
import { companions, type CompanionId, type Expression } from '../../assets/companions/catalog';
import { type Move, type Signature, personalities, playController } from './companionPlay';

type Clock = SharedValue<number>;
const ease = Easing.inOut(Easing.sin);
const fill = StyleSheet.absoluteFill;
const positions = [[-.38,.39],[.38,.28],[-.39,.10],[.32,.58]];

const motifs: Record<Exclude<Signature,'ripples'>, [typeof Sparkle,string,string]> = {
  puffs: [Cloud,'#fffbff','#b492d9'],
  sun: [Sun,'#ffdc55','#ff9924'],
  stones: [Gem,'#b9dcff','#6287ae'],
  sprouts: [Sprout,'#d5ff80','#51985a'],
  moon: [Star,'#ffe295','#aa83dd'],
  drops: [Droplet,'#8ddfff','#f0ffff'],
  leaves: [Leaf,'#bceb7c','#539147'],
  blossoms: [Flower,'#ffbdd9','#fff6fb'],
  embers: [Flame,'#ffdc64','#ff7938'],
  flowers: [Flower2,'#fff3a3','#f585a5'],
  bubbles: [Circle,'#caffff77','#f8ffff'],
  seeds: [Feather,'#fff8e3','#c79f72'],
  paws: [PawPrint,'#eab8da','#975a94'],
  snow: [Snowflake,'none','#ecffff'],
  highFive: [Hand,'#ffde85','#cb6527'],
};

function Accent({ clock, size, i, effect, id }: {
  clock: Clock; size: number; i: number; effect: Move['effect']; id: CompanionId;
}) {
  const heart = effect === 'hearts';
  const hand = effect === 'highFive' && i === 0;
  const falling = effect === 'snow' || effect === 'blossoms' || effect === 'leaves';
  // Dew's face sits at the far left of the shell.
  const [x,y] = hand ? [.37,.36] : id === 'dew' && i === 0 ? [-.32,.20] : positions[i];
  const style = useAnimatedStyle(() => {
    const t = Math.min(1,Math.max(0,(clock.value-.1-i*.065)/.68));
    return { opacity: Math.sin(t*Math.PI), transform: [
      { translateX: size*(x*.22*t + (falling ? .055*Math.sin(t*Math.PI*2) : 0)) },
      { translateY: size*t*(falling ? .21 : heart ? -.36 : -.15) },
      { rotate: (hand ? -22*Math.sin(t*Math.PI*2) : x*42*t)+'deg' },
      { scale: .35+.75*Math.sin(t*Math.PI) },
    ] };
  });
  const motif = effect && effect in motifs ? motifs[effect as keyof typeof motifs] : undefined;
  const [Icon, color, stroke] = heart ? [Heart, ['#ff91ad','#ffb9cd','#ff8ebc'][i], '#fff9e5'] as const
    : effect === 'moon' && i === 0 ? [Moon, '#fff1bb', '#af86d3'] as const
    : motif && (effect !== 'highFive' || hand) ? motif
    : [Sparkle, effect === 'gold' ? '#ffc337' : '#fff59d', '#fff9e5'] as const;
  const diameter = size*(hand ? .27 : heart ? .15 : motif ? .16 : .13);
  return <A.View style={[{position:'absolute',left:size*(.5+x)-diameter/2,top:size*(y+(heart ? .12 : 0))},style]}>
    <Icon size={diameter} strokeWidth={1.8} color={stroke} fill={color}/>
  </A.View>;
}

function Ripple({ clock, size, i }: {clock:Clock; size:number; i:number}) {
  const style = useAnimatedStyle(() => {
    const t = Math.min(1,Math.max(0,(clock.value-.48-i*.09)/.34));
    return {opacity: .85*Math.sin(Math.PI*t), transform:[{scale:.46+.98*t}]};
  });
  return <A.View style={[{position:'absolute',top:size*.79,width:size,height:size*.14,
    borderRadius:'50%',borderWidth:1.8,borderColor:'#fffde8'},style]}/>;
}

// Keep local PNG layers mounted and decoded. Clip only one eye for the wink.
function Face({ id, size, face, move, still }: {
  id:CompanionId; size:number; face:Move['face']; move:Move|null; still:boolean;
}) {
  const opacity = useSharedValue(0);
  useEffect(() => {
    const duration = still ? 0 : move?.ms === 190 ? 42 : 90;
    const surprise = move?.surprise && !still;
    if (surprise && face === move.face)
      opacity.value = withDelay(440, withTiming(1,{duration}));
    else if (surprise && face === 'surprised')
      opacity.value = withTiming(1,{duration}, finished => {
        if (finished) opacity.value = withDelay(350,withTiming(0,{duration:90}));
      });
    else opacity.value = withTiming(move?.face === face ? 1 : 0,{duration});
    return () => cancelAnimation(opacity);
  }, [move, face, still, opacity]);
  const style = useAnimatedStyle(()=>({opacity:opacity.value}));
  const [x,y,w,h] = face==='wink' ? personalities[id].eye : [0,0,1,1];
  const expression: Expression = face==='wink' ? 'meditating' : face;
  return <A.View style={[{position:'absolute',left:size*x,top:size*y,width:size*w,height:size*h,overflow:'hidden'},style]}>
    <Image fadeDuration={0} source={companions[id].expressions[expression]} resizeMode="contain"
      style={{width:size,height:size,marginLeft:-size*x,marginTop:-size*y}}/>
  </A.View>;
}

export function InteractiveCompanion({ id, size, still, playArea, paused }: {
  id: CompanionId; size: number; still: boolean; playArea: number; paused: boolean;
}) {
  const p = personalities[id];
  const target = useRef<View>(null);
  const [active,setActive] = useState(!AppState.currentState || AppState.currentState === 'active');
  const [visible,setVisible] = useState(true);
  const [move,setMove] = useState<Move|null>(null);
  const controls = useRef<ReturnType<typeof playController>|null>(null);
  const breath = useSharedValue(0), clock = useSharedValue(0), calm = useSharedValue(0);
  const live = active && visible && !paused;
  const { drift, sway, headroom } = p;
  const liftLimit = Math.max(.025, Math.min(.235, playArea/(2*size) - .5 + headroom - .06));
  const reduced = still || !live;
  useEffect(() => {
    const sub = AppState.addEventListener('change', s=>setActive(s==='active'));
    const update = () => setActive(!document.hidden);
    if (Platform.OS === 'web') {
      update();
      document.addEventListener('visibilitychange', update);
    }
    const node = target.current;
    const observer = Platform.OS==='web' && typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting)) : null;
    if (node) observer?.observe(node as unknown as Element);
    return () => {
      sub.remove();
      observer?.disconnect();
      if (Platform.OS === 'web') document.removeEventListener('visibilitychange', update);
    };
  }, []);
  useEffect(() => {
    setMove(null);
    if (!live) return;
    const c = playController(p, still, setMove);
    controls.current = c;
    return () => { controls.current = null; c.dispose(); };
  }, [live, p, still]);
  useEffect(() => {
    breath.value = 0;
    if (!reduced) breath.value = withRepeat(withTiming(1,{duration:p.breath/2,easing:ease}),-1,true);
    return ()=>cancelAnimation(breath);
  }, [reduced,breath,p]);
  const motion = move?.motion;
  const rare = move?.surprise;
  useEffect(() => {
    clock.value = 0;
    if (move && !reduced && motion !== 'still' && motion !== 'breathe')
      clock.value = withTiming(1,{duration:move.ms,easing:Easing.linear});
    calm.value = withTiming(motion==='breathe' && !reduced ? 1 : 0,{duration:reduced?0:380,easing:ease});
    return () => { cancelAnimation(clock); cancelAnimation(calm); };
  }, [move,motion,reduced,clock,calm]);

  const body = useAnimatedStyle(()=>{
    const t = clock.value;
    const wave = breath.value;
    let lift = 0, tilt = 0, squash = 0, tuck = 0;
    if (motion==='hop' || motion==='bounce') {
      // Ballistic flight between toe-off and landing, then damped settling.
      const double = motion==='bounce';
      const u = double ? t*1.55 : t;
      const second = double && u>.71;
      const local = second ? u-.71 : u;
      const flight = Math.max(0,Math.min(1,(local-.16)/.32));
      const arc = 4*flight*(1-flight)*(rare ? 1 : second ? .43 : .66);
      // Tuck slightly in the air when tall ears or a hat leave little space.
      tuck = Math.max(0, .12-liftLimit)*arc;
      lift = arc*liftLimit + .45*tuck;
      squash = interpolate(local,[0,.12,.19,.32,.45,.52,.61,.71,.82,1],
        [0,.106,-.065,-.025,-.04,.094,-.029,.012,0,0],'clamp');
    } else if (motion==='wiggle') {
      tilt = sway*Math.sin(t*5*Math.PI)*Math.sin(t*Math.PI);
      lift = .025*Math.abs(tilt/9);
    } else if (motion==='squish') {
      squash = interpolate(t,[0,.12,.24,.33,.48,.62,.76,.9,1],[0,.07,.15,.13,-.067,.032,-.014,.004,0]);
    }
    const stretch = wave*(.026+.065*calm.value)-squash-tuck;
    // Limit upward travel on short screens so hats, ears and leaves stay visible.
    const rise = Math.min(lift + .345*(stretch+tuck) + drift*wave,
      playArea/(2*size) - (.5-headroom)*(1+stretch) - .005);
    return {transform:[
      {translateY:-size*rise}, {translateX:size*tilt*.003},
      {rotate:(tilt+.8*wave)+'deg'}, {scaleX:1+squash*.64-.5*tuck+wave*(.01+.025*calm.value)}, {scaleY:1+stretch},
    ]};
  });
  const glow = useAnimatedStyle(()=>({opacity:calm.value*(.24+.28*breath.value),
    transform:[{scale:.95+.27*breath.value}]}));
  const effect = reduced ? undefined : move?.effect;
  const water = p.taps[0].effect === 'ripples' || p.taps[0].effect === 'drops';
  const faces = Array.from(new Set<Move['face']>(['meditating','surprised',p.double.face,p.hold.face,
    p.rare.face,...p.taps.map(m=>m.face),...p.idle.map(m=>m.face)]));
  return <Pressable ref={target} accessibilityRole="button" accessibilityLabel={'Play with '+companions[id].name}
    accessibilityHint="Tap for a reaction, double tap for a bounce, or hold for a calm breath."
    onBlur={()=>controls.current?.up()}
    delayLongPress={440} onPressIn={()=>controls.current?.down()} onPressOut={()=>controls.current?.up()}
    onLongPress={()=>controls.current?.hold()} onPress={()=>controls.current?.tap()}
    style={{width:size,height:size}}>
    <View pointerEvents="none" style={fill}>
      <A.View style={[fill,{borderRadius:size,backgroundColor:p.glow,borderWidth:2,borderColor:'#edffcc'},glow]}/>
      {water && (effect==='ripples'||effect==='drops'||effect==='gold') && Array.from({length:effect==='gold'?3:2},(_,i)=>
        <Ripple key={i} i={i} clock={clock} size={size}/>)}
      <A.View style={[fill,body]}>
        <Image fadeDuration={0} source={companions[id].expressions.happy} style={{width:size,height:size}} resizeMode="contain"/>
        {faces.map(face=><Face key={face} id={id} face={face} move={move} size={size} still={reduced}/>)}
      </A.View>
      {effect && effect!=='ripples' && effect!=='glow' && Array.from({length:effect==='hearts'?3:4},(_,i)=>
        <Accent key={i} id={id} i={i} clock={clock} size={size} effect={effect}/>)}
    </View>
  </Pressable>;
}
