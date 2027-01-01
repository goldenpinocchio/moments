import { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, AppState } from 'react-native';
import { Copy, UserRound } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createSupabaseClient } from '../infrastructure/supabase/client';
import { nextEdit, validCustomId } from '../auth/userId';

type Profile = {custom_user_id:string|null; custom_user_id_changed_at:string|null};
type Props = {account:string; ink:string; card:string; soft:string};
export function UserIdRow({account,ink,card,soft}:Props) {
  const client=createSupabaseClient();
  const key='moments-id:'+account;
  const [profile,setProfile]=useState<Profile>();
  const [online,setOnline]=useState(false);
  const [reload,retry]=useState(0);
  const [editing,edit]=useState(false);
  const [draft,setDraft]=useState('');
  const [checked,check]=useState('');
  const [status,show]=useState('');
  const [feedback,notify]=useState('');
  const [saving,save]=useState(false);
  const name=profile?.custom_user_id;
  const value=name||account;
  const next=nextEdit(profile?.custom_user_id_changed_at??null);
  const locked=next>Date.now();
  const label={color:ink,fontFamily:'Nunito_700Bold',fontSize:14};
  useEffect(()=>{
    let live=true;
    async function load(){
      try {
        if(!client)throw Error();
        const {data,error}=await client.from('profiles').select('custom_user_id,custom_user_id_changed_at').eq('id',account).single();
        if(!live)return;
        if(error||!data)throw Error();
        setProfile(data);setOnline(true);
        void AsyncStorage.setItem(key,JSON.stringify(data)).catch(()=>{});
      } catch {
        const cache=await AsyncStorage.getItem(key).catch(()=>null);
        if(!live)return;
        setOnline(false);
        if(cache)try{setProfile(JSON.parse(cache));}catch{}
      }
    }
    void load();
    const listener=AppState.addEventListener('change',s=>{if(s==='active')retry(n=>n+1);});
    return ()=>{live=false;listener.remove();};
  },[client,account,key,reload]);
  useEffect(()=>{
    check('');show('');
    if(!editing||!online||locked||!client||!draft||draft===name)return;
    if(!validCustomId(draft)){show('Use 3–24 letters, numbers or underscores. Include a letter or number.');return;}
    let live=true;
    show('Checking availability…');
    const timer=setTimeout(async()=>{
      try{
        const {data,error}=await client.rpc('user_id_available',{candidate:draft});
        if(!live)return;
        if(error)throw error;
        if(data===true)check(draft);
        show(data===true?'Available':'Unavailable. Try a different ID.');
      }catch{if(live)show('Could not check availability. Reconnect and try again.');}
    },350);
    return ()=>{live=false;clearTimeout(timer);};
  },[draft,editing,online,locked,client,name,reload]);

  async function claim(){
    if(!client||!online||saving||locked||!draft||checked!==draft)return;
    save(true);
    try{
      const {data,error}=await client.rpc('claim_user_id',{candidate:draft});
      if(error||!data){
        if(error?.code==='23505'){check('');show('Someone just claimed that ID. Try another.');return;}
        throw Error();
      }
      const updated={custom_user_id:draft,custom_user_id_changed_at:data};
      setProfile(updated);edit(false);notify('Saved');
      await AsyncStorage.setItem(key,JSON.stringify(updated)).catch(()=>{});
    }catch{check('');show('Could not confirm the change. Refresh to check your ID.');retry(n=>n+1);}
    finally{save(false);}
  }
  async function copy(){
    try{if(await Clipboard.setStringAsync(value)){notify('Copied!');return;}}catch{}
    notify('Select the ID to copy');
  }
  function button(title:string,action:()=>void,disabled=false){
    return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={disabled}
      onPress={action} style={{backgroundColor:soft,paddingHorizontal:12,minHeight:40,borderRadius:16,
      alignItems:'center',justifyContent:'center',flexDirection:'row',gap:6,opacity:disabled?.5:1}}>
      {title==='Copy'&&<Copy size={16} color={ink}/>}<Text style={label}>{title}</Text>
    </Pressable>;
  }
  return <View style={{padding:14,gap:8,backgroundColor:card}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:9}}>
      <UserRound color={ink} size={21}/>
      <Text style={{...label,fontSize:17,fontFamily:'Nunito_900Black',flex:1}}>{!profile?'User ID':name?'Custom User ID':'Account ID'}</Text>
      {profile&&button('Copy',copy)}
    </View>
    {profile&&<Text selectable style={{...label,fontSize:name?20:14}}>{value}</Text>}
    <Text accessibilityLiveRegion="polite" style={label}>{feedback||'Share with a new friend to unlock Wisp.'}</Text>
    {!online?<View style={{gap:6}}><Text style={label}>{profile?'Last saved ID · Reconnect to edit.':'Connect to load your ID.'}</Text>
      {button('Refresh',()=>retry(n=>n+1))}</View>:
    !editing?<View style={{alignItems:'flex-start'}}>{button(name?'Edit ID':'Customize ID',()=>{setDraft(name??'');notify('');edit(true);})}</View>:
    <View style={{gap:8}}>
      {locked?<Text style={label}>You can change your ID again on {new Date(next).toLocaleString()}.</Text>:<>
        <TextInput autoCapitalize="none" autoCorrect={false} editable={!saving} accessibilityLabel="Custom User ID"
          placeholder="LittleCloud" placeholderTextColor={ink+'99'} value={draft}
          onChangeText={v=>{setDraft(v);check('');}} style={{...label,padding:12,borderRadius:14,backgroundColor:soft,fontSize:18}}/>
        <Text accessibilityLiveRegion="polite" style={label}>{status||'3–24 letters, numbers or underscores'}</Text>
        <Text style={label}>{name&&name.toLowerCase()!==draft.toLowerCase()?'Your old custom ID will stop working for new referrals. ':''}You can change your ID once every 30 days. Your nickname stays the same.</Text>
      </>}
      <View style={{flexDirection:'row',gap:8,flexWrap:'wrap'}}>
        {!locked&&button(saving?'Saving…':name?'Confirm change':'Claim ID',claim,saving||!draft||draft!==checked)}
        {button(locked?'Close':'Cancel',()=>edit(false),saving)}
      </View>
    </View>}
  </View>;
}
