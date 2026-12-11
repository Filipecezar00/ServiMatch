import { useAuthStore } from "../../stores/useAuthStore";
import { useEffect,useState,useRef } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import {carregarHistorico} from "../../api/chat"
import {
  View,
  ActivityIndicator,
  Text,
  FlatList,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TextInput
} from "react-native";
import { Mensagens,HistoricoMensagens,MensagemLidaPayload } from "../../types/chat";
import { useRoute,useNavigation } from "@react-navigation/native";
import { useAppTheme } from "../../styles/theme/useAppTheme"; 
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {useGlobalAlert} from '../../components/GlobalAlert'
export function ChatScreen(){
const theme = useAppTheme();
const styles = createStyles(theme);
const socket = useAuthStore((state)=>state.socket);
const [isMensagens,setIsMensagens] = useState(""); 
const usuario = useAuthStore((state)=>state.usuario)

const navigation = useNavigation(); 
const queryClient= useQueryClient();
const route = useRoute<any>();
const conversa_id = route.params?.conversa_id
const {showAlert} = useGlobalAlert();

const [roomId,setIsRoomId] = useState<number|null>(conversa_id||null);


const handleNewMessage = (novaMensagem:Mensagens)=>{
queryClient.setQueryData<Mensagens[]>(["historicoMensagens",roomId],(historicoAntigo:any)=>{
    if(historicoAntigo && typeof historicoAntigo==='object' && Array.isArray(historicoAntigo.data)){
        return {
            ...historicoAntigo,
            data:[novaMensagem,...historicoAntigo.data]
        }
    }
    const listaAtual = Array.isArray(historicoAntigo) ? historicoAntigo : []; 
    return [novaMensagem,...listaAtual]
})
}

const handleMensagemLida = (payload:MensagemLidaPayload)=>{

if(payload.conversaId!==roomId){
    return; 
}

queryClient.setQueryData<HistoricoMensagens>(
    ["historicoMensagens",roomId], 
    (historicoAnterior)=>{
        if(!historicoAnterior){
            return historicoAnterior; 
        }
        return {
            ...historicoAnterior,
            data:historicoAnterior.data.map((mensagem)=>
            mensagem.id === payload.mensagemId ? {...mensagem,lido:true}: mensagem
            )
        }
    }
   
)
}

useEffect(()=>{
if(!socket || !roomId){
    return
}

socket?.emit("join_room",{roomId})

socket?.on("receive_message",handleNewMessage); 
socket?.on("read_message",handleMensagemLida); 

const handleErro = (msg:string) =>{
    showAlert({
        title:"Aviso",
        message:msg,
        type:"error"
    });
};

socket?.on("error_message",handleErro);

return()=>{
socket?.off("error_message",handleErro);
socket?.off("read_message",handleMensagemLida);
socket?.off("receive_message");
socket?.emit("leave_room",{roomId});
}


},[socket,roomId])

const {data:mensagens,isError,isPending} = useQuery<HistoricoMensagens>({
    queryKey:["historicoMensagens",roomId],
    queryFn:()=>carregarHistorico(roomId!), 
    enabled:!!roomId
})

function formatarHora(data:string){
return new Date(data).toLocaleString("pt-br",{
    hour:"2-digit",
    minute:'2-digit'
})
}

const handleEnviarMensagem = ()=>{
    if(isMensagens.trim()=="") return
    socket?.emit("send_message",{roomId,mensagem:isMensagens})

    setIsMensagens(""); 
}

const handleMensagensVisiveis = useRef(({
viewableItems,
}:{
viewableItems:{item:Mensagens|null}[]; 
})=>{
viewableItems.forEach(({item})=>{
if(!item) return; 

const ehMinhaMensagem = item.sender_id === usuario?.id; 
if(ehMinhaMensagem||item.lido){
return; 
}

socket?.emit("read_message",{
conversaId:roomId, 
mensagemId:item.id,
});
});
}).current;

const viewabilityConfig = useRef({
    itemVisiblePercentThreshold:50
}).current;

if(isError){
return(
<View style={[styles.container,styles.estadoCentralizado]}>
    <Text style={styles.textoEstado}>
    Erro ao renderizar historico de mensagens
    </Text>
</View>
)
}
if(isPending){
return(
    <View style={[styles.container,styles.estadoCentralizado]}>
     <ActivityIndicator size="large" color={theme.colors.primary}/>
    </View>
)
}
if(!roomId){
    return(
        <View style={[styles.container,styles.estadoCentralizado]}>
            <Text style={styles.textoEstado}>
                Não foi possível identificar a conversa
            </Text>
        </View>
    )
}


return (
<View style={styles.webContainer}>
<KeyboardAvoidingView behavior={Platform.OS ==="ios"? 'padding':(Platform.OS==="android"?"height":undefined)} style={{flex:1}} keyboardVerticalOffset={Platform.OS === "ios"?90:0}>
    <View style={styles.headerChat}>
        <Pressable onPress={()=>navigation.goBack()}
        style={[styles.backButton,
            Platform.OS === 'web' && {cursor:'pointer'} as any
        ]}
        >
        <MaterialCommunityIcons name="arrow-left" size={24} color={theme.colors.textPrimary}/>
        </Pressable>
         <Text style={styles.headerTitleChat}>Conversa</Text>
         <View style={{width:40}}/>
    </View>
    <FlatList
    data={mensagens?.data||[]}
    inverted
    keyExtractor={(mensagem)=>String(mensagem.id)}
    style={{flex:1,backgroundColor:theme.colors.background}}
    onViewableItemsChanged={handleMensagensVisiveis}
    viewabilityConfig={viewabilityConfig}
    contentContainerStyle={{padding:16}}
    ListEmptyComponent={
        <View style={styles.estadoCentralizado}>
          <Text style={styles.textoEstado}>Nenhuma mensagem ainda, mande um Oi!</Text>
        </View>
    }
    renderItem={(({item})=>{
        const ehMinhaMensagem =  item.sender_id === usuario?.id
        return(
          <View style={[styles.containerMensagem,ehMinhaMensagem ? styles.minhaMensagem:styles.mensagemRecebida]}>
            <Text style={[styles.textoMensagem,ehMinhaMensagem? styles.textoMinhaMensagem:styles.textoMensagemRecebida]}>{item.mensagem}</Text>
            <Text style={[styles.dataMensagem,ehMinhaMensagem?styles.dataMinhaMensagem:styles.dataMensagemRecebidas]}>{formatarHora(item.created_at)}</Text>
           
            {Boolean(ehMinhaMensagem && item.lido) && (        
              <Text style={styles.statusLeitura}>Visualizado</Text>
            )}
          </View>
        )
    })}
    />
    <View style={styles.containerEnvio}>
    <TextInput value={isMensagens} placeholder="Digite sua mensagem..." placeholderTextColor={theme.colors.textSecondary} onChangeText={setIsMensagens} style={[styles.campoMensagem, Platform.OS==='web'&& {outlineStyle:'none'} as any]}
     multiline
     maxLength={500}
     />
    <Pressable onPress={handleEnviarMensagem} disabled={!isMensagens.trim()} style={({pressed})=>[
        styles.btnEnviar, 
        pressed && styles.btnEnviarPressionado, 
        !isMensagens.trim() && styles.btnEnviarDesabilitado
    ]}><Text style={styles.textBtnEnviar}>Enviar</Text></Pressable>
    </View>
  </KeyboardAvoidingView>
  </View>
)
}
const createStyles = (theme:ReturnType<typeof useAppTheme>)=>
StyleSheet.create({
container:{
flex:1,
backgroundColor:theme.colors.background
},
containerMensagem:{
maxWidth:"75%", 
paddingHorizontal:theme.spacing.md, 
paddingVertical:theme.spacing.sm,
borderRadius:theme.borderRadius.lg,
marginVertical:theme.spacing.xs
},
webContainer:{
flex:1,
width:'100%',
backgroundColor:theme.colors.background,
...(Platform.OS === 'web' && {
    borderLeftWidth:1,
    borderRightWidth:1,
    borderColor:theme.colors.border,
})
},
headerChat:{
flexDirection:"row",
alignItems:'center',
justifyContent:'space-between',
paddingHorizontal:theme.spacing.md,
paddingVertical:theme.spacing.md,
borderBottomWidth:1,
borderBottomColor:theme.colors.surface,
backgroundColor:theme.colors.surface,
paddingTop:Platform.OS === "ios" ? 50 : theme.spacing.md,
width:'100%'
},
backButton:{
padding:8,
marginLeft:-8
},
minhaMensagem:{
alignSelf:"flex-end", 
backgroundColor:theme.colors.primary, 
borderBottomRightRadius:theme.borderRadius.sm
},
mensagemRecebida:{
alignSelf:"flex-start", 
backgroundColor:theme.colors.surface,
borderWidth:1,
borderColor:theme.colors.border,
borderBottomLeftRadius:theme.borderRadius.sm
},
textoMensagem:{
fontSize:15,
lineHeight:21
},
textoMinhaMensagem:{
color:theme.colors.surface
},
textoMensagemRecebida:{
color:theme.colors.textPrimary
},
dataMensagem:{
fontSize:11,
marginTop:theme.spacing.xs,
alignSelf:"flex-end"
},
dataMinhaMensagem:{
color:theme.colors.surface
},
dataMensagemRecebidas:{
color:theme.colors.textSecondary
},
statusLeitura:{
fontSize:11,
color:theme.colors.surface,
alignSelf:"flex-end",
marginTop:theme.spacing.xs,
fontStyle:"italic"
}, 
containerEnvio:{
flexDirection:"row",
alignItems:"flex-end",
paddingHorizontal:theme.spacing.md, 
paddingVertical:theme.spacing.sm,
backgroundColor:theme.colors.surface,
borderTopWidth:1,
borderTopColor:theme.colors.border, 
gap:theme.spacing.sm,
width:"100%"
}, 
campoMensagem:{
flex:1,
minHeight:44,
maxHeight:120,
borderWidth:1,
borderColor:theme.colors.border,
borderRadius:theme.borderRadius.lg,
paddingHorizontal:theme.spacing.md,
paddingVertical:theme.spacing.sm,
backgroundColor:theme.colors.background,
color:theme.colors.textPrimary,
fontSize:15
}, 
btnEnviar:{
minHeight:44,
justifyContent:"center",
alignItems:"center",
paddingHorizontal:theme.spacing.md, 
borderRadius:theme.borderRadius.md,
backgroundColor:theme.colors.primary
}, 
textBtnEnviar:{
color:theme.colors.surface,
fontWeight:"700"
},
btnEnviarPressionado:{
opacity:0.8,
}, 
btnEnviarDesabilitado:{
opacity:0.5,
},
estadoCentralizado:{
    flex:1,
    justifyContent:"center",
    alignItems:"center",
    padding:theme.spacing.xl
}, 
textoEstado:{
    color:theme.colors.textSecondary,
    fontSize:15,
    textAlign:"center"
},
headerTitleChat:{
    fontSize:18,
    fontWeight:'700',
    color:theme.colors.textPrimary,
}
})