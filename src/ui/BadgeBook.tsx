import React, { useState } from 'react';
import { Image, View, Pressable, Text, StyleSheet, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, LockKeyhole, ChevronLeft, ChevronRight, PawPrint, Flower2, Sprout, MoonStar, Star, Sparkles, X } from 'lucide-react-native';
import { catalog } from '../domain/achievements';
import { chapters } from '../domain/badgeBook';
import { Badge } from './Details';
import { scenery } from './scenery';
import { companions } from '../../assets/companions/catalog';

const row = {flexDirection:'row',alignItems:'center',gap:8} as const;
const center = {alignItems:'center',justifyContent:'center'} as const;
const plum = '#341944';
const fill = StyleSheet.absoluteFill;
const shadow = {shadowColor:'#43125e',shadowOpacity:.22,shadowRadius:7,shadowOffset:{width:0,height:4},elevation:4};
const icons = [PawPrint,Flower2,Sprout,Star,MoonStar];
const label = (value:string,size=16,color=plum,bold=true) =>
  <Text style={{fontFamily:bold?'Nunito_900Black':'Nunito_700Bold',fontSize:size,color,textAlign:'center'}}>{value}</Text>;

export function BookCover({count,open}:{count:number;open:()=>void}) {
  return <Pressable accessibilityRole="button" accessibilityLabel="The Badge Book" onPress={open}
    style={({pressed})=>({...shadow,opacity:pressed?.85:1,marginVertical:7})}>
    <LinearGradient colors={['#ffde82','#b66116','#ffe59a']} style={{borderRadius:25,padding:4}}>
      <LinearGradient colors={['#b866c2','#662788','#421966']} style={{...row,borderRadius:21,paddingHorizontal:10,minHeight:91,borderColor:'#fff1ab',borderWidth:1}}>
        <View style={{...shadow,transform:[{rotate:'-14deg'}],width:72,height:88,borderRadius:12,backgroundColor:'#ffcd67',paddingBottom:6}}>
          <LinearGradient colors={['#ad65d2','#522078']} style={{...center,flex:1,borderWidth:3,borderColor:'#ffd877',borderLeftWidth:10,borderRadius:10}}>
            <Flower2 size={38} color="#ffdf78" fill="#ffad56"/>
            <Sparkles size={15} color="white" style={{position:'absolute',top:3,right:4}}/>
          </LinearGradient>
        </View>
        <View style={{...center,flex:1}}>
          {label('The Badge Book',21,'white')}
          <View style={{backgroundColor:'#37135188',paddingHorizontal:14,borderRadius:18}}>{label(count+' / '+catalog.length+' Badges',14,'#fff1ce')}</View>
        </View>
        <ChevronRight color="white" size={25}/>
      </LinearGradient>
    </LinearGradient>
  </Pressable>
}

type Entry = typeof catalog[number];
const allBadges = {
  title: 'All Badges', note: 'Your earned badges appear first.', scene: 'celestial',
  color: '#783397', tint: '#efdbff', sections: [] as string[], badges: catalog,
};

