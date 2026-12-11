import { View,Text,FlatList, Pressable, ActivityIndicator,StyleSheet,Platform, useWindowDimensions } from "react-native";
import { useQuery } from "@tanstack/react-query";
import {listarConversas} from "../../api/chat"
import { useNavigation } from "@react-navigation/native";
import {Conversas} from "../../types/chat"
import { useAppTheme } from "../../styles/theme/useAppTheme";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { MaterialCommunityIcons } from "@expo/vector-icons";

export function ChatList(){
    const theme = useAppTheme();
    const styles = createStyles(theme);
    const {width} = useWindowDimensions();
    const isDesktop = Platform.OS === "web" && width >= 768;
    const {data:conversas,isError,isPending,refetch} = useQuery<Conversas[]>({
        queryKey:["listaConversas"],
        queryFn:listarConversas
    })
    const navigation = useNavigation<DrawerNavigationProp<any>>(); 


    function formatarData(data:string){
        return new Date(data).toLocaleDateString("pt-BR");
    }

    function formatarDataHora(data:string){
        return new Date(data).toLocaleString("pt-BR")
    }
    if(isPending){
        return(
            <View style={[styles.container,styles.estadoVazio]}>
                <ActivityIndicator size="large" color={theme.colors.primary}/>
            </View>
        )
    }

    if(isError){
    return(
    <View style={[styles.container,styles.estadoVazio]}>
     <Text>Erro ao renderizar Lista de conversas</Text>
      <Pressable onPress={()=>refetch()} style={styles.btnTentarNovamente}>
        <Text style={styles.textoBtn}>Tentar Novamente</Text>
      </Pressable>
    </View>
            
    )
    }
    

    return (
        <View style={styles.container}>
         {!isDesktop && (
            <View style={styles.containerMenu}>
                <Pressable onPress={()=>navigation.openDrawer()} style={styles.menu}>
                    <MaterialCommunityIcons name="menu" size={24} color={theme.colors.textPrimary}/>
                </Pressable>
            </View>
         )}
    <View style={styles.contentWrapper}>
        {conversas?.length===0?(
            <View style={[styles.container,styles.estadoVazio]}>
                <Text style={styles.textoEstadoVazio}>Nenhuma conversa por enquanto</Text>
                <Text style={styles.descricaoEstadoVazio}>Quando você iniciar uma negociação, suas conversas aparecerão aqui</Text>
            </View>
            ):(
        <View>
        <View style={styles.header}>
          <Text style={styles.title}>Minhas Conversas</Text>
          <Text style={styles.subtitle}>Acompanhe suas mensagens</Text>
          {Platform.OS==='web' && (
            <Pressable onPress={()=>refetch()} style={{cursor:'pointer'} as any}>
                <MaterialCommunityIcons name="refresh" size={20} color={theme.colors.primary}/>
            </Pressable>
          )}
        </View>
            <FlatList data={conversas || []} keyExtractor={(item)=>String(item?.id)} contentContainerStyle={styles.lista} renderItem={({item})=>(
                <Pressable onPress={()=>navigation.navigate("Chat",{conversa_id:item.id})} style={({pressed})=>[
                    styles.card, 
                    pressed && styles.cardPressionado
                ]}>
                <View style={styles.lista}>
                    <Text style={styles.nomeUsuario}>{item.nome_outro_usuario}</Text>
                    <Text style={styles.informacaoData}>Atualizado em: {formatarDataHora(item.updated_at)}</Text>
                    <View style={styles.containerData}>
                        <Text style={styles.textoDesde}>Desde de:{formatarData(item.created_at)}</Text>
                    </View>
                </View>
                </Pressable>
            )}/>
            </View>
            )}
        </View>
    </View>
    )
}
const createStyles = (theme:ReturnType<typeof useAppTheme>)=>
StyleSheet.create({
container:{
flex:1, 
backgroundColor:theme.colors.background,
}, 
containerMenu:{
paddingHorizontal:theme.spacing.lg,
paddingTop:theme.spacing.lg
},
menu:{
padding:4
},
header:{
paddingHorizontal:theme.spacing.lg,
paddingTop:theme.spacing.lg,
paddingBottom:theme.spacing.md, 
alignItems:"center"
},
contentWrapper:{
flex:1,
width:'100%',
maxWidth:800,
alignSelf:'center'
},
title:{
fontSize:24,
fontWeight:"700", 
color:theme.colors.textPrimary, 
marginBottom:theme.spacing.xs
}, 
subtitle:{
fontSize:16, 
fontWeight:"400", 
color:theme.colors.textSecondary
},
lista:{
paddingHorizontal:theme.spacing.md, 
paddingBottom:theme.spacing.lg,
flexGrow:1
}, 
card:{
backgroundColor:theme.colors.surface,
padding:theme.spacing.md, 
borderRadius:theme.borderRadius.lg,
borderWidth:1, 
borderColor:theme.colors.border, 
marginBottom:theme.spacing.md
}, 
nomeUsuario:{
fontSize:16, 
fontWeight:"700",
color:theme.colors.textPrimary,
marginBottom:theme.spacing.sm
}, 
informacaoData:{
fontSize:13,
color:theme.colors.textSecondary, 
marginTop:theme.spacing.xs
}, 
estadoVazio:{
flexGrow:1,
alignItems:"center", 
justifyContent:"center", 
padding:theme.spacing.xl
}, 
textoEstadoVazio:{
fontSize:16,
fontWeight:"600", 
color:theme.colors.textPrimary,
textAlign:"center"
}, 
descricaoEstadoVazio:{
fontSize:14, 
color:theme.colors.textSecondary, 
textAlign:"center", 
marginTop:theme.spacing.sm,
lineHeight:20
},
btnTentarNovamente:{
backgroundColor:theme.colors.primary, 
paddingHorizontal:theme.spacing.lg,
paddingVertical:theme.spacing.md,
borderRadius:theme.borderRadius.md, 
marginTop:theme.spacing.md
}, 
textoBtn:{
color:theme.colors.surface,
fontWeight:"600", 
textAlign:"center"
},
containerData:{
backgroundColor:theme.colors.primary,
borderWidth:1, 
borderRadius:theme.borderRadius.sm,
borderColor:theme.colors.border,
alignSelf:"flex-start", 
marginTop:theme.spacing.sm,
paddingHorizontal:4
}, 
textoDesde:{
fontSize:12,
color:theme.colors.surface, 
marginHorizontal:theme.spacing.xs
},
cardPressionado:{
opacity:0.8,
borderColor:theme.colors.primaryDark
}
})