export function BadgeBook({won,back,dark,width,scrollTop}:{scrollTop:()=>void;won:ReadonlySet<string>;back:()=>void;dark:boolean;width:number}) {
  const [index,select] = useState<number | 'all'>(-1);
  const [tab,switchTab] = useState(0);
  const [detail,show] = useState<Entry|null>(null);
  const chapter = index === 'all' ? allBadges : chapters[index];
  function openPage(next: typeof index) {
    switchTab(0);
    select(next);
    scrollTop();
  }
  const count = (items:Entry[])=>items.filter(a=>won.has(a.id)).length;
  const list = chapter?.badges ?? catalog;
  const total = count(list);
  const color = chapter?.color ?? '#783397';
  const ink = dark?'#fff2dd':plum;
  const paper = dark?'#342540':'#fff6e8';
  const small = width<350;
  const group = chapter?.sections[tab];
  const visible = list.filter(a=>index==='all'||a.section===group).sort((a,b)=>group==='companions'?0:Number(won.has(b.id))-Number(won.has(a.id)));
  const title = (a:Entry)=>a.hidden&&!won.has(a.id)?'Mystery badge':a.title;
  const cols = group==='companions'&&!small?5:small?3:4;
  const size = Math.min(64,Math.floor((width-42)/cols)-8);
  const progressStyle = {...row,backgroundColor:'#ffffffed',padding:12,borderRadius:22,marginVertical:6};
  const progress = <>
    <Star fill="#ffce47" color="#e9951b" size={31}/>
    <View style={{flex:1,gap:5}}>
      {label(total+' / '+list.length+' Badges Earned',15)}
      <View style={{height:10,borderRadius:6,backgroundColor:'#e9ded3'}}>
        <View style={{height:10,borderRadius:6,width:100*total/list.length+'%' as `${number}%`,backgroundColor:color}}/>
      </View>
    </View>
  </>;
  return <>
    <View style={{...center,minHeight:44,marginBottom:10}}>
      {label('Moments',24,ink)}
      <Pressable accessibilityRole="button" accessibilityLabel={chapter?'Back to Badge Book':'Back to Profile'} onPress={()=>chapter?openPage(-1):back()}
        style={{...center,...shadow,position:'absolute',left:0,width:44,height:44,borderRadius:24,backgroundColor:dark?'#37314df5':'#ffffffed'}}>
        <ChevronLeft size={21} color={ink}/>
      </Pressable>
    </View>
    <View style={{...shadow,backgroundColor:'#582365',borderRadius:29,paddingBottom:7,marginBottom:15}}>
      <View style={{backgroundColor:paper,borderColor:'#e8ac59',borderWidth:3,borderRadius:27,overflow:'hidden',paddingBottom:16}}>
        <Image source={scenery[chapter?.scene??'celestial']} style={{width:'100%',height:chapter?116:76}}/>
        <LinearGradient colors={['transparent',paper]} style={{position:'absolute',top:chapter?76:36,height:40,width:'100%'}}/>
        {index===0 && <View style={{...row,justifyContent:'center',position:'absolute',top:4,width:'100%'}}>
          {(['cloud','lily','sol'] as const).map(id=><Image key={id} source={companions[id].expressions.happy} resizeMode="contain" style={{height:90,width:id==='lily'?92:67}}/>)}
        </View>}
        <View style={{...center,marginTop:-27,gap:8,paddingHorizontal:10}}>
          {chapter?<View style={{backgroundColor:color,borderRadius:28,borderWidth:2,borderColor:'#ffdc94',paddingVertical:7,paddingHorizontal:16}}>
            {label(chapter.title,small?19:23,'white')}
          </View>:<><Flower2 size={37} color="#a74499" fill="#ffd2e7"/>{label('The Badge Book',28,ink)}</>}
          {label(chapter?.note??'A collection of your practice, progress and special moments.',14,ink,false)}
          {chapter ? (
            <View style={progressStyle}>{progress}</View>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel={total+' / '+list.length+' Badges Earned, view all badges'}
              onPress={()=>openPage('all')} style={({pressed})=>({...progressStyle,opacity:pressed?.75:1})}>
              {progress}
              <ChevronRight color={color} size={19}/>
            </Pressable>
          )}
          {!chapter?chapters.map((c,i)=>{
            const Icon=icons[i];
            return <Pressable key={c.title} accessibilityRole="button" accessibilityLabel={c.title} onPress={()=>openPage(i)}
              style={{...row,width:'100%',overflow:'hidden',borderWidth:2,borderColor:'white',borderRadius:32,minHeight:86,padding:7}}>
              <Image source={scenery[c.scene]} style={{...fill,width:'100%',height:'100%'}}/>
              <LinearGradient start={{x:0,y:0}} end={{x:1,y:0}} colors={[c.tint,'#fffcf3f5','#ffffff22']} locations={[0,.56,1]} style={fill}/>
              <View style={{...center,width:small?36:46,aspectRatio:1,backgroundColor:c.tint,borderColor:'white',borderWidth:2,borderRadius:26}}>
                <Icon color={c.color} size={26}/>
              </View>
              <View style={{flex:1,alignItems:'flex-start'}}>
                <Text style={{fontFamily:'Nunito_900Black',fontSize:small?15:17,color:plum}}>{c.title}</Text>
                <Text style={{fontFamily:'Nunito_700Bold',fontSize:12,color:plum}}>{c.note}</Text>
              </View>
              <View style={center}><ChevronRight color={plum} style={{backgroundColor:'white',borderRadius:16}}/>
                <View style={{backgroundColor:c.color,borderRadius:12,paddingHorizontal:6}}>{label(count(c.badges)+' / '+c.badges.length,12,'white')}</View>
              </View>
            </Pressable>
          }):<>
            {chapter.sections.length>1&&<View style={{...row,backgroundColor:chapter.tint,padding:4,borderRadius:22}}>
              {chapter.sections.map((section,i)=><Pressable key={section} accessibilityRole="tab" accessibilityState={{selected:i===tab}} onPress={()=>switchTab(i)}
                style={{flex:1,borderRadius:20,paddingVertical:9,backgroundColor:i===tab?color:'transparent'}}>
                {label(section[0].toUpperCase()+section.slice(1)+' ('+list.filter(a=>a.section===section).length+')',small?12:14,i===tab?'white':plum)}
              </Pressable>)}
            </View>}
            <View style={{flexDirection:'row',flexWrap:'wrap',width:'100%'}}>
              {visible.map(a=>{
                const earned=won.has(a.id);
                const Mark=earned?Check:LockKeyhole;
                return <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={title(a)+(earned?', earned':', locked')} onPress={()=>show(a)}
                  style={{width:`${100/cols}%`,alignItems:'center',paddingVertical:9,gap:4}}>
                  <View>
                    {a.hidden&&!earned?<View style={{...center,width:size,height:size,borderRadius:size,backgroundColor:chapter.tint}}><MoonStar color={color}/></View>:<Badge id={a.id} size={size} locked={!earned}/>}
                    <View style={{...center,position:'absolute',bottom:-1,right:-2,width:19,height:19,borderRadius:12,backgroundColor:earned?'#428333':'#543760',borderWidth:1,borderColor:'white'}}><Mark size={12} color="white"/></View>
                  </View>
                  {label(title(a),12,ink)}
                </Pressable>
              })}
            </View>
          </>}
        </View>
      </View>
    </View>
    {detail&&<Modal transparent onRequestClose={()=>show(null)}>
      <View style={{...center,flex:1,backgroundColor:'#21122c99',padding:24}}>
        <View style={{...center,padding:28,borderRadius:28,backgroundColor:paper,gap:12,maxWidth:360,width:'100%'}}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close badge" onPress={()=>show(null)} style={{position:'absolute',right:10,top:10,padding:10}}><X color={ink}/></Pressable>
          {detail.hidden&&!won.has(detail.id)?<MoonStar color={ink} size={60}/>:<Badge id={detail.id} size={90}/>}
          {label(title(detail),22,ink)}
          {label(detail.hidden&&!won.has(detail.id)?'Keep practicing to discover this secret.':detail.hint,16,ink,false)}
          {label((won.has(detail.id)?'Earned':'Locked')+(detail.xp&&!(!won.has(detail.id)&&detail.hidden)?' · '+detail.xp+' XP':''),15,ink)}
        </View>
      </View>
    </Modal>}
  </>
}